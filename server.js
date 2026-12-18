// HeikHub Connect — multi-streamer camera rooms for OBS (v0.2)
// This small server:
//   1. Starts and ends sessions in a permanent room (so every link stays the same)
//   2. Hands out "tickets" (tokens) so browsers can join the video relay
//   3. Runs the host controls: green room, spotlight, volume, mute, remove
//   4. Shuts empty rooms automatically so OBS can't burn through your free minutes
// The actual video is carried by LiveKit (cloud or self-hosted).

const express = require("express");
const crypto = require("crypto");
const path = require("path");
const { AccessToken, RoomServiceClient } = require("livekit-server-sdk");

// ---------- Settings (set these in Render's "Environment" tab) ----------
const LIVEKIT_URL = process.env.LIVEKIT_URL;               // wss://your-project.livekit.cloud
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;
const HOST_PASSWORD = process.env.HOST_PASSWORD;           // you type this to start a session
const APP_NAME = process.env.APP_NAME || "HeikHub Connect";
const PORT = process.env.PORT || 3000;
const MAX_PEOPLE = parseInt(process.env.MAX_PEOPLE || "9", 10);
const IDLE_MINUTES = parseInt(process.env.IDLE_MINUTES || "20", 10); // close a room after this long with no cameras
const VERSION = Date.now().toString(36); // changes every time Render restarts the app, so OBS overlays know to reload

if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET || !HOST_PASSWORD) {
  console.error("Missing a setting: LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET and HOST_PASSWORD are all required. See SETUP.md.");
  process.exit(1);
}

// Secret used to make room keys. Change HOST_SECRET in Render to invalidate every old link.
const HOST_SECRET = process.env.HOST_SECRET ||
  crypto.createHash("sha256").update("hhc-host:" + LIVEKIT_API_SECRET).digest("hex");

const rooms = new RoomServiceClient(LIVEKIT_URL.replace(/^ws/, "http"), LIVEKIT_API_KEY, LIVEKIT_API_SECRET);

const DEFAULT_STATE = {
  title: "",
  voice: true,          // true = talk through Connect, false = using Discord etc.
  greenroom: true,      // new people wait until the host admits them
  layout: "grid",       // "grid" or "spotlight"
  spotlight: null,      // identity of the spotlighted person
  theme: "dark",        // "dark", "light" or "clear"
  accent: "#ff5a1f",
  names: true,          // show name tags
  split: 50,            // with build cams: share of the screen for face cams (20–80). 50 = all boxes the same size
  tagCorner: "bl",      // where name tags sit: tl, tr, bl, br
  boxes: {},            // per-box custom settings: identity -> { label, corner, hideTag, color }
  onscreen: [],         // identities shown on the overlay
  volumes: {}           // identity -> 0..100
};

// ---------- Helpers ----------
function hmac(text, len) { return crypto.createHmac("sha256", HOST_SECRET).update(text).digest("hex").slice(0, len); }
const hostKeyFor = (room) => hmac("host:" + room, 24);   // controls the room
const passFor = (room) => hmac("pass:" + room, 10);      // lets people join / show the overlay
function same(a, b) {
  const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || ""));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
function validRoom(r) { return typeof r === "string" && /^[a-z0-9-]{3,20}$/.test(r); }
const roomOf = (v) => String(v || "").trim().toLowerCase();
function cleanName(n) { return String(n || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 24); }
function slug(n) { return n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24); }

// Small cache so lots of OBS windows checking "is the room open?" don't hammer LiveKit
const cache = new Map();
async function getRoom(room, fresh) {
  const c = cache.get(room);
  if (!fresh && c && Date.now() - c.t < 5000) return c.info;
  const list = await rooms.listRooms([room]);
  const info = list[0] || null;
  cache.set(room, { info, t: Date.now() });
  return info;
}
function readState(roomInfo) {
  try { return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(roomInfo.metadata || "{}") }; }
  catch { return structuredClone(DEFAULT_STATE); }
}

// ---------- Settings changes (checked here so nothing weird gets saved) ----------
const CORNERS = ["tl", "tr", "bl", "br"];
const okId = (id) => typeof id === "string" && /^[a-z0-9-]{1,40}$/.test(id);
function applyBox(cur, id, b) {
  if (!okId(id) || !b || typeof b !== "object") return;
  if (b.reset) { delete cur.boxes[id]; return; }
  const box = { ...(cur.boxes[id] || {}) };
  if (typeof b.label === "string") { const l = cleanName(b.label); if (l) box.label = l; else delete box.label; }
  if ("corner" in b) { if (CORNERS.includes(b.corner)) box.corner = b.corner; else delete box.corner; }
  if (typeof b.hideTag === "boolean") { if (b.hideTag) box.hideTag = true; else delete box.hideTag; }
  if ("color" in b) { if (typeof b.color === "string" && /^#[0-9a-fA-F]{6}$/.test(b.color)) box.color = b.color; else delete box.color; }
  if (Object.keys(box).length) cur.boxes[id] = box; else delete cur.boxes[id];
}
function applyPatch(cur, p) {
  if (typeof p.title === "string") cur.title = cleanName(p.title).slice(0, 40);
  if (typeof p.voice === "boolean") cur.voice = p.voice;
  if (typeof p.greenroom === "boolean") cur.greenroom = p.greenroom;
  if (p.layout === "grid" || p.layout === "spotlight") cur.layout = p.layout;
  if ("spotlight" in p) cur.spotlight = p.spotlight ? String(p.spotlight).slice(0, 40) : null;
  if (["dark", "light", "clear"].includes(p.theme)) cur.theme = p.theme;
  if (typeof p.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(p.accent)) cur.accent = p.accent;
  if (typeof p.names === "boolean") cur.names = p.names;
  if (typeof p.split === "number" && p.split >= 20 && p.split <= 80) cur.split = Math.round(p.split);
  if (CORNERS.includes(p.tagCorner)) cur.tagCorner = p.tagCorner;
  // on/off screen — a person's build camera always moves with them
  const withBuild = (ids) => ids.map(String).flatMap(id => id.endsWith("-build") ? [id] : [id, id + "-build"]);
  if (Array.isArray(p.show)) cur.onscreen = [...new Set([...cur.onscreen, ...withBuild(p.show)])].slice(0, 60);
  if (Array.isArray(p.hide)) { const h = withBuild(p.hide); cur.onscreen = cur.onscreen.filter(id => !h.includes(id)); }
  const setVol = (id, value) => {
    const v = Math.max(0, Math.min(100, Math.round(Number(value))));
    if (okId(id) && !Number.isNaN(v)) cur.volumes[id] = v;
  };
  if (p.volume && typeof p.volume.id === "string") setVol(p.volume.id, p.volume.value);
  if (p.volumes && typeof p.volumes === "object") Object.entries(p.volumes).slice(0, 60).forEach(([id, v]) => setVol(id, v));
  if (p.box && typeof p.box === "object") applyBox(cur, p.box.id, p.box);
  if (p.boxes && typeof p.boxes === "object") Object.entries(p.boxes).slice(0, 60).forEach(([id, b]) => applyBox(cur, id, b));
  return cur;
}
// Look settings the host panel remembers between sessions
const REMEMBERED = ["theme", "accent", "names", "split", "tagCorner", "boxes", "volumes"];
async function saveState(room, state) {
  await rooms.updateRoomMetadata(room, JSON.stringify(state));
  cache.delete(room);
}
const visible = (list) => list.filter(p => !(p.permission && p.permission.hidden));

// ---------- App ----------
const app = express();
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));
app.get("/vendor/livekit-client.js", (req, res) =>
  res.sendFile(path.join(__dirname, "node_modules", "livekit-client", "dist", "livekit-client.umd.js")));

app.get("/api/config", (req, res) => res.json({ appName: APP_NAME, maxPeople: MAX_PEOPLE, version: VERSION }));

// Start a session (or reopen the host panel if it's already running)
app.post("/api/session", async (req, res) => {
  try {
    const b = req.body || {};
    if (!same(b.password, HOST_PASSWORD)) return res.status(403).json({ error: "Wrong host password." });
    const room = roomOf(b.room);
    if (!validRoom(room)) return res.status(400).json({ error: "Room name: 3–20 letters, numbers or dashes." });
    if (!(await getRoom(room, true))) {
      const state = structuredClone(DEFAULT_STATE);
      if (b.settings && typeof b.settings === "object") {
        const keep = {}; REMEMBERED.forEach(k => { if (k in b.settings) keep[k] = b.settings[k]; });
        applyPatch(state, keep);
      }
      state.title = cleanName(b.title).slice(0, 40);
      state.voice = b.voice !== false;
      state.greenroom = b.greenroom !== false;
      await rooms.createRoom({
        name: room,
        emptyTimeout: 60 * 30,
        departureTimeout: 60 * 5,
        maxParticipants: MAX_PEOPLE * (MAX_PEOPLE + 1) + 10, // each person: camera page + grid + a single-camera source for everyone else
        metadata: JSON.stringify(state)
      });
      cache.delete(room);
    }
    res.json({ room, hostKey: hostKeyFor(room) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Couldn't start the session. Check the server settings." });
  }
});

// Is the room open? (join page uses this to show the title / waiting message)
app.get("/api/room/:room", async (req, res) => {
  try {
    const room = roomOf(req.params.room);
    if (!validRoom(room) || !same(req.query.pass, passFor(room))) return res.status(403).json({ error: "This invite link isn't valid. Ask the host for a new one." });
    const info = await getRoom(room);
    if (!info) return res.json({ room, open: false });
    const s = readState(info);
    res.json({ room, open: true, title: s.title, voice: s.voice });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Couldn't reach the video server." });
  }
});

// Get a ticket to join. role: "guest" (sends camera), "overlay" (OBS view), "host" (control panel)
app.get("/api/token", async (req, res) => {
  try {
    const room = roomOf(req.query.room);
    const role = String(req.query.role || "");
    if (!validRoom(room)) return res.status(400).json({ error: "That link doesn't look right." });
    const isHost = same(req.query.key, hostKeyFor(room));
    if (role === "host" ? !isHost : !(isHost || same(req.query.pass, passFor(room))))
      return res.status(403).json({ error: "This link isn't valid. Ask the host for a new one." });
    const info = await getRoom(room, role !== "overlay");
    if (!info) return res.status(404).json({ error: "The session hasn't started yet.", waiting: true });
    let state = readState(info);

    let identity, name, grant, metadata;
    if (role === "guest") {
      name = cleanName(req.query.name);
      const owner = slug(name);
      if (!owner) return res.status(400).json({ error: "Please use a name with some letters or numbers." });
      // A "build" camera is a second, video-only camera that belongs to the same person
      const isBuild = req.query.kind === "build";
      if (!isBuild && owner.endsWith("-build")) return res.status(400).json({ error: "Names can't end in \"build\" — pick a different name." });
      identity = isBuild ? owner + "-build" : owner;
      if (isBuild) { name = name + " · Build"; metadata = JSON.stringify({ kind: "build", owner }); }
      const people = visible(await rooms.listParticipants(room));
      if (people.length >= MAX_PEOPLE && !people.some(p => p.identity === identity))
        return res.status(403).json({ error: `This room is full (${MAX_PEOPLE} people max).` });
      // The host's own cameras, everyone when the green room is off,
      // and a build camera whose owner is already on screen go straight on screen
      if ((isHost || !state.greenroom || (isBuild && state.onscreen.includes(owner))) && !state.onscreen.includes(identity)) {
        state = readState(await getRoom(room, true));
        state.onscreen = [...new Set([...state.onscreen, identity])];
        await saveState(room, state);
      }
      // Build cameras only send video: they don't need to hear anyone
      grant = { room, roomJoin: true, canPublish: true, canSubscribe: !isBuild, canPublishData: false };
    } else if (role === "overlay" || role === "host") {
      identity = role + "-" + crypto.randomBytes(4).toString("hex");
      name = role;
      grant = { room, roomJoin: true, canPublish: false, canSubscribe: true, canPublishData: false, hidden: true };
    } else {
      return res.status(400).json({ error: "Unknown role." });
    }

    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity, name, ttl: "12h", ...(metadata ? { metadata } : {}) });
    at.addGrant(grant);
    const out = { token: await at.toJwt(), identity, url: LIVEKIT_URL, state };
    if (role === "host") out.pass = passFor(room);
    res.json(out);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Couldn't connect to the video server." });
  }
});

// Host controls
app.post("/api/host/:action", async (req, res) => {
  const room = roomOf(req.body && req.body.room);
  if (!validRoom(room) || !same(req.body.key, hostKeyFor(room))) return res.status(403).json({ error: "Wrong host key." });
  try {
    const info = await getRoom(room, true);
    if (!info) return res.status(404).json({ error: "This session has ended." });
    const action = req.params.action;

    if (action === "state") {
      const cur = applyPatch(readState(info), req.body.patch || {});
      await saveState(room, cur);
      return res.json({ ok: true, state: cur });
    }
    if (action === "mute") {
      const ident = String(req.body.identity || "");
      const p = await rooms.getParticipant(room, ident);
      for (const t of p.tracks) if (t.type === 0 /* audio */) await rooms.mutePublishedTrack(room, ident, t.sid, true);
      return res.json({ ok: true });
    }
    if (action === "remove") {
      const ident = String(req.body.identity || "");
      await rooms.removeParticipant(room, ident);
      if (!ident.endsWith("-build")) await rooms.removeParticipant(room, ident + "-build").catch(() => {}); // their build camera too
      const cur = readState(info);
      cur.onscreen = cur.onscreen.filter(id => id !== ident && id !== ident + "-build");
      await saveState(room, cur);
      return res.json({ ok: true });
    }
    if (action === "end") {
      await rooms.deleteRoom(room);
      cache.delete(room);
      return res.json({ ok: true });
    }
    res.status(400).json({ error: "Unknown action." });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "That didn't work. Try again." });
  }
});

// ---------- Auto-close ----------
// OBS overlays stay connected as long as OBS is open. If nobody has a camera in the room
// for IDLE_MINUTES, end the session so the meter stops running.
const lastActive = new Map();
setInterval(async () => {
  try {
    for (const r of await rooms.listRooms()) {
      const people = visible(await rooms.listParticipants(r.name));
      if (people.length > 0 || !lastActive.has(r.name)) { lastActive.set(r.name, Date.now()); continue; }
      if (Date.now() - lastActive.get(r.name) > IDLE_MINUTES * 60 * 1000) {
        console.log(`Closing idle room ${r.name}`);
        await rooms.deleteRoom(r.name);
        lastActive.delete(r.name); cache.delete(r.name);
      }
    }
  } catch (e) { console.error("Idle check failed:", e.message); }
}, 5 * 60 * 1000);

app.listen(PORT, () => console.log(`${APP_NAME} running on port ${PORT}`));

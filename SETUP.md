# HeikHub Connect — Setup Guide (v0.2)

HeikHub Connect puts up to 9 streamers (you + 8 guests) in one shared camera grid. Each person opens your invite link, picks a camera, clicks **Connect**, and adds the grid to OBS **once**. After that, the same links work every time.

There are three pieces:

| Piece | What it is | Who touches it |
|---|---|---|
| **LiveKit** | The relay that carries everyone's video and voice | Nobody, after setup |
| **This app** (on Render) | The website: start sessions, join page, overlay, host panel | Everyone, through links |
| **OBS** | Shows the grid on stream | Every streamer in the room |

You set this up **once**. Nobody else installs anything.

---

## Part 1 — Make a free LiveKit project (about 5 minutes)

1. Go to **https://cloud.livekit.io** and sign up (no credit card needed).
2. Create a new project. Name it anything, like `heikhub-connect`.
3. Open **Settings** → **API Keys** (in some versions it's on the project's front page).
4. Click **Create key**. You'll see three things. Keep this tab open for Part 3:
   - **URL**, which starts with `wss://` and ends with `.livekit.cloud`
   - **API Key**, which starts with `API`
   - **API Secret**, a long random string. **Treat it like a password. Don't paste it in chat or post it anywhere.**

> **About the free plan:** it has a monthly limit. If you hit it, connections stop working until next month. **You will never be charged by surprise.** It's plenty for testing and the odd collab. To protect your minutes, the app ends a session by itself when nobody has a camera connected for 20 minutes, even if everyone's OBS is still open.

---

## Part 2 — Put the code on GitHub (about 5 minutes)

1. Go to **https://github.com/new**, name the repo `heikhub-connect`, and click **Create repository**.
2. On the new repo page, click **uploading an existing file**.
3. Unzip `heikhub-connect.zip` on your PC. Open the `heikhub-connect` folder, select **everything inside it** (the `public` folder, `server.js`, `package.json`, `package-lock.json`, `SETUP.md`, `.gitignore`), and drag it into the GitHub page.
   - Can't see `.gitignore`? It's a hidden file. Skipping it is fine.
4. Click **Commit changes**.

**Updating later:** when I send you a new version, upload the new files the same way. GitHub replaces the old ones, and Render picks up the change by itself.

---

## Part 3 — Put it online with Render (about 10 minutes)

1. Go to **https://dashboard.render.com** → **New +** → **Web Service**.
2. Pick your `heikhub-connect` repo.
3. Fill in:
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance type:** Free is fine to start
4. Scroll to **Environment Variables** and add these four:

   | Key | Value |
   |---|---|
   | `LIVEKIT_URL` | the `wss://…livekit.cloud` URL from Part 1 |
   | `LIVEKIT_API_KEY` | the API Key from Part 1 |
   | `LIVEKIT_API_SECRET` | the API Secret from Part 1 |
   | `HOST_PASSWORD` | **make one up.** You'll type it to start a session. Only you need it. |

   Optional extras (you can skip all of these):
   | Key | Default | What it does |
   |---|---|---|
   | `APP_NAME` | `HeikHub Connect` | The name shown on every page |
   | `MAX_PEOPLE` | `9` | Max cameras per room |
   | `IDLE_MINUTES` | `20` | End the session after this long with no cameras |

5. Click **Create Web Service**. Wait for the log to say **"HeikHub Connect running on port…"**.
6. Your site's address is at the top, something like `https://heikhub-connect-xxxx.onrender.com`.

> **Free Render note:** a free Render site sleeps when nobody visits for 15 minutes, and the first visit after that takes 30–60 seconds. Open the site a minute before you go live.

---

## Part 4 (optional) — Use connect.heikhub.com

This makes your links look like `https://connect.heikhub.com/join?...`. Do it **before** you hand out links, because the links include the address.

1. In Render, open your service → **Settings** → **Custom Domains** → **Add Custom Domain** → type `connect.heikhub.com` → **Save**.
2. Render shows you a record to add, usually a **CNAME** pointing `connect` at your `…onrender.com` address.
3. Log in wherever you bought heikhub.com (GoDaddy, Namecheap, Cloudflare, etc.), open its **DNS** settings, and add that record exactly as Render shows it.
4. Back in Render, click **Verify**. It can take anywhere from a few minutes to a few hours. Render sets up the https padlock by itself.

Not sure where heikhub.com is registered? Search your email for "heikhub" and look for the receipt.

---

## Part 5 — Running a collab

### Hosting
1. Open your site's home page.
2. **Room name:** pick a short name like `heik`. **Use the same one every time.** It's part of everyone's links, and keeping it is what makes the OBS setup a one-time thing.
3. Type your **host password**, an optional title, choose **built-in voice** or **Discord**, and leave **green room** ticked.
4. Click **Start session**. You're now on the **host panel**.
5. **Copy** the invite link and send it out. It never changes, so you can pin it in your Discord.
6. Click **Join with my camera**. You're one of the cameras, and you go straight on screen.
7. As people connect, they appear under **Green room**. Click **✅ Admit** when they're ready, or **Admit everyone**.

**Tip:** put the host panel inside OBS. In OBS go to **Docks** → **Custom Browser Docks**, name it, paste the host panel link, click **Apply**.

### Joining (guests, and you)
1. Open the invite link in **Chrome or Edge**.
2. Type your name. **Use the same name every time**, because your OBS link is tied to it.
3. Pick your camera, **camera quality**, and mic, then click **Connect**.
   - **Standard (720p)** is easier on your internet. **High (1080p)** looks sharper when you're big on screen (alone, spotlighted, or popped out as a single camera) and uses about 3 Mbps more upload. If the host hasn't started yet, the page waits and the Connect button lights up when they do.
4. **First time only:** add the grid to OBS.
   - **Drag** the orange "Drag me into OBS" box onto your OBS preview, **or**
   - In OBS: **+** → **Browser** → paste the link → Width `1920`, Height `1080` → OK.
   - Double-click that Browser source and tick **"Control audio via OBS"** so your viewers hear the others. Your own voice is left out automatically, so nobody hears you twice.
5. **Leave the join tab open** while live. It's what sends your camera. Minimizing it is fine.

Next time, just open the invite link and click Connect. Your OBS source picks up the new session by itself.

### Single camera links (great for 2-person streams)
Instead of the whole grid, you can add **just one person's camera** and place it anywhere in your own layout.

1. On your join page, look at **In the room** and click **📋 Camera link** next to that person.
2. In OBS: **+** → **Browser** → paste the link → Width `1920`, Height `1080` → OK.
3. Resize, crop (hold **Alt** while dragging an edge) and place it like any other camera.
4. Tick **"Control audio via OBS"** on it. That source carries that person's voice.

Good to know:
- Like the grid link, these links **never change**, so set them up once.
- **Don't put the full grid and single camera links in the same scene**, or viewers hear that person twice. Different scenes are fine.
- For **yourself**, keep using your normal webcam source. It's instant, with no delay.
- Want their name tag on it too? Add `&tag=1` to the end of the link.

### About delay
Voices and video go through the server, so there's a small delay, usually a fraction of a second. That's about the same as a Discord call, and conversation feels normal.

One thing to know: in the **full grid**, your *own* tile also travels through the server. On your stream it can look a hair behind your voice, because your mic goes straight into OBS. Most viewers won't notice. If it bugs you, in OBS go to **Edit** → **Advanced Audio Properties** and set **Sync Offset** on your mic to about `200` ms. Adjust until your lips match your tile. With single camera links you don't have this issue, since you use your own webcam for yourself.

### Build cameras (a second camera each, e.g. pointed at a Lego build)
Each person can add a second, **video-only** camera. It has no mic and no sound, so voices never double up.

1. Connect normally with your face camera first.
2. On your join page, click **＋ Add a build camera**. A second tab opens.
3. Type **the exact same name** as your main camera, pick your second camera, and click **Connect**.
4. Keep **both** tabs open. Minimizing is fine.
5. When you're done, **Leave** on your main tab turns off your build camera too, as long as it's open in the same browser. A build camera on a phone has its own **Turn off build camera** button. When the host sends you to the green room or removes you, your build camera goes with you.

It shows up as "*YourName* · Build" and comes on screen automatically whenever you're on screen.

**Layout:** face cams go on the top row and build cams on the bottom row. On the host panel, the **Face cams vs build cams** slider resizes both rows for everyone at once. In the middle (**Even**), every box is the same size.

**Tips:**
- Two webcams on one PC: if the second one says "busy or unavailable," plug it into a different USB port, ideally one on the back of the PC. Or pick **Standard (720p)** for one of them.
- A phone works as a build camera too. Copy the address from the build-camera tab and open it on the phone, using the same name. Keep the phone plugged in.
- A build camera can also be popped out on its own with **📋 Camera link**.

### ⚠️ Using OBS Virtual Camera (green screen, filters, frames)
In the join page you can pick **OBS Virtual Camera** to send your camera with all your OBS effects. **Do this once first**, or the grid shows up inside itself like two mirrors facing each other:

1. In OBS, click the **⚙ gear** next to **Start Virtual Camera**.
2. Set **Output Type** to **Source** and pick your **webcam** source. Or set it to **Scene** and pick a scene that only has your camera and effects.
3. Click OK, then **Start Virtual Camera**.

This also fixes the "camera busy" problem some webcams have when OBS is already using them.

### Host controls
| Button | What it does |
|---|---|
| **✅ Admit** | Brings someone from the green room onto everyone's overlay |
| **To green room** | Takes someone off screen without kicking them |
| **⭐ Spotlight** | Makes one person big, with everyone else down the side. Click again for the grid |
| **🔊 Volume slider** | Turns one person down, for everyone in the room and on every stream |
| **Mute** | Mutes their mic (they can unmute themselves) |
| **Remove** | Kicks them out |
| **End session for everyone** | Disconnects everyone. All links keep working next time |
| **✏️ Customize** (on each box) | Rename the box, move or hide its name tag, or give it its own color (frame, talking glow and tag dot) |

Title, frame style, accent color and name tags change on every overlay at once.

**Name tag position** sets the corner for every box. A box's ✏️ Customize settings override it. For example, put build-cam tags at the top if your frame artwork covers the bottom corners.

**Your setup is remembered.** Colors, tag positions, per-box settings and volumes are saved in the browser you host from, and re-applied when you start your next session from the home page. Per-box settings are tied to each person's name, so people need to use the same name every time.

**About the green room:** people waiting there are connected, so other streamers can hear them through their headphones, but **viewers can't**. Their camera and voice only reach streams once you admit them.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Your browser blocked the camera" | Click the camera icon in the address bar → Allow → refresh. |
| "Camera busy or unavailable" | Another app (OBS, Discord) is using it. Use OBS Virtual Camera instead (see above). |
| Grid shows inside itself / endless tunnel | Virtual Camera is sending your whole scene. Do the ⚠️ Virtual Camera steps above. |
| Grid is blank in OBS | No session is running, or nobody's been admitted yet. It fills in by itself. Still blank? Right-click the source → **Refresh**. |
| Overlay looks or acts like an old version | Right-click the source in OBS → **Refresh**. From v0.3.1 on, the overlay updates itself between sessions. |
| Hearing someone twice | You have the grid and their single camera link in the same scene. Remove one. |
| My camera disappeared from the grid | You changed your name. Use the exact same name as before, or set up OBS again with your new link. |
| Echo / hearing yourself | Someone isn't wearing headphones, or switch the session's voice to "Discord / other". |
| Viewers can't hear the others | Tick **"Control audio via OBS"** on the Browser source and check its slider in the OBS audio mixer. |
| "This link isn't valid" | The link was cut off when it was pasted. Copy it again from the host panel. |
| Stopped working mid-month | You've probably hit the free LiveKit limit. Check usage in the LiveKit dashboard. |
| A link leaked to someone you don't want in | In Render, add a setting `HOST_SECRET` with any new random text. **Every** old link stops working, so hand out fresh ones. |

---

## Going bigger later
Moving off the free plan needs **no code changes**. You just change the three `LIVEKIT_…` settings in Render.
- **LiveKit Cloud paid plan:** easiest, but pricey for hobby use.
- **Your own LiveKit server** on a rented server: cheaper for regular 9-person sessions. Ask Claude for real prices and a walkthrough when you're ready. Nothing to buy yet.

## Roadmap
- v0.3: screen/gameplay sharing, connection-quality indicators, more layouts
- Later: Stream Deck controls, chat games, packaging so other streamers can run their own hub

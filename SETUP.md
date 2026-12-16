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
3. Pick your camera and mic, then click **Connect**. If the host hasn't started yet, the page waits and the Connect button lights up when they do.
4. **First time only:** add the grid to OBS.
   - **Drag** the orange "Drag me into OBS" box onto your OBS preview, **or**
   - In OBS: **+** → **Browser** → paste the link → Width `1920`, Height `1080` → OK.
   - Double-click that Browser source and tick **"Control audio via OBS"** so your viewers hear the others. Your own voice is left out automatically, so nobody hears you twice.
5. **Leave the join tab open** while live. It's what sends your camera. Minimizing it is fine.

Next time, just open the invite link and click Connect. Your OBS source picks up the new session by itself.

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

Title, frame style, accent color and name tags change on every overlay at once.

**About the green room:** people waiting there are connected, so other streamers can hear them through their headphones, but **viewers can't**. Their camera and voice only reach streams once you admit them.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Your browser blocked the camera" | Click the camera icon in the address bar → Allow → refresh. |
| "Camera busy or unavailable" | Another app (OBS, Discord) is using it. Use OBS Virtual Camera instead (see above). |
| Grid shows inside itself / endless tunnel | Virtual Camera is sending your whole scene. Do the ⚠️ Virtual Camera steps above. |
| Grid is blank in OBS | No session is running, or nobody's been admitted yet. It fills in by itself. Still blank? Right-click the source → **Refresh**. |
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

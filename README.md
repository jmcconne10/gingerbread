# Digital Gingerbread House

Our family is making gingerbread houses this Christmas in different mediums—LEGO, ceramic, 3D printed—and this one is **digital**: a cozy, animated 3D gingerbread house that sits on the table inside a small 7" portrait display frame (`720×1280`), powered by a Raspberry Pi 5 running completely offline.

Right now, the centerpiece is a simple **gingerbread-brown placeholder cube**. Everything around it is already built and wired up: portrait camera framing, warm key lighting, cool moonlit shadows, gently falling snow, smooth auto-rotation, and interactive turning.

**Your mission:** replace that placeholder cube with our actual gingerbread house!

---

## Quick Start (2 Minutes)

You'll need Node.js (v18 or newer). From the project folder:

```bash
npm install
npm run dev
```

Open the local URL Vite prints in Chrome. Vite runs with `--host`, so you can also open the network URL on a phone or another laptop on the same Wi-Fi to see how it looks on a tall screen.

### Controls While Developing

- **Move your mouse left/right** across the frame to smoothly rotate the house. Move your cursor off the frame and it eases right back into slow auto-rotate.
- **Left / Right Arrow keys** nudge the rotation; after a few seconds of not pressing keys (or if you hit **`Escape`**), it returns to auto-rotate.
- **`F` key** toggles the `stats.js` FPS counter in the top-left corner.
- **`P` key** (dev mode only) toggles between the centered `720×1280` portrait preview (matching the Pi's screen) and full-window mode. You can also append `?fullscreen` to the URL.

---

## Where to Work: Creating the Gingerbread House

The project is intentionally set up so you **don't have to touch the camera, lighting, snow, or rotation code** just to build the house.

Everything plugs into one function: `createHouse()` in `src/house/index.js`. Whatever 3D object (`THREE.Object3D`) it returns is automatically passed through `normalizeHouse()` (`src/house/normalize.js`), which:

1. **Scales** your house uniformly so its largest dimension fits cleanly in the frame (`config.house.targetSize`, default `2.0` world units).
2. **Centers** it horizontally (`X = 0`, `Z = 0`) so it spins cleanly around its middle.
3. **Rests its bottom on `Y = 0`** so it sits right on the snowy ground without floating or sinking.
4. **Enables shadows** (`castShadow` and `receiveShadow`) on every mesh inside it.

You have **two ways** to create the house—pick whichever sounds more fun (or even combine them!).

---

### Option 1: Build the House in Code with Three.js (`src/house/`)

If you want to build the house procedurally in JavaScript—stacking geometries for walls, a pitched roof, frosting drips, gumdrops, candy canes, and warm glowing windows—your workspace is **`src/house/`**.

Start by editing **`src/house/placeholder.js`** (or create your own files like `src/house/gingerbreadHouse.js` and import them in `src/house/index.js`). Return a `THREE.Group` containing all of your meshes:

```js
import * as THREE from 'three';

export function createPlaceholderHouse() {
  const house = new THREE.Group();
  house.name = 'GingerbreadHouse';

  // Reuse materials across multiple meshes to stay fast on the Pi!
  const cookieMaterial = new THREE.MeshStandardMaterial({
    color: 0x9c5a2b,
    roughness: 0.85,
  });
  const icingMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff8f0,
    roughness: 0.5,
  });
  // Emissive material makes windows glow warmly without adding extra shadow lights.
  const windowMaterial = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffa733,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });

  // 1. Main house body
  const walls = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.2), cookieMaterial);
  walls.position.y = 0.5;
  house.add(walls);

  // 2. Simple pitched roof (a 4-sided cone rotated 45 degrees works great, or ExtrudeGeometry!)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.8, 4), icingMaterial);
  roof.position.y = 1.4;
  roof.rotation.y = Math.PI / 4;
  house.add(roof);

  // 3. Glowing front window
  const frontWindow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.05), windowMaterial);
  frontWindow.position.set(0, 0.55, 0.6);
  house.add(frontWindow);

  return house;
}
```

> **Tip:** Save the file while `npm run dev` is running and Vite will reload the browser immediately so you can iterate fast.

#### Adding 2D Images / Textures (Cookie Texture, Icing Patterns, Stained Glass)

If you want to paint or generate 2D textures (like a gingerbread cookie bump map, peppermint swirl image, or painted window art):

1. Put your image files in **`public/textures/`** (create the folder—everything in `public/` is copied straight into the offline `dist/` build).
2. Load them with `THREE.TextureLoader` using a relative path so it works offline on the Pi:
   ```js
   const loader = new THREE.TextureLoader();
   const cookieTexture = loader.load('./textures/gingerbread.jpg');
   cookieTexture.colorSpace = THREE.SRGBColorSpace;

   const material = new THREE.MeshStandardMaterial({
     map: cookieTexture,
     roughness: 0.85,
   });
   ```
3. Keep textures at **1024×1024 pixels or smaller** (512×512 is plenty for most surfaces on a 7" screen) and never load images from external URLs—the Pi won't have internet access.

---

### Option 2: Model the House in Blender (or Any 3D Tool) and Drop In a `.glb`

If you'd rather sculpt and texture the house in **Blender** (or another 3D editor that exports glTF):

1. **Prepare the model in Blender:**
   - Select your meshes and apply transforms (`Ctrl+A → All Transforms`) so scales and rotations are clean.
   - Use Principled BSDF materials (and `Emission` for cozy glowing windows!).
2. **Export as glTF Binary:**
   - Go to **File → Export → glTF 2.0 (.glb/.gltf)**.
   - Set **Format** to **`glTF Binary (.glb)`**—this packs geometry, materials, and textures into one single self-contained file.
   - Keep **+Y Up** checked (the default) and enable **Apply Modifiers** if you used Subdivision/Mirror/Array modifiers.
3. **Drop the file into the repo:**
   ```text
   public/models/house.glb
   ```
4. **Flip one flag in `src/config.js`:**
   ```js
   house: {
     useGlbModel: true,
     glbPath: 'models/house.glb',
     ...
   }
   ```
5. Reload the browser. `createHouse()` will automatically load `house.glb`, center it, scale it to match the scene, and turn on shadows. (If the file is missing or corrupt, it logs a warning in the browser console and safely falls back to the placeholder cube.)

---

### Performance Budget (Keeping the Raspberry Pi 5 Happy)

Your MacBook has way more GPU power than the Raspberry Pi 5 (1GB RAM), so keep these guardrails in mind as you build:

| Budget Item | Target | Why It Matters |
| --- | --- | --- |
| Frame rate | **60 fps** (30+ min on Pi) | Hit **`F`** to watch the live FPS meter while you build. |
| Triangle count | **Under ~50,000 triangles** | Avoid cranking Subdivision Surface modifiers way up. |
| Texture size | **1024×1024 max** | Pi 5 has 1GB shared RAM; compressed JPG/WebP or 512px PNGs load fast. |
| Shadow lights | **1 max** (already set up) | Extra shadow-casting lights double the GPU work. Use `emissive` materials for glowing windows and fairy lights instead! |
| Reusable assets | Share geometries & materials | Creating 1 `SphereGeometry` + 1 `Material` and reusing them for 30 gumdrops is much faster than creating 30 separate ones. |
| Network calls | **Zero at runtime** | No CDN links or external fonts/images—everything is bundled offline in `dist/`. |

---

## How the Architecture Works

If you're curious how the whole app fits together, here is the 60-second tour. Everything is plain ES-module JavaScript (Vite + Three.js, no frameworks), split into small, single-purpose modules.

### Startup & Per-Frame Data Flow

```text
  index.html + src/main.js
         │
         ├──▶ ViewportController (src/dev/previewMode.js)
         │      └─ Dev: centered 720×1280 frame  |  Prod: full-bleed screen
         │
         ├──▶ SceneRig (src/scene/)
         │      ├─ WebGLRenderer (DPR capped at 1, single soft shadow map)
         │      ├─ PerspectiveCamera (portrait framing)
         │      ├─ Lights (warm key + cool moonlit hemisphere + rim + optional day/night)
         │      └─ Snowy ground disc (receives shadow at Y = 0)
         │
         ├──▶ createHouse() (src/house/) ──▶ normalizeHouse() ──▶ added to scene
         │
         ├──▶ createSnow() (src/effects/snow.js) ──▶ single THREE.Points object
         │
         └──▶ Animation Loop (every frame via requestAnimationFrame):
                input.getHandPosition()   ──▶ number (0..1) or null
                        │
                        ▼
                rotation.update(dt, hand) ──▶ eases to hand angle, or back to auto-rotate
                lights.update(elapsed)    ──▶ optional gentle day/night cycle
                snow.update(dt, elapsed)  ──▶ falls + drifts + wraps flakes
                sceneRig.render()         ──▶ draws frame
```

### The Five Big Design Ideas

1. **Decoupled House Boundary (`src/house/`)**
   `main.js` doesn't know or care whether the house is a cube, 200 lines of procedural Three.js geometry, or a Blender `.glb`. It just awaits `createHouse()` and spins the returned `THREE.Group`. Normalization (`normalize.js`) guarantees consistent size and pivot point every time.

2. **One Central Control Panel (`src/config.js`)**
   All tunable constants—camera position, light colors, snow density, rotation speeds, performance caps—live in `src/config.js` instead of being buried across files. Want to try a gentle day/night cycle? Flip `lighting.dayNightCycle.enabled` to `true`. Want a blizzard? Bump `snow.count` and `snow.maxSpeed`.

3. **Hardware-Ready Input Abstraction (`src/input/`)**
   Later on, we want people to wave a hand in front of the display frame to spin the house using a sensor wired to the Pi. Rather than coupling rotation directly to mouse events, all input goes through one tiny contract:
   - `handPosition` is a number from **`0.0` (left)** to **`1.0` (right)** when a hand is present.
   - `handPosition` is **`null`** when no hand is present.

   Right now, `src/input/mouseInput.js` produces that value from the mouse X coordinate (and arrow keys). Later, we'll fill in the stub in `src/input/websocketInput.js` to read `{ "handPosition": ... }` from a local Python sensor script on the Pi—without touching `rotation.js` or `main.js`.

4. **Frame-Rate-Independent Smooth Easing (`src/scene/rotation.js`)**
   Instead of snapping abruptly when a hand enters or leaves, rotation uses exponential damping (`1 - Math.exp(-damping * dt)`) and shortest-arc angle wrapping. That gives the same smooth feel whether the display runs at 60 fps on a MacBook or 40 fps on the Pi, and smoothly blends angular velocity back into the slow idle spin when `handPosition` returns to `null`.

5. **100% Offline Static Build + Pi-Accurate Dev Preview**
   - `vite.config.js` uses `base: './'` so the compiled `dist/` folder works from any local HTTP server with zero internet connection.
   - Even the snowflake sprite is painted once onto a tiny 32×32 offscreen `<canvas>` at startup (`src/effects/snow.js`)—no external image files needed.
   - In dev mode (`import.meta.env.DEV`), `src/dev/previewMode.js` renders the WebGL canvas at the exact `720×1280` pixel resolution of the Pi's 7" display and scales it down with CSS so it fits comfortably on a MacBook screen. In production builds, that preview chrome disappears completely and the canvas runs full-bleed.

---

## Project Map

```text
gingerbread/
├── .github/workflows/
│   └── deploy.yml              # Builds dist/ on push to main and force-pushes to deploy branch
├── pi/
│   ├── install-updater.sh      # One-time Pi setup for auto-pulling from the deploy branch
│   └── uninstall-updater.sh    # Cleanly removes the Pi updater timer and service
├── index.html                  # Minimal offline-safe page shell
├── package.json                # Scripts: dev (--host), build, preview
├── vite.config.js              # Relative paths ('./') for offline hosting & GitHub Pages
├── public/
│   └── models/                 # Drop house.glb here if using Blender
└── src/
    ├── config.js               # All tunables in one place (start here to tweak!)
    ├── main.js                 # Wires everything together & runs the render loop
    ├── style.css               # Full-bleed layout + dev 720×1280 preview styling
    ├── house/                  # ◀── DO YOUR HOUSE BUILDING HERE
    │   ├── index.js            # createHouse(): loads GLB if enabled, else code house
    │   ├── placeholder.js      # Starter gingerbread cube (replace or expand this!)
    │   └── normalize.js        # Auto-scales, centers, and grounds any house
    ├── scene/
    │   ├── index.js            # Composes scene, fog, snowy ground, and resize
    │   ├── renderer.js         # WebGLRenderer (DPR <= 1, single soft shadow map)
    │   ├── camera.js           # Portrait camera for 720×1280
    │   ├── lights.js           # Warm key, moonlit ambient, rim, optional day/night
    │   └── rotation.js         # Smooth hand-tracking + idle auto-rotate controller
    ├── effects/
    │   └── snow.js             # Single THREE.Points snow system
    ├── input/
    │   ├── index.js            # Unified InputManager exposing handPosition
    │   ├── mouseInput.js       # Mouse X + Arrow keys source
    │   └── websocketInput.js   # Stub + TODO for future Pi hand sensor
    └── dev/
        ├── previewMode.js      # Dev-only centered 720×1280 portrait preview ('P')
        └── statsOverlay.js     # FPS counter overlay ('F')
```

---

## Fun Things to Tweak in `src/config.js`

| Section | What's Inside |
| --- | --- |
| `house` | `useGlbModel`, `glbPath`, `targetSize`, `placeholderColor` |
| `camera` | `fov`, `position`, `lookAt` (adjust if you want to zoom in closer on details) |
| `scene` | Night sky `backgroundColor`, `fogDensity`, `showGround`, `groundColor` |
| `lighting` | Warm `keyLight`, moonlit `ambientLight`, `rimLight`, and `dayNightCycle.enabled` |
| `snow` | `count`, `minSpeed`/`maxSpeed`, `driftAmplitude`, `flakeSize`, `opacity` |
| `rotation` | `autoRotateSpeed`, `handRangeRadians`, `handDamping`, `resumeDamping` |
| `performance` | `maxPixelRatio` (keep `1` for Pi), `antialias`, `shadowsEnabled`, `shadowMapSize` |

---

## Deployment & CI/CD

Pushes to `main` automatically show up on the Raspberry Pi within about a minute—with **no inbound internet access to the Pi, no credentials on the Pi, and no self-hosted GitHub runner**.

### How the Pull-Based Flow Works

```text
  git push origin main
         │
         ▼
  GitHub Actions (.github/workflows/deploy.yml)
    • runs `npm ci && npm run build` (Node 22)
    • force-pushes `dist/` as a single commit (`Deploy <short-sha>`)
      to the `deploy` branch
         │
         ▼ (every 1 minute via systemd timer)
  Raspberry Pi (/home/admin/update-gingerbread.sh)
    • shallow fetches `origin/deploy` (exits cleanly if offline)
    • if `origin/deploy` differs from `HEAD`:
        - `git reset --hard origin/deploy` in `/home/admin/gingerbread-dist`
        - `pkill chromium` → tty1 `~/.bash_profile` relaunches Chromium
          pointing at `http://localhost:8080` (`gingerbread-web`)
```

Because `deploy` is always a single-commit orphan branch and the Pi uses a `--depth 1` shallow clone, the `.git` folder on the Pi stays tiny and old hashed Vite assets are cleaned up automatically.

### Installing the Updater on the Pi (One-Time Setup)

First, make sure the **Build and Deploy** GitHub Action has run at least once so the `deploy` branch exists. Then SSH into the Pi as `admin` (`ssh admin@raspberrypi`) and run:

```bash
curl -fsSL https://raw.githubusercontent.com/jmcconne10/gingerbread/main/pi/install-updater.sh | bash
```

What this script does (and it's safe to re-run):
- Installs `git` if it isn't installed yet.
- Clones `deploy` into a temp folder, backs up your existing `/home/admin/gingerbread-dist` to `/home/admin/gingerbread-dist.bak-YYYYMMDD-HHMMSS`, and swaps the clone into place.
- Creates `/home/admin/update-gingerbread.sh`, `/etc/systemd/system/gingerbread-update.service` (`oneshot`, `User=admin`), and `/etc/systemd/system/gingerbread-update.timer` (runs 1 minute after boot and every minute thereafter).
- Enables and starts the timer, restarts `gingerbread-web` so Python serves the new directory, and prints a status summary.

To remove the auto-updater later (leaving `/home/admin/gingerbread-dist` and `gingerbread-web` untouched):

```bash
curl -fsSL https://raw.githubusercontent.com/jmcconne10/gingerbread/main/pi/uninstall-updater.sh | bash
```

### Day-to-Day Pi Operations

- **Check updater logs** (silent when offline or already up to date; logs one line whenever a new build lands):
  ```bash
  journalctl -u gingerbread-update -n 30
  # or follow live:
  journalctl -u gingerbread-update -f
  ```
- **Force an immediate update** (don't wait for the next 1-minute tick):
  ```bash
  sudo systemctl start gingerbread-update.service
  ```
- **Check what build is currently on the Pi**:
  ```bash
  git -C /home/admin/gingerbread-dist log -1 --oneline
  ```

### Rolling Back a Bad Deploy

- **Easiest (GitHub UI):** Open the **Actions** tab → **Build and Deploy** → pick the last known-good run → click **Re-run all jobs**. That rebuilds that older commit and force-pushes it to `deploy`; the Pi picks it up within ~1 minute.
- **Clean forward revert (git):** On your laptop, revert the bad commit on `main` and push:
  ```bash
  git revert <bad-sha>
  git push origin main
  ```
- **Direct branch reset (advanced):** If you have a known-good build locally in `dist/`, you can also trigger **Build and Deploy** manually via **Actions → Build and Deploy → Run workflow** after reverting `main`, or force-push a previous build to `deploy`.

### Phone Preview via GitHub Pages (Optional)

Because `vite.config.js` already sets `base: './'` (relative asset URLs for JS, CSS, `.glb` models, and textures) and the workflow writes a `.nojekyll` file into `dist/`, the `deploy` branch works out of the box with GitHub Pages:

1. In your GitHub repo, go to **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose Branch **`deploy`** and folder **`/ (root)`**, then click **Save**.

After a minute or two, every push to `main` is also live at:
`https://jmcconne10.github.io/gingerbread/` — handy for previewing portrait framing right on a phone!

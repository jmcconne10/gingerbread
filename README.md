# Digital Gingerbread House

A cozy, animated 3D gingerbread house built for our family Christmas display—running full-screen and completely offline on a Raspberry Pi 5 driving a 7" portrait display (`720x1280`).

Right now the centerpiece is a simple gingerbread-brown placeholder cube so the full pipeline (portrait framing, warm/moonlit lighting, particle snow, smooth auto-rotate, hand-position input, and static offline build) is ready to go. Swapping in the real house—either built in Three.js or exported from Blender—takes only a few lines.

## Quick Start

Requires Node.js (v18+ recommended).

```bash
npm install
npm run dev
```

Vite starts with `--host`, so you can preview on your MacBook in Chrome or from another device on your local network.

### Dev Controls

- **Move mouse left/right** across the display: smoothly turns the house. Move the cursor off the frame to ease back into idle auto-rotate.
- **Left / Right Arrow keys**: nudge the rotation; stops and eases back to auto-rotate after a short idle pause (or immediately with **Escape**).
- **`F` key**: toggle the `stats.js` FPS overlay.
- **`P` key** (dev mode only): toggle between the centered `720x1280` portrait preview frame and full-window view (add `?fullscreen` to the URL to start full-window).

### Production Build & Preview

```bash
npm run build     # Outputs a static, 100% offline site in dist/
npm run preview   # Serves dist/ locally for final checks
```

## Swapping the Placeholder Cube for the Real House

Everything in the app expects one function—`createHouse()` in `src/house/index.js`—returning a `THREE.Object3D`. Whatever it returns is automatically passed through `normalizeHouse()` (`src/house/normalize.js`), which:

1. Scales the object uniformly so its largest dimension matches `config.house.targetSize`.
2. Centers it horizontally (`X = 0`, `Z = 0`) and rests its base cleanly on the snow (`Y = 0`).
3. Enables shadows on all child meshes.

That means lights, snow, camera framing, and rotation keep working without any changes.

### Option A: Build the House in Code (`src/house/`)

1. Replace the cube in `src/house/placeholder.js` (or add new builder modules under `src/house/` and import them from `src/house/index.js`).
2. Group your meshes (`walls`, `roof`, `icing`, `gumdrops`, `windows`, etc.) into a `THREE.Group` and return it.
3. Keep geometry lightweight—reuse geometries and materials wherever possible (e.g., shared gumdrop/candy materials) to stay well under the Pi 5 budget.

### Option B: Drop in a Blender `.glb` Model

1. Export your model from Blender (**File → Export → glTF 2.0 (.glb/.gltf)**) using these settings:
   - **Format**: `glTF Binary (.glb)` (single self-contained file with embedded textures)
   - **Transform**: check **+Y Up** (default in Blender's glTF exporter), and **Apply Modifiers** / apply transforms (`Ctrl+A → All Transforms` in Blender before exporting) so scales and origins are clean
   - **Geometry**: keep total scene triangles under **~50k**
   - **Textures**: cap image textures at **1024×1024 max** (JPEG/WebP or compressed PNG) to stay comfortably within the Pi 5's 1GB RAM
2. Save the exported file to:
   ```text
   public/models/house.glb
   ```
3. Open `src/config.js` and flip the flag:
   ```js
   house: {
     useGlbModel: true,
     glbPath: 'models/house.glb',
     ...
   }
   ```
4. Reload the app. If the file is missing or fails to load, the app logs a warning and falls back to the placeholder cube.

## Where the Tunables Live

All scene parameters live in **`src/config.js`**:

| Section | What you can tune |
| --- | --- |
| `display` | Target portrait resolution (`720x1280`) |
| `performance` | `maxPixelRatio` (capped at `1` for Pi 5), antialiasing, shadow toggle & shadow map size |
| `house` | `useGlbModel`, `glbPath`, `targetSize`, shadow flags, placeholder color |
| `camera` | Field of view, camera position, and look-at target |
| `scene` | Night sky color, fog density, snowy ground toggle/radius/color |
| `lighting` | Warm shadow-casting key light, cool moonlit ambient, rim light, and optional `dayNightCycle` (`enabled: false` by default) |
| `snow` | Flake count, volume, fall speed, horizontal drift, size, opacity |
| `rotation` | Idle `autoRotateSpeed`, hand rotation range, hand-tracking damping, and auto-rotate resume easing |
| `input` | Arrow key nudge step, keyboard idle timeout, and future WebSocket URL/toggle |
| `dev` | Default portrait preview mode and FPS stats toggle key |

## Input & Future Hand Sensor

Input is abstracted behind a single value—`handPosition` (`0` to `1` left-to-right, or `null` when no hand is present)—managed by `src/input/index.js`:

- **`src/input/mouseInput.js`**: active now (mouse X + arrow keys).
- **`src/input/websocketInput.js`**: stub with `TODO` comments for wiring a local Pi hand-sensor WebSocket daemon later.

## Project Structure

```text
src/
├── config.js               # Central tunables
├── main.js                 # App entry point & animation loop
├── style.css               # Full-bleed kiosk layout + dev portrait frame
├── house/
│   ├── index.js            # createHouse() entry point + GLB loader
│   ├── placeholder.js      # Gingerbread cube stand-in
│   └── normalize.js        # Auto-center & consistent scaling
├── scene/
│   ├── index.js            # Scene rig + snowy ground + resize
│   ├── renderer.js         # WebGLRenderer (DPR <= 1, single soft shadow map)
│   ├── camera.js           # Portrait PerspectiveCamera
│   ├── lights.js           # Warm key, moonlit ambient, rim, optional day/night
│   └── rotation.js         # Smooth hand-tracking & auto-rotate easing
├── effects/
│   └── snow.js             # Single THREE.Points particle system
├── input/
│   ├── index.js            # Unified handPosition manager
│   ├── mouseInput.js       # Mouse X & arrow-key source
│   └── websocketInput.js   # Future hand-sensor stub
└── dev/
    ├── previewMode.js      # Dev-only 720x1280 centered preview
    └── statsOverlay.js     # 'F'-toggled stats.js FPS meter
```

## Deploying to the Pi (Outline)

*Placeholder checklist—we'll flesh out exact systemd unit files and kiosk scripts once the Pi is set up.*

1. **Build the static site** on a MacBook:
   ```bash
   npm run build
   ```
   Verify `dist/` runs cleanly offline with `npm run preview`.
2. **Copy `dist/` to the Raspberry Pi**:
   ```bash
   rsync -av --delete dist/ pi@gingerbread.local:~/gingerbread-dist/
   ```
3. **Serve `dist/` locally on the Pi** (offline, no Node required on the Pi):
   - Use Python's built-in HTTP server (`python3 -m http.server 8080 --directory ~/gingerbread-dist`) or a lightweight static server (`caddy` / `nginx`), managed by a `systemd` service so it starts on boot.
4. **Configure the 7" Touch Display 2 in portrait (`720x1280`)** via Raspberry Pi OS display settings / Wayland (`wayfire`/`labwc`) rotation.
5. **Launch Chromium in kiosk mode on boot**:
   ```bash
   chromium-browser \
     --kiosk \
     --noerrdialogs \
     --disable-infobars \
     --check-for-update-interval=31536000 \
     --autoplay-policy=no-user-gesture-required \
     http://localhost:8080
   ```
   Disable screen blanking/sleep and hide the mouse cursor (`unclutter` or Wayland cursor hide) so it looks like a dedicated holiday display frame.

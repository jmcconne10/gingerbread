/**
 * Central configuration for the Digital Gingerbread House.
 * Tweak framing, lighting, snow, rotation, input, and performance settings here.
 */
export const config = {
  // Target display dimensions (Raspberry Pi Touch Display 2 in portrait).
  display: {
    width: 720,
    height: 1280,
  },

  // Performance guardrails for Raspberry Pi 5 (1GB RAM).
  performance: {
    maxPixelRatio: 1, // Keep at 1 for smooth 60 fps on Pi 5.
    antialias: true,
    shadowsEnabled: true,
    shadowMapSize: 1024, // Single shadow map; drop to 512 if needed.
  },

  // House model source and normalization settings.
  house: {
    // Flip to true after dropping a Blender export at public/models/house.glb.
    useGlbModel: true,
    glbPath: 'public/models/gingerbread_house-v1.glb',
    // Largest dimension of the normalized house in world units.
    targetSize: 2.0,
    castShadow: true,
    receiveShadow: true,
    placeholderColor: 0x9c5a2b, // Warm gingerbread brown.
  },

  // Portrait camera composition.
  camera: {
    fov: 42,
    near: 0.1,
    far: 50,
    position: [0, 2.2, 8.2],
    lookAt: [0, 1.0, 0],
  },

  // Scene atmosphere and lighting.
  scene: {
    backgroundColor: 0x0e1828, // Cozy winter twilight sky.
    fogDensity: 0.045,
    showGround: true,
    groundRadius: 7.5,
    groundColor: 0xdbe6f4,
  },

  lighting: {
    // Warm key light (the single shadow-casting light in the scene).
    keyLight: {
      color: 0xffd2a1,
      intensity: 2.3,
      position: [4.2, 6.2, 4.8],
      shadowFrustum: 3.4,
    },
    // Cool moonlit ambient hemisphere light (zero shadow cost).
    ambientLight: {
      skyColor: 0x7ba4d9,
      groundColor: 0x2c2233,
      intensity: 0.85,
    },
    // Soft non-shadow cool rim light to keep the back side legible as it turns.
    rimLight: {
      color: 0x8bb6f0,
      intensity: 0.45,
      position: [-4.5, 3.5, -4.0],
    },
    // Optional gentle day/night cycle (off by default).
    dayNightCycle: {
      enabled: false,
      durationSeconds: 60,
    },
  },

  // Single THREE.Points snow particle system.
  snow: {
    count: 360,
    areaWidth: 6.5,
    areaHeight: 9.0,
    areaDepth: 6.5,
    minY: -0.2,
    minSpeed: 0.45,
    maxSpeed: 1.05,
    driftAmplitude: 0.25,
    flakeSize: 0.14,
    opacity: 0.85,
    color: 0xffffff,
  },

  // Idle auto-rotate and hand-driven rotation easing.
  rotation: {
    autoRotateSpeed: 0.11, // Radians per second (slow, cozy spin).
    handRangeRadians: Math.PI * 2, // Full 360-degree turn across handPosition 0..1.
    handDamping: 6.0, // Higher = snappier tracking toward handPosition.
    resumeDamping: 3.0, // How smoothly rotation eases back into auto-rotate.
  },

  // Input behavior (MouseInput now; WebSocket sensor later).
  input: {
    arrowStep: 0.04, // Fraction of 0..1 per arrow key press.
    keyboardIdleTimeoutMs: 3000, // Release keyboard control back to auto-rotate.
    websocket: {
      enabled: false,
      url: 'ws://localhost:8765',
    },
  },

  // Development-only helpers (automatically stripped/disabled in production builds).
  dev: {
    portraitPreviewDefault: true, // Press 'P' in dev to toggle 720x1280 preview frame.
    statsToggleKey: 'f', // Press 'F' to toggle stats.js FPS overlay.
  },
};

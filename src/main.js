import './style.css';
import * as THREE from 'three';
import { createSceneRig } from './scene/index.js';
import { createRotationController } from './scene/rotation.js';
import { createHouse } from './house/index.js';
import { createSnow } from './effects/snow.js';
import { createInputManager } from './input/index.js';
import { createStatsOverlay } from './dev/statsOverlay.js';
import { createViewportController } from './dev/previewMode.js';

async function start() {
  const stage = document.getElementById('stage');
  const canvas = document.getElementById('scene-canvas');

  let sceneRig = null;
  const viewport = createViewportController(stage, (width, height) => {
    if (sceneRig) {
      sceneRig.resize(width, height);
    }
  });

  sceneRig = createSceneRig(canvas, viewport.initialSize.width, viewport.initialSize.height);

  const snow = createSnow();
  sceneRig.scene.add(snow.points);

  const input = createInputManager(canvas);
  const stats = createStatsOverlay();

  // Load either the configured .glb model or the placeholder gingerbread cube.
  const house = await createHouse();
  sceneRig.scene.add(house);

  const rotation = createRotationController(house);
  const clock = new THREE.Clock();
  let animationFrameId = 0;

  function animate() {
    animationFrameId = window.requestAnimationFrame(animate);
    stats.begin();

    const delta = clock.getDelta();
    const elapsed = clock.elapsedTime;

    const handPosition = input.getHandPosition();
    rotation.update(delta, handPosition);
    sceneRig.lights.update(elapsed);
    snow.update(delta, elapsed);

    sceneRig.render();
    stats.end();
  }

  animate();

  function cleanup() {
    window.cancelAnimationFrame(animationFrameId);
    input.dispose();
    stats.dispose();
    snow.dispose();
    viewport.dispose();
    sceneRig.dispose();
  }

  if (import.meta.hot) {
    import.meta.hot.dispose(cleanup);
  }
}

start();

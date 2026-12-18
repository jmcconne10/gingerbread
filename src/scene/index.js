import * as THREE from 'three';
import { config } from '../config.js';
import { createRenderer } from './renderer.js';
import { createCamera } from './camera.js';
import { createLights } from './lights.js';

function createSnowGround() {
  const geometry = new THREE.CircleGeometry(config.scene.groundRadius, 32);
  const material = new THREE.MeshStandardMaterial({
    color: config.scene.groundColor,
    roughness: 0.95,
    metalness: 0.0,
  });

  const ground = new THREE.Mesh(geometry, material);
  ground.name = 'SnowGround';
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = config.performance.shadowsEnabled;
  return ground;
}

/**
 * Composes the core Three.js scene, renderer, camera, lighting, and snowy ground.
 */
export function createSceneRig(canvas, initialWidth, initialHeight) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(config.scene.backgroundColor);

  if (config.scene.fogDensity > 0) {
    scene.fog = new THREE.FogExp2(config.scene.backgroundColor, config.scene.fogDensity);
  }

  const renderer = createRenderer(canvas);
  const camera = createCamera(initialWidth, initialHeight);
  const lights = createLights(scene);

  let ground = null;
  if (config.scene.showGround) {
    ground = createSnowGround();
    scene.add(ground);
  }

  function resize(width, height) {
    const safeWidth = Math.max(width, 1);
    const safeHeight = Math.max(height, 1);
    camera.aspect = safeWidth / safeHeight;
    camera.updateProjectionMatrix();
    // false keeps CSS sizing under layout control (important for dev preview scaling).
    renderer.setSize(safeWidth, safeHeight, false);
  }

  resize(initialWidth, initialHeight);

  function render() {
    renderer.render(scene, camera);
  }

  function dispose() {
    if (ground) {
      ground.geometry.dispose();
      ground.material.dispose();
    }
    renderer.dispose();
  }

  return {
    scene,
    renderer,
    camera,
    lights,
    resize,
    render,
    dispose,
  };
}

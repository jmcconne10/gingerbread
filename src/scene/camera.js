import * as THREE from 'three';
import { config } from '../config.js';

/**
 * Creates a PerspectiveCamera framed for the 720x1280 portrait display.
 */
export function createCamera(width, height) {
  const { fov, near, far, position, lookAt } = config.camera;
  const aspect = width / Math.max(height, 1);

  const camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
  camera.position.set(position[0], position[1], position[2]);
  camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);

  return camera;
}

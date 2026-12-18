import * as THREE from 'three';
import { config } from '../config.js';

/**
 * Creates the temporary placeholder object: a single warm gingerbread-brown cube.
 *
 * To build the real gingerbread house in code, replace the contents of this file
 * (or add new modules in src/house/) and return a THREE.Object3D (such as a THREE.Group).
 * normalizeHouse() will automatically center and scale whatever you return.
 */
export function createPlaceholderHouse() {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial({
    color: config.house.placeholderColor,
    roughness: 0.85,
    metalness: 0.05,
  });

  const cube = new THREE.Mesh(geometry, material);
  cube.name = 'PlaceholderGingerbreadCube';
  return cube;
}

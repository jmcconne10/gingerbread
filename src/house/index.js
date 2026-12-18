import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { config } from '../config.js';
import { createPlaceholderHouse } from './placeholder.js';
import { normalizeHouse } from './normalize.js';

function resolveAssetUrl(relativePath) {
  const base = import.meta.env.BASE_URL || './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = relativePath.replace(/^\/+/, '');
  return `${cleanBase}${cleanPath}`;
}

async function loadGlbHouse(glbPath) {
  const url = resolveAssetUrl(glbPath);
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);
  return gltf.scene;
}

/**
 * Single entry point for loading or constructing the centerpiece house.
 *
 * Always returns a normalized THREE.Object3D (centered X/Z, base at Y=0,
 * scaled to config.house.targetSize) so lighting, camera, snow, and rotation
 * behave identically whether using the placeholder, a code-built house, or a .glb.
 */
export async function createHouse() {
  let rawHouse = null;

  if (config.house.useGlbModel) {
    try {
      rawHouse = await loadGlbHouse(config.house.glbPath);
      console.info(`[house] Loaded GLB model from ${config.house.glbPath}`);
    } catch (error) {
      console.warn(
        `[house] Could not load "${config.house.glbPath}" (falling back to placeholder cube).`,
        error,
      );
    }
  }

  if (!rawHouse) {
    rawHouse = createPlaceholderHouse();
  }

  return normalizeHouse(rawHouse, {
    targetSize: config.house.targetSize,
    castShadow: config.house.castShadow,
    receiveShadow: config.house.receiveShadow,
  });
}

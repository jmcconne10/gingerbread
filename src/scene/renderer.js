import * as THREE from 'three';
import { config } from '../config.js';

/**
 * Creates the WebGLRenderer configured for smooth performance on a Raspberry Pi 5.
 * Device pixel ratio is capped via config.performance.maxPixelRatio (default 1).
 */
export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: config.performance.antialias,
    powerPreference: 'high-performance',
  });

  const pixelRatio = Math.min(window.devicePixelRatio || 1, config.performance.maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  renderer.shadowMap.enabled = config.performance.shadowsEnabled;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  return renderer;
}

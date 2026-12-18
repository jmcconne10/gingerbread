import * as THREE from 'three';
import { config } from '../config.js';

/**
 * Sets up the scene lighting:
 * - One warm shadow-casting directional key light (stays within the Pi 5 budget)
 * - One cool moonlit hemisphere ambient light
 * - One subtle non-shadow rim light for silhouette clarity as the house rotates
 * - An optional gentle day/night cycle (disabled by default in config.js)
 */
export function createLights(scene) {
  const { keyLight: keyCfg, ambientLight: ambCfg, rimLight: rimCfg, dayNightCycle } = config.lighting;

  // 1. Warm key light (the only shadow-casting light in the scene).
  const keyLight = new THREE.DirectionalLight(keyCfg.color, keyCfg.intensity);
  keyLight.position.set(keyCfg.position[0], keyCfg.position[1], keyCfg.position[2]);

  if (config.performance.shadowsEnabled) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = config.performance.shadowMapSize;
    keyLight.shadow.mapSize.height = config.performance.shadowMapSize;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;

    const r = keyCfg.shadowFrustum;
    keyLight.shadow.camera.left = -r;
    keyLight.shadow.camera.right = r;
    keyLight.shadow.camera.top = r;
    keyLight.shadow.camera.bottom = -r;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  // 2. Cool moonlit ambient hemisphere light.
  const ambientLight = new THREE.HemisphereLight(
    ambCfg.skyColor,
    ambCfg.groundColor,
    ambCfg.intensity,
  );
  scene.add(ambientLight);

  // 3. Soft moonlit rim light (no shadows) to separate edges from the dark winter sky.
  const rimLight = new THREE.DirectionalLight(rimCfg.color, rimCfg.intensity);
  rimLight.position.set(rimCfg.position[0], rimCfg.position[1], rimCfg.position[2]);
  scene.add(rimLight);

  // Scratch colors reused by the optional day/night cycle (zero per-frame allocations).
  const nightSkyColor = new THREE.Color(config.scene.backgroundColor);
  const duskSkyColor = new THREE.Color(0x2d456b);
  const workingSkyColor = new THREE.Color();

  const nightKeyColor = new THREE.Color(keyCfg.color);
  const dayKeyColor = new THREE.Color(0xfff1dc);

  const nightAmbientSky = new THREE.Color(ambCfg.skyColor);
  const dayAmbientSky = new THREE.Color(0xc4dcf7);

  function update(elapsedSeconds) {
    if (!dayNightCycle.enabled) {
      return;
    }

    const cycle = (elapsedSeconds / dayNightCycle.durationSeconds) * Math.PI * 2;
    // Smooth 0..1 wave: 0 = cozy twilight night, 1 = soft winter daylight.
    const daylight = (Math.sin(cycle - Math.PI / 2) + 1) * 0.5;

    workingSkyColor.copy(nightSkyColor).lerp(duskSkyColor, daylight);
    if (scene.background && scene.background.isColor) {
      scene.background.copy(workingSkyColor);
    }
    if (scene.fog) {
      scene.fog.color.copy(workingSkyColor);
    }

    keyLight.color.copy(nightKeyColor).lerp(dayKeyColor, daylight);
    keyLight.intensity = THREE.MathUtils.lerp(keyCfg.intensity * 0.85, keyCfg.intensity * 1.15, daylight);

    // Gently arc the key light across the sky over the cycle.
    const radius = Math.hypot(keyCfg.position[0], keyCfg.position[2]);
    const angle = Math.atan2(keyCfg.position[2], keyCfg.position[0]) + Math.sin(cycle) * 0.45;
    keyLight.position.x = Math.cos(angle) * radius;
    keyLight.position.z = Math.sin(angle) * radius;
    keyLight.position.y = THREE.MathUtils.lerp(keyCfg.position[1] * 0.85, keyCfg.position[1] * 1.15, daylight);

    ambientLight.color.copy(nightAmbientSky).lerp(dayAmbientSky, daylight);
    ambientLight.intensity = THREE.MathUtils.lerp(ambCfg.intensity * 0.85, ambCfg.intensity * 1.25, daylight);
  }

  return {
    keyLight,
    ambientLight,
    rimLight,
    update,
  };
}

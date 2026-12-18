import * as THREE from 'three';
import { config } from '../config.js';

/**
 * Generates a soft round snowflake sprite on an offscreen canvas so the app
 * stays 100% self-contained with zero external image fetches.
 */
function createSnowflakeTexture() {
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.85)');
  gradient.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Lightweight snow particle system using a single THREE.Points object.
 * No per-flake meshes and no per-frame memory allocations.
 */
export function createSnow() {
  const {
    count,
    areaWidth,
    areaHeight,
    areaDepth,
    minY,
    minSpeed,
    maxSpeed,
    driftAmplitude,
    flakeSize,
    opacity,
    color,
  } = config.snow;

  const positions = new Float32Array(count * 3);
  const baseX = new Float32Array(count);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  const maxY = minY + areaHeight;

  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * areaWidth;
    const y = minY + Math.random() * areaHeight;
    const z = (Math.random() - 0.5) * areaDepth;

    baseX[i] = x;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    speeds[i] = minSpeed + Math.random() * (maxSpeed - minSpeed);
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  const positionAttribute = new THREE.BufferAttribute(positions, 3);
  geometry.setAttribute('position', positionAttribute);

  const texture = createSnowflakeTexture();
  const material = new THREE.PointsMaterial({
    color,
    size: flakeSize,
    map: texture,
    transparent: true,
    opacity,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'SnowParticles';

  function update(deltaSeconds, elapsedSeconds) {
    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      let y = positions[idx + 1] - speeds[i] * deltaSeconds;

      if (y < minY) {
        y = maxY;
        baseX[i] = (Math.random() - 0.5) * areaWidth;
        positions[idx + 2] = (Math.random() - 0.5) * areaDepth;
      }

      positions[idx] = baseX[i] + Math.sin(elapsedSeconds * 0.9 + phases[i]) * driftAmplitude;
      positions[idx + 1] = y;
    }

    positionAttribute.needsUpdate = true;
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
    texture.dispose();
  }

  return {
    points,
    update,
    dispose,
  };
}

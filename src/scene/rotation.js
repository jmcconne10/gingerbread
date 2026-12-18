import { config } from '../config.js';

/**
 * Wraps an angle delta into [-PI, PI] so transitions take the shortest path.
 */
function wrapAngleDelta(delta) {
  let wrapped = (delta + Math.PI) % (Math.PI * 2);
  if (wrapped < 0) {
    wrapped += Math.PI * 2;
  }
  return wrapped - Math.PI;
}

/**
 * Controls the house's Y-axis rotation:
 * - When handPosition is a number (0..1), eases smoothly toward the mapped angle.
 * - When handPosition is null, eases angular velocity smoothly back into idle auto-rotate.
 */
export function createRotationController(targetObject) {
  const {
    autoRotateSpeed,
    handRangeRadians,
    handDamping,
    resumeDamping,
  } = config.rotation;

  let angle = targetObject.rotation.y;
  let angularVelocity = autoRotateSpeed;

  function update(deltaSeconds, handPosition) {
    // Clamp dt to prevent big jumps after switching browser tabs.
    const dt = Math.min(deltaSeconds, 0.1);

    if (handPosition !== null) {
      const targetAngle = (handPosition - 0.5) * handRangeRadians;
      const shortestDelta = wrapAngleDelta(targetAngle - angle);
      const factor = 1 - Math.exp(-handDamping * dt);
      const step = shortestDelta * factor;

      angle += step;
      angularVelocity = dt > 0 ? step / dt : 0;
    } else {
      const blend = 1 - Math.exp(-resumeDamping * dt);
      angularVelocity += (autoRotateSpeed - angularVelocity) * blend;
      angle += angularVelocity * dt;
    }

    targetObject.rotation.y = angle;
  }

  return {
    update,
  };
}

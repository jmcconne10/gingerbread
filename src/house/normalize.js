import * as THREE from 'three';

/**
 * Normalizes any THREE.Object3D so swapping between the placeholder cube,
 * a code-built house, or an imported Blender .glb keeps framing consistent.
 *
 * What it does:
 * 1. Uniformly scales the object so its largest dimension matches targetSize.
 * 2. Centers it horizontally (X = 0, Z = 0).
 * 3. Places its bottom cleanly on the ground plane (Y = 0).
 * 4. Enables shadows on all child meshes.
 *
 * Returns a wrapper THREE.Group whose origin is the ground-center pivot,
 * so rotating the group always spins the house cleanly in place.
 */
export function normalizeHouse(object, options = {}) {
  const {
    targetSize = 2.0,
    castShadow = true,
    receiveShadow = true,
  } = options;

  const wrapper = new THREE.Group();
  wrapper.name = 'NormalizedHouse';
  wrapper.add(object);

  object.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = castShadow;
      child.receiveShadow = receiveShadow;
    }
  });

  // Measure the unscaled bounding box.
  wrapper.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);

  if (box.isEmpty()) {
    console.warn('[house] Loaded object has an empty bounding box; skipping normalization.');
    return wrapper;
  }

  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDimension = Math.max(size.x, size.y, size.z);

  if (maxDimension > 0) {
    const scale = targetSize / maxDimension;
    object.scale.multiplyScalar(scale);
  }

  // Re-measure after scaling so centering accounts for any child transforms.
  wrapper.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(object);
  const scaledCenter = new THREE.Vector3();
  const scaledSize = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  scaledBox.getSize(scaledSize);

  // Shift child inside the wrapper: center X/Z at 0, rest base at Y = 0.
  object.position.x -= scaledCenter.x;
  object.position.z -= scaledCenter.z;
  object.position.y -= scaledBox.min.y;

  wrapper.userData.normalizedSize = {
    width: scaledSize.x,
    height: scaledSize.y,
    depth: scaledSize.z,
  };

  return wrapper;
}

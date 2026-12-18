import { config } from '../config.js';
import { MouseInput } from './mouseInput.js';
import { WebSocketInput } from './websocketInput.js';

/**
 * Unified input manager exposing a single `handPosition` value:
 * - number in [0, 1] (left-to-right) when a hand/pointer is active
 * - null when idle (so the house eases back into auto-rotate)
 */
export function createInputManager(element) {
  const mouseInput = new MouseInput(element);
  const websocketInput = config.input.websocket.enabled
    ? new WebSocketInput(config.input.websocket.url)
    : null;

  /**
   * Returns the active handPosition, preferring the physical sensor if enabled
   * and currently detecting a hand, otherwise falling back to mouse/keyboard.
   *
   * @returns {number | null}
   */
  function getHandPosition() {
    if (websocketInput) {
      const sensorValue = websocketInput.getHandPosition();
      if (sensorValue !== null) {
        return sensorValue;
      }
    }
    return mouseInput.getHandPosition();
  }

  function dispose() {
    mouseInput.dispose();
    if (websocketInput) {
      websocketInput.dispose();
    }
  }

  return {
    getHandPosition,
    dispose,
  };
}

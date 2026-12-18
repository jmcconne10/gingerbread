/**
 * STUB: Future WebSocket input source for a physical hand sensor on the Raspberry Pi.
 *
 * TODO(hand-sensor): Implement this source when the Pi hand sensor bridge is ready.
 * Suggested contract for the local sensor daemon (e.g. Python script on ws://localhost:8765):
 *   1. Open a WebSocket to `this.url` and auto-reconnect on close with a short backoff.
 *   2. Expect JSON messages of the shape:
 *        { "handPosition": 0.0..1.0 }  // when a hand is detected left-to-right
 *        { "handPosition": null }      // when no hand is present
 *   3. Clamp incoming numbers to [0, 1] and ignore malformed packets.
 *   4. Add a stale-reading timeout (e.g. 500ms) so `handPosition` resets to `null`
 *      if the sensor stops reporting, letting the house ease back into auto-rotate.
 *   5. Enable via `config.input.websocket.enabled = true` in src/config.js.
 */
export class WebSocketInput {
  constructor(url) {
    this.url = url;
    this.handPosition = null;
    // TODO(hand-sensor): Connect WebSocket here when implemented.
  }

  /**
   * @returns {number | null} 0..1 left-to-right, or null when no hand is present
   */
  getHandPosition() {
    return this.handPosition;
  }

  dispose() {
    // TODO(hand-sensor): Close WebSocket and clear reconnect/stale timers here.
    this.handPosition = null;
  }
}

import { config } from '../config.js';

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

/**
 * Mouse + keyboard input source producing a normalized handPosition:
 * - Number in [0, 1] for left-to-right position across the viewport
 * - null when no hand (cursor/key input) is active
 */
export class MouseInput {
  constructor(element) {
    this.element = element;
    this.handPosition = null;
    this.keyboardIdleTimer = null;

    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseLeave = this.onMouseLeave.bind(this);
    this.onWindowBlur = this.onWindowBlur.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);

    this.element.addEventListener('mousemove', this.onMouseMove);
    this.element.addEventListener('mouseleave', this.onMouseLeave);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('keydown', this.onKeyDown);
  }

  onMouseMove(event) {
    this.clearKeyboardIdleTimer();

    const rect = this.element.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }

    const normalizedX = (event.clientX - rect.left) / rect.width;
    this.handPosition = clamp01(normalizedX);
  }

  onMouseLeave() {
    this.clearKeyboardIdleTimer();
    this.handPosition = null;
  }

  onWindowBlur() {
    this.clearKeyboardIdleTimer();
    this.handPosition = null;
  }

  onKeyDown(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const base = this.handPosition === null ? 0.5 : this.handPosition;
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      this.handPosition = clamp01(base + direction * config.input.arrowStep);
      this.scheduleKeyboardIdleRelease();
      return;
    }

    if (event.key === 'Escape') {
      this.clearKeyboardIdleTimer();
      this.handPosition = null;
    }
  }

  scheduleKeyboardIdleRelease() {
    this.clearKeyboardIdleTimer();
    const timeoutMs = config.input.keyboardIdleTimeoutMs;
    if (timeoutMs > 0) {
      this.keyboardIdleTimer = window.setTimeout(() => {
        this.handPosition = null;
        this.keyboardIdleTimer = null;
      }, timeoutMs);
    }
  }

  clearKeyboardIdleTimer() {
    if (this.keyboardIdleTimer !== null) {
      window.clearTimeout(this.keyboardIdleTimer);
      this.keyboardIdleTimer = null;
    }
  }

  /**
   * @returns {number | null} 0..1 left-to-right, or null when inactive
   */
  getHandPosition() {
    return this.handPosition;
  }

  dispose() {
    this.clearKeyboardIdleTimer();
    this.element.removeEventListener('mousemove', this.onMouseMove);
    this.element.removeEventListener('mouseleave', this.onMouseLeave);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('keydown', this.onKeyDown);
  }
}

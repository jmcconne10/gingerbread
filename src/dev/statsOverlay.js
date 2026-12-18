import Stats from 'stats.js';
import { config } from '../config.js';

/**
 * Lightweight stats.js FPS overlay toggled with the 'F' key.
 * Hidden by default so the display frame stays clean.
 */
export function createStatsOverlay() {
  const stats = new Stats();
  stats.showPanel(0); // 0: FPS

  stats.dom.style.position = 'fixed';
  stats.dom.style.top = '10px';
  stats.dom.style.left = '10px';
  stats.dom.style.zIndex = '1000';
  stats.dom.style.display = 'none';
  document.body.appendChild(stats.dom);

  let visible = false;
  const toggleKey = (config.dev.statsToggleKey || 'f').toLowerCase();

  function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    if (event.key.toLowerCase() === toggleKey) {
      visible = !visible;
      stats.dom.style.display = visible ? 'block' : 'none';
    }
  }

  window.addEventListener('keydown', onKeyDown);

  return {
    begin() {
      if (visible) {
        stats.begin();
      }
    },
    end() {
      if (visible) {
        stats.end();
      }
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      stats.dom.remove();
    },
  };
}

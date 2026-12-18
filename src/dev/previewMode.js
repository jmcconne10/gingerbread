import { config } from '../config.js';

/**
 * Manages the viewport dimensions for the renderer:
 * - In production builds: always full-bleed window size (720x1280 on the Pi display).
 * - In dev mode (`npm run dev`): renders inside a fixed 720x1280 portrait frame
 *   centered in the browser window, scaled via CSS transform so it fits on laptop screens.
 *   Press 'P' in dev mode to toggle between the 720x1280 preview and full-window view.
 */
export function createViewportController(stageElement, onResize) {
  const isDev = import.meta.env.DEV;
  const targetWidth = config.display.width;
  const targetHeight = config.display.height;

  const params = new URLSearchParams(window.location.search);
  let previewEnabled = isDev && config.dev.portraitPreviewDefault && !params.has('fullscreen');

  let badge = null;
  if (isDev) {
    badge = document.createElement('div');
    badge.className = 'dev-preview-badge';
    document.body.appendChild(badge);
  }

  function updateBadge(scale) {
    if (!badge) {
      return;
    }
    if (previewEnabled) {
      const percent = Math.round(scale * 100);
      badge.textContent = `${targetWidth}×${targetHeight} preview (${percent}%) · P: toggle · F: FPS`;
    } else {
      badge.textContent = `Full window (${window.innerWidth}×${window.innerHeight}) · P: ${targetWidth}×${targetHeight} · F: FPS`;
    }
  }

  function applyLayout() {
    if (previewEnabled) {
      document.body.classList.add('dev-preview-active');

      const margin = 32;
      const availableW = Math.max(window.innerWidth - margin, 100);
      const availableH = Math.max(window.innerHeight - margin, 100);
      const scale = Math.min(1, availableW / targetWidth, availableH / targetHeight);

      stageElement.style.width = `${targetWidth}px`;
      stageElement.style.height = `${targetHeight}px`;
      stageElement.style.transform = `scale(${scale})`;

      updateBadge(scale);
      onResize(targetWidth, targetHeight);
      return { width: targetWidth, height: targetHeight };
    }

    document.body.classList.remove('dev-preview-active');
    stageElement.style.width = '100%';
    stageElement.style.height = '100%';
    stageElement.style.transform = '';

    const width = window.innerWidth;
    const height = window.innerHeight;
    updateBadge(1);
    onResize(width, height);
    return { width, height };
  }

  function onWindowResize() {
    applyLayout();
  }

  function onKeyDown(event) {
    if (!isDev || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    if (event.key.toLowerCase() === 'p') {
      previewEnabled = !previewEnabled;
      applyLayout();
    }
  }

  window.addEventListener('resize', onWindowResize);
  if (isDev) {
    window.addEventListener('keydown', onKeyDown);
  }

  const initialSize = applyLayout();

  function dispose() {
    window.removeEventListener('resize', onWindowResize);
    if (isDev) {
      window.removeEventListener('keydown', onKeyDown);
    }
    if (badge) {
      badge.remove();
    }
    document.body.classList.remove('dev-preview-active');
  }

  return {
    initialSize,
    dispose,
  };
}

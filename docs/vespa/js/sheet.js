// Three-detent draggable glass bottom sheet controller for mobile portrait viewports.

const DESKTOP_MQ = '(min-width: 901px)';

export function createBottomSheet(sheetEl, handleEl, options = {}) {
  const onHeightChange = options.onHeightChange || (() => {});
  let detent = options.initialDetent || 'half';
  let currentHeight = 0;
  let dragging = false;
  let startY = 0;
  let startH = 0;
  let lastY = 0;
  let lastT = 0;
  let velocity = 0;
  let moved = false;

  const isDesktop = () => window.matchMedia(DESKTOP_MQ).matches;

  function getDetentHeights() {
    const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const safeBottom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-b')) || 0;
    const collapsed = Math.round(98 + safeBottom);
    const half = Math.round(Math.min(Math.max(vh * 0.45, 320), vh * 0.56));
    const expanded = Math.round(Math.min(vh * 0.82, vh - 76));
    return { collapsed, half, expanded };
  }

  function applyHeight(px, animate = true) {
    if (isDesktop()) {
      sheetEl.style.height = '';
      sheetEl.classList.remove('dragging');
      onHeightChange(0);
      return;
    }
    currentHeight = Math.round(px);
    sheetEl.classList.toggle('dragging', !animate);
    sheetEl.style.height = `${currentHeight}px`;
    onHeightChange(currentHeight);
  }

  function setDetent(next, animate = true) {
    detent = next;
    sheetEl.dataset.detent = next;
    document.body.classList.toggle('sheet-expanded', next === 'expanded' && !isDesktop());
    if (isDesktop()) {
      applyHeight(0, false);
      return;
    }
    const h = getDetentHeights();
    applyHeight(h[next] ?? h.half, animate);
  }

  function getDetent() {
    return detent;
  }

  function onPointerDown(e) {
    if (isDesktop()) return;
    if (e.button && e.button !== 0) return;
    dragging = true;
    moved = false;
    startY = e.clientY;
    lastY = e.clientY;
    lastT = performance.now();
    velocity = 0;
    startH = currentHeight || getDetentHeights()[detent];
    sheetEl.classList.add('dragging');
    try {
      handleEl.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
  }

  function onPointerMove(e) {
    if (!dragging || isDesktop()) return;
    const dy = e.clientY - startY;
    if (Math.abs(dy) > 5) moved = true;
    if (!moved) return;
    if (e.cancelable) e.preventDefault();

    const now = performance.now();
    const dt = Math.max(1, now - lastT);
    velocity = (e.clientY - lastY) / dt; // px/ms, negative = dragging up
    lastY = e.clientY;
    lastT = now;

    const h = getDetentHeights();
    const nextH = Math.max(h.collapsed - 16, Math.min(h.expanded + 18, startH - dy));
    applyHeight(nextH, false);
  }

  function onPointerUp() {
    if (!dragging) return;
    dragging = false;
    sheetEl.classList.remove('dragging');
    if (isDesktop()) return;

    if (!moved) {
      // Tap cycles half -> expanded -> collapsed -> half
      const cycle = { collapsed: 'half', half: 'expanded', expanded: 'collapsed' };
      setDetent(cycle[detent] || 'half', true);
      return;
    }

    const h = getDetentHeights();
    if (velocity < -0.55) {
      setDetent(detent === 'collapsed' ? 'half' : 'expanded', true);
      return;
    }
    if (velocity > 0.55) {
      setDetent(detent === 'expanded' ? 'half' : 'collapsed', true);
      return;
    }

    const entries = Object.entries(h);
    entries.sort((a, b) => Math.abs(a[1] - currentHeight) - Math.abs(b[1] - currentHeight));
    setDetent(entries[0][0], true);
  }

  handleEl.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  const onResize = () => setDetent(detent, false);
  window.addEventListener('resize', onResize);

  // Initial layout
  setDetent(detent, false);

  return {
    setDetent,
    getDetent,
    refresh: () => setDetent(detent, false),
    dispose() {
      handleEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);
    }
  };
}

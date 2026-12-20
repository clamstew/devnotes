/** Apple HIG minimum comfortable touch target edge length (px). */
export const MIN_TOUCH_TARGET_PX = 44;

/**
 * iOS Safari auto-zooms focused text fields when computed font-size is
 * below this threshold. Keep accessibility pinch-zoom enabled; never
 * disable zoom via the viewport meta tag.
 */
export const MIN_IOS_INPUT_FONT_PX = 16;

/**
 * Emotion / CSS media query for touch-primary OR phone-width viewports.
 * `pointer: coarse` covers real phones; `max-width: 720px` covers narrow
 * layouts and headless audits where Chromium still reports a fine pointer.
 * Desktop at typical widths stays compact.
 */
export const COARSE_POINTER =
  "@media (pointer: coarse), (max-width: 720px)";

/**
 * Shared Emotion fragment: enlarge hit areas on coarse/phone viewports while
 * leaving wide desktop density alone.
 */
export function coarseMinTapTarget(minSize = MIN_TOUCH_TARGET_PX) {
  return {
    [COARSE_POINTER]: {
      minWidth: minSize,
      minHeight: minSize
    }
  };
}

/**
 * Read visual-viewport metrics with a layout-viewport fallback for
 * environments that lack `window.visualViewport` (older browsers / jsdom).
 */
export function getVisualViewportMetrics(win = globalThis) {
  const vv = win?.visualViewport;
  if (!vv) {
    return {
      offsetTop: 0,
      offsetLeft: 0,
      height: win?.innerHeight ?? 0,
      width: win?.innerWidth ?? 0,
      pageTop: win?.scrollY ?? 0,
      pageLeft: win?.scrollX ?? 0
    };
  }

  return {
    offsetTop: vv.offsetTop,
    offsetLeft: vv.offsetLeft,
    height: vv.height,
    width: vv.width,
    pageTop: vv.pageTop ?? (win.scrollY ?? 0) + vv.offsetTop,
    pageLeft: vv.pageLeft ?? (win.scrollX ?? 0) + vv.offsetLeft
  };
}

/**
 * Scroll so `element` sits inside the visible visual viewport (above the
 * on-screen keyboard), accounting for a sticky header.
 */
export function scrollElementIntoVisualViewport(
  element,
  {
    win = typeof window !== "undefined" ? window : undefined,
    headerOffset = 72,
    bottomPadding = 20,
    behavior = "smooth"
  } = {}
) {
  if (!element || !win?.scrollTo) {
    return { scrolled: false, delta: 0 };
  }

  const metrics = getVisualViewportMetrics(win);
  const rect = element.getBoundingClientRect();
  const visibleTop = metrics.offsetTop + headerOffset;
  const visibleBottom = metrics.offsetTop + metrics.height - bottomPadding;

  let delta = 0;
  if (rect.top < visibleTop) {
    delta = rect.top - visibleTop;
  } else if (rect.bottom > visibleBottom) {
    delta = rect.bottom - visibleBottom;
  }

  if (Math.abs(delta) < 1) {
    return { scrolled: false, delta: 0 };
  }

  const nextTop = Math.max(0, (win.scrollY ?? 0) + delta);
  win.scrollTo({ top: nextTop, left: 0, behavior });
  return { scrolled: true, delta };
}

/**
 * After blur / keyboard dismiss, zero horizontal drift and clamp vertical
 * scroll so the page is not left awkwardly past the document end.
 */
export function restoreViewportAfterKeyboard(
  win = typeof window !== "undefined" ? window : undefined
) {
  if (!win?.scrollTo) {
    return { restored: false, scrollX: 0, scrollY: 0 };
  }

  const metrics = getVisualViewportMetrics(win);
  const doc = win.document?.documentElement;
  const scrollHeight = doc?.scrollHeight ?? metrics.height;
  const maxScrollY = Math.max(0, scrollHeight - metrics.height);
  const nextY = Math.min(Math.max(0, win.scrollY ?? 0), maxScrollY);
  const nextX = 0;
  const needsRestore =
    nextX !== (win.scrollX ?? 0) || nextY !== (win.scrollY ?? 0);

  if (needsRestore) {
    win.scrollTo({ top: nextY, left: nextX, behavior: "auto" });
  }

  return {
    restored: needsRestore,
    scrollX: nextX,
    scrollY: nextY
  };
}

/**
 * Double-rAF helper so layout + soft-keyboard chrome can settle before
 * measuring and scrolling a focused field.
 */
export function scheduleFocusScroll(element, options = {}) {
  if (!element || typeof requestAnimationFrame !== "function") {
    return scrollElementIntoVisualViewport(element, options);
  }

  let cancelled = false;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (cancelled) return;
      scrollElementIntoVisualViewport(element, options);
    });
  });

  return () => {
    cancelled = true;
  };
}

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  COARSE_POINTER,
  MIN_IOS_INPUT_FONT_PX,
  MIN_TOUCH_TARGET_PX,
  coarseMinTapTarget,
  getVisualViewportMetrics,
  restoreViewportAfterKeyboard,
  scrollElementIntoVisualViewport
} from "./mobileUi";

describe("mobileUi constants", () => {
  it("exposes Apple HIG tap target and iOS input font thresholds", () => {
    expect(MIN_TOUCH_TARGET_PX).toBe(44);
    expect(MIN_IOS_INPUT_FONT_PX).toBe(16);
    expect(COARSE_POINTER).toBe(
      "@media (pointer: coarse), (max-width: 720px)"
    );
  });

  it("builds coarse-pointer min tap target Emotion styles", () => {
    expect(coarseMinTapTarget()).toEqual({
      [COARSE_POINTER]: {
        minWidth: 44,
        minHeight: 44
      }
    });
    expect(coarseMinTapTarget(48)).toEqual({
      [COARSE_POINTER]: {
        minWidth: 48,
        minHeight: 48
      }
    });
  });
});

describe("getVisualViewportMetrics", () => {
  it("falls back to layout viewport when visualViewport is missing", () => {
    const win = {
      innerHeight: 852,
      innerWidth: 393,
      scrollY: 120,
      scrollX: 0
    };

    expect(getVisualViewportMetrics(win)).toEqual({
      offsetTop: 0,
      offsetLeft: 0,
      height: 852,
      width: 393,
      pageTop: 120,
      pageLeft: 0
    });
  });

  it("reads visualViewport when present", () => {
    const win = {
      scrollY: 200,
      scrollX: 0,
      visualViewport: {
        offsetTop: 40,
        offsetLeft: 0,
        height: 480,
        width: 393,
        pageTop: 240,
        pageLeft: 0
      }
    };

    expect(getVisualViewportMetrics(win)).toEqual({
      offsetTop: 40,
      offsetLeft: 0,
      height: 480,
      width: 393,
      pageTop: 240,
      pageLeft: 0
    });
  });
});

describe("scrollElementIntoVisualViewport", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("scrolls down when the element sits below the visible area", () => {
    const scrollTo = vi.fn();
    const win = {
      scrollY: 0,
      scrollX: 0,
      scrollTo,
      visualViewport: {
        offsetTop: 0,
        offsetLeft: 0,
        height: 500,
        width: 393,
        pageTop: 0,
        pageLeft: 0
      }
    };
    const element = {
      getBoundingClientRect: () => ({
        top: 420,
        bottom: 560,
        left: 0,
        right: 393,
        width: 393,
        height: 140
      })
    };

    const result = scrollElementIntoVisualViewport(element, {
      win,
      headerOffset: 72,
      bottomPadding: 20,
      behavior: "auto"
    });

    expect(result.scrolled).toBe(true);
    expect(result.delta).toBeGreaterThan(0);
    expect(scrollTo).toHaveBeenCalledWith({
      top: result.delta,
      left: 0,
      behavior: "auto"
    });
  });

  it("scrolls up when the element is under the sticky header", () => {
    const scrollTo = vi.fn();
    const win = {
      scrollY: 300,
      scrollX: 0,
      scrollTo,
      visualViewport: {
        offsetTop: 0,
        offsetLeft: 0,
        height: 500,
        width: 393,
        pageTop: 300,
        pageLeft: 0
      }
    };
    const element = {
      getBoundingClientRect: () => ({
        top: 20,
        bottom: 80,
        left: 0,
        right: 393,
        width: 393,
        height: 60
      })
    };

    const result = scrollElementIntoVisualViewport(element, {
      win,
      headerOffset: 72,
      bottomPadding: 20,
      behavior: "auto"
    });

    expect(result.scrolled).toBe(true);
    expect(result.delta).toBeLessThan(0);
    expect(scrollTo).toHaveBeenCalled();
  });

  it("no-ops when the element is already fully visible", () => {
    const scrollTo = vi.fn();
    const win = {
      scrollY: 100,
      scrollX: 0,
      scrollTo,
      visualViewport: {
        offsetTop: 0,
        offsetLeft: 0,
        height: 700,
        width: 393,
        pageTop: 100,
        pageLeft: 0
      }
    };
    const element = {
      getBoundingClientRect: () => ({
        top: 120,
        bottom: 200,
        left: 0,
        right: 393,
        width: 393,
        height: 80
      })
    };

    const result = scrollElementIntoVisualViewport(element, {
      win,
      headerOffset: 72,
      bottomPadding: 20
    });

    expect(result).toEqual({ scrolled: false, delta: 0 });
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("restoreViewportAfterKeyboard", () => {
  it("zeros horizontal drift and clamps vertical scroll", () => {
    const scrollTo = vi.fn();
    const win = {
      scrollX: 24,
      scrollY: 9000,
      scrollTo,
      visualViewport: {
        offsetTop: 0,
        offsetLeft: 0,
        height: 500,
        width: 393,
        pageTop: 9000,
        pageLeft: 24
      },
      document: {
        documentElement: {
          scrollHeight: 1200
        }
      }
    };

    const result = restoreViewportAfterKeyboard(win);

    expect(result.restored).toBe(true);
    expect(result.scrollX).toBe(0);
    expect(result.scrollY).toBe(700);
    expect(scrollTo).toHaveBeenCalledWith({
      top: 700,
      left: 0,
      behavior: "auto"
    });
  });

  it("reports no restore when already aligned", () => {
    const scrollTo = vi.fn();
    const win = {
      scrollX: 0,
      scrollY: 100,
      scrollTo,
      visualViewport: {
        offsetTop: 0,
        offsetLeft: 0,
        height: 800,
        width: 393,
        pageTop: 100,
        pageLeft: 0
      },
      document: {
        documentElement: {
          scrollHeight: 2000
        }
      }
    };

    expect(restoreViewportAfterKeyboard(win)).toEqual({
      restored: false,
      scrollX: 0,
      scrollY: 100
    });
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

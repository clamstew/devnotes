import { describe, expect, it } from "vitest";
import {
  DEFAULT_EDITOR_MODE,
  EDITOR_MODES,
  isEditorMode,
  loadEditorMode,
  saveEditorMode
} from "./editorMode";
import { createLocalStorageAdapter } from "./storage";

function memoryStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    }
  };
}

describe("editorMode persistence", () => {
  it("defaults to Inline Blocks for the ergonomic preview", () => {
    expect(DEFAULT_EDITOR_MODE).toBe(EDITOR_MODES.inline);
    const adapter = createLocalStorageAdapter(memoryStorage());
    expect(loadEditorMode(adapter)).toBe(EDITOR_MODES.inline);
  });

  it("persists and restores a valid mode selection", () => {
    const adapter = createLocalStorageAdapter(memoryStorage());
    expect(saveEditorMode(EDITOR_MODES.live, adapter)).toBe(true);
    expect(loadEditorMode(adapter)).toBe(EDITOR_MODES.live);
    expect(saveEditorMode(EDITOR_MODES.classic, adapter)).toBe(true);
    expect(loadEditorMode(adapter)).toBe(EDITOR_MODES.classic);
  });

  it("rejects invalid modes", () => {
    expect(isEditorMode("wysiwyg")).toBe(false);
    const adapter = createLocalStorageAdapter(memoryStorage());
    expect(saveEditorMode("nope", adapter)).toBe(false);
    expect(loadEditorMode(adapter)).toBe(DEFAULT_EDITOR_MODE);
  });
});

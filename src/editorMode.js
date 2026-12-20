import { createLocalStorageAdapter, STORAGE_KEYS } from "./storage";

export const EDITOR_MODES = {
  live: "live",
  inline: "inline",
  classic: "classic"
};

/** Round 2 order: Live first (Clay's preferred), then Inline, then Classic. */
export const EDITOR_MODE_OPTIONS = [
  {
    id: EDITOR_MODES.live,
    label: "Live Markdown",
    shortLabel: "Live",
    description: "Obsidian / Bear-style live rendered Markdown"
  },
  {
    id: EDITOR_MODES.inline,
    label: "Inline Blocks",
    shortLabel: "Inline",
    description: "Apple Notes / Notion-style per-block editing"
  },
  {
    id: EDITOR_MODES.classic,
    label: "Classic",
    shortLabel: "Classic",
    description: "Raw textarea ↔ rendered Markdown"
  }
];

/** Round 2 default: Live Markdown — smoothest overall on iPhone. */
export const DEFAULT_EDITOR_MODE = EDITOR_MODES.live;

export function isEditorMode(value) {
  return (
    value === EDITOR_MODES.inline ||
    value === EDITOR_MODES.live ||
    value === EDITOR_MODES.classic
  );
}

const defaultAdapter = createLocalStorageAdapter();

export function loadEditorMode(adapter = defaultAdapter) {
  const value = adapter.getItem(STORAGE_KEYS.editorMode);
  if (isEditorMode(value)) return value;
  return DEFAULT_EDITOR_MODE;
}

export function saveEditorMode(mode, adapter = defaultAdapter) {
  if (!isEditorMode(mode)) return false;
  return adapter.setItem(STORAGE_KEYS.editorMode, mode);
}

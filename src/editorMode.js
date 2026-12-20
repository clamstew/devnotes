import { createLocalStorageAdapter, STORAGE_KEYS } from "./storage";

export const EDITOR_MODES = {
  inline: "inline",
  live: "live",
  classic: "classic"
};

export const EDITOR_MODE_OPTIONS = [
  {
    id: EDITOR_MODES.inline,
    label: "Inline Blocks",
    shortLabel: "Inline",
    description: "Apple Notes / Notion-style per-block editing"
  },
  {
    id: EDITOR_MODES.live,
    label: "Live Markdown",
    shortLabel: "Live",
    description: "Obsidian / Bear-style live rendered Markdown"
  },
  {
    id: EDITOR_MODES.classic,
    label: "Classic",
    shortLabel: "Classic",
    description: "Current raw textarea ↔ rendered Markdown"
  }
];

/** Preview default: Inline Blocks so Clay lands on the new ergonomics first. */
export const DEFAULT_EDITOR_MODE = EDITOR_MODES.inline;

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

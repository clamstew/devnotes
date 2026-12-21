import { describe, expect, it } from "vitest";
import { TOOLBAR_ACTIONS } from "./markdownToolbar";
import { applyLiveToolbarAction } from "./liveMarkdownCommands";

function mockEditor(overrides = {}) {
  const chainApi = {
    focus: () => chainApi,
    toggleBold: () => chainApi,
    toggleItalic: () => chainApi,
    toggleCode: () => chainApi,
    toggleHeading: () => chainApi,
    toggleBulletList: () => chainApi,
    toggleTaskList: () => chainApi,
    setLink: () => chainApi,
    unsetLink: () => chainApi,
    insertContent: () => chainApi,
    setTextSelection: () => chainApi,
    run: () => true
  };
  return {
    chain: () => chainApi,
    getAttributes: () => ({}),
    state: { selection: { from: 0, to: 0, empty: true } },
    ...overrides
  };
}

describe("applyLiveToolbarAction", () => {
  it("routes formatting actions through the TipTap chain", () => {
    const editor = mockEditor();
    expect(applyLiveToolbarAction(editor, TOOLBAR_ACTIONS.bold)).toBe(true);
    expect(applyLiveToolbarAction(editor, TOOLBAR_ACTIONS.italic)).toBe(true);
    expect(applyLiveToolbarAction(editor, TOOLBAR_ACTIONS.code)).toBe(true);
    expect(applyLiveToolbarAction(editor, TOOLBAR_ACTIONS.heading)).toBe(true);
    expect(applyLiveToolbarAction(editor, TOOLBAR_ACTIONS.bullet)).toBe(true);
    expect(applyLiveToolbarAction(editor, TOOLBAR_ACTIONS.checklist)).toBe(true);
    expect(applyLiveToolbarAction(editor, TOOLBAR_ACTIONS.link)).toBe(true);
  });

  it("no-ops without an editor", () => {
    expect(applyLiveToolbarAction(null, TOOLBAR_ACTIONS.bold)).toBe(false);
  });
});

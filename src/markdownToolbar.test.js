import { describe, expect, it } from "vitest";
import {
  TOOLBAR_ACTIONS,
  applyMarkdownAction
} from "./markdownToolbar";

function snap(value, selectionStart, selectionEnd = selectionStart) {
  return { value, selectionStart, selectionEnd };
}

describe("applyMarkdownAction — bold", () => {
  it("wraps a selection with ** and keeps the selection on the text", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.bold, snap("hello world", 6, 11))
    ).toEqual({
      value: "hello **world**",
      selectionStart: 8,
      selectionEnd: 13
    });
  });

  it("inserts **** and places the caret between markers when empty", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.bold, snap("ab", 1))
    ).toEqual({
      value: "a****b",
      selectionStart: 3,
      selectionEnd: 3
    });
  });
});

describe("applyMarkdownAction — italic", () => {
  it("wraps a selection with *", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.italic, snap("say hi", 4, 6))
    ).toEqual({
      value: "say *hi*",
      selectionStart: 5,
      selectionEnd: 7
    });
  });

  it("inserts ** and places the caret between markers when empty", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.italic, snap("", 0))
    ).toEqual({
      value: "**",
      selectionStart: 1,
      selectionEnd: 1
    });
  });
});

describe("applyMarkdownAction — inline code", () => {
  it("wraps a selection with backticks", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.code, snap("use foo here", 4, 7))
    ).toEqual({
      value: "use `foo` here",
      selectionStart: 5,
      selectionEnd: 8
    });
  });

  it("inserts `` and places the caret between backticks when empty", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.code, snap("x", 0))
    ).toEqual({
      value: "``x",
      selectionStart: 1,
      selectionEnd: 1
    });
  });
});

describe("applyMarkdownAction — link", () => {
  it("wraps a selection as [text](url) and selects url", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.link, snap("see docs now", 4, 8))
    ).toEqual({
      value: "see [docs](url) now",
      selectionStart: 11,
      selectionEnd: 14
    });
  });

  it("inserts [text](url) and selects text when nothing is selected", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.link, snap("go ", 3))
    ).toEqual({
      value: "go [text](url)",
      selectionStart: 4,
      selectionEnd: 8
    });
  });
});

describe("applyMarkdownAction — heading", () => {
  it("prefixes the current line with ## and places the caret after it", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.heading, snap("Title line", 5))
    ).toEqual({
      value: "## Title line",
      selectionStart: 3,
      selectionEnd: 3
    });
  });

  it("normalizes an existing heading level to ## without mangling text", () => {
    expect(
      applyMarkdownAction(
        TOOLBAR_ACTIONS.heading,
        snap("# Already\nnext", 2)
      )
    ).toEqual({
      value: "## Already\nnext",
      selectionStart: 3,
      selectionEnd: 3
    });
  });

  it("prefixes each selected line and selects the rewritten block", () => {
    expect(
      applyMarkdownAction(
        TOOLBAR_ACTIONS.heading,
        snap("one\ntwo\nthree", 0, 7)
      )
    ).toEqual({
      value: "## one\n## two\nthree",
      selectionStart: 0,
      selectionEnd: 13
    });
  });

  it("does not alter lines outside the selection", () => {
    const source = "keep\ntarget\nkeep";
    // caret inside "target"
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.heading, snap(source, 7))
    ).toEqual({
      value: "keep\n## target\nkeep",
      selectionStart: 8,
      selectionEnd: 8
    });
  });
});

describe("applyMarkdownAction — bullet list", () => {
  it("prefixes the current line with - and places the caret after it", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.bullet, snap("item", 0))
    ).toEqual({
      value: "- item",
      selectionStart: 2,
      selectionEnd: 2
    });
  });

  it("leaves an existing bullet prefix alone", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.bullet, snap("- item", 3))
    ).toEqual({
      value: "- item",
      selectionStart: 2,
      selectionEnd: 2
    });
  });

  it("converts a checklist line to a plain bullet without losing text", () => {
    expect(
      applyMarkdownAction(
        TOOLBAR_ACTIONS.bullet,
        snap("- [ ] task text", 8)
      )
    ).toEqual({
      value: "- task text",
      selectionStart: 2,
      selectionEnd: 2
    });
  });

  it("prefixes multiple selected lines", () => {
    expect(
      applyMarkdownAction(
        TOOLBAR_ACTIONS.bullet,
        snap("a\nb\nc", 0, 3)
      )
    ).toEqual({
      value: "- a\n- b\nc",
      selectionStart: 0,
      selectionEnd: 7
    });
  });
});

describe("applyMarkdownAction — checklist", () => {
  it("prefixes the current line with - [ ] and places the caret after it", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.checklist, snap("todo", 0))
    ).toEqual({
      value: "- [ ] todo",
      selectionStart: 6,
      selectionEnd: 6
    });
  });

  it("leaves an existing checklist prefix alone", () => {
    expect(
      applyMarkdownAction(
        TOOLBAR_ACTIONS.checklist,
        snap("- [ ] already", 4)
      )
    ).toEqual({
      value: "- [ ] already",
      selectionStart: 6,
      selectionEnd: 6
    });
  });

  it("upgrades a plain bullet to a checklist", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.checklist, snap("- item", 2))
    ).toEqual({
      value: "- [ ] item",
      selectionStart: 6,
      selectionEnd: 6
    });
  });

  it("prefixes multiple selected lines without touching neighbors", () => {
    const source = "intro\none\ntwo\noutro";
    expect(
      applyMarkdownAction(
        TOOLBAR_ACTIONS.checklist,
        snap(source, 6, 13)
      )
    ).toEqual({
      value: "intro\n- [ ] one\n- [ ] two\noutro",
      selectionStart: 6,
      selectionEnd: 25
    });
  });
});

describe("applyMarkdownAction — edge cases", () => {
  it("clamps out-of-range selection indexes", () => {
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.bold, {
        value: "hi",
        selectionStart: -3,
        selectionEnd: 99
      })
    ).toEqual({
      value: "**hi**",
      selectionStart: 2,
      selectionEnd: 4
    });
  });

  it("returns the snapshot unchanged for unknown actions", () => {
    expect(applyMarkdownAction("nope", snap("x", 0))).toEqual(snap("x", 0));
  });

  it("handles empty documents for every prefix action", () => {
    expect(applyMarkdownAction(TOOLBAR_ACTIONS.heading, snap("", 0))).toEqual({
      value: "## ",
      selectionStart: 3,
      selectionEnd: 3
    });
    expect(applyMarkdownAction(TOOLBAR_ACTIONS.bullet, snap("", 0))).toEqual({
      value: "- ",
      selectionStart: 2,
      selectionEnd: 2
    });
    expect(
      applyMarkdownAction(TOOLBAR_ACTIONS.checklist, snap("", 0))
    ).toEqual({
      value: "- [ ] ",
      selectionStart: 6,
      selectionEnd: 6
    });
  });
});

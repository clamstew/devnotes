import { describe, expect, it } from "vitest";
import {
  appendChecklistItem,
  getTaskLines,
  insertChecklistItem,
  moveChecklistItem,
  removeChecklistItem,
  reorderChecklistItems,
  toggleTaskCheckbox
} from "./markdownUtils";

describe("appendChecklistItem", () => {
  it("creates a task prefix for empty or whitespace-only bodies", () => {
    expect(appendChecklistItem("")).toBe("- [ ] ");
    expect(appendChecklistItem(undefined)).toBe("- [ ] ");
    expect(appendChecklistItem("   \n  ")).toBe("- [ ] ");
  });

  it("appends on a new line after single-line markdown", () => {
    expect(appendChecklistItem("Notes")).toBe("Notes\n- [ ] ");
    expect(appendChecklistItem("Notes\n")).toBe("Notes\n- [ ] ");
  });

  it("appends after multi-line bodies without creating double blank lines", () => {
    expect(appendChecklistItem("## Title\n\nParagraph")).toBe(
      "## Title\n\nParagraph\n- [ ] "
    );
    expect(appendChecklistItem("- [x] done\n\n")).toBe("- [x] done\n- [ ] ");
  });
});

describe("toggleTaskCheckbox", () => {
  it("toggles the targeted GFM task item", () => {
    const source = "- [ ] one\n- [x] two\n- [ ] three";
    expect(toggleTaskCheckbox(source, 1)).toBe(
      "- [ ] one\n- [ ] two\n- [ ] three"
    );
    expect(toggleTaskCheckbox(source, 0)).toBe(
      "- [x] one\n- [x] two\n- [ ] three"
    );
  });

  it("toggles uppercase [X] to unchecked and preserves surrounding markdown", () => {
    const source = [
      "# Heading",
      "",
      "Intro paragraph",
      "",
      "- [ ] open",
      "- [X] upper",
      "* regular bullet",
      "- [x] lower",
      "",
      "1. [ ] numbered"
    ].join("\n");

    expect(toggleTaskCheckbox(source, 1)).toBe(
      [
        "# Heading",
        "",
        "Intro paragraph",
        "",
        "- [ ] open",
        "- [ ] upper",
        "* regular bullet",
        "- [x] lower",
        "",
        "1. [ ] numbered"
      ].join("\n")
    );

    expect(toggleTaskCheckbox(source, 3)).toBe(
      [
        "# Heading",
        "",
        "Intro paragraph",
        "",
        "- [ ] open",
        "- [X] upper",
        "* regular bullet",
        "- [x] lower",
        "",
        "1. [x] numbered"
      ].join("\n")
    );
  });

  it("returns the original markdown when the task index is missing", () => {
    const source = "- [ ] only";
    expect(toggleTaskCheckbox(source, 5)).toBe(source);
    expect(toggleTaskCheckbox(source, -1)).toBe(source);
  });
});

describe("getTaskLines", () => {
  it("lists task lines in document order with checked state", () => {
    const source = "Hi\n- [ ] a\n- [x] b\n- [X] c\npara";
    expect(getTaskLines(source)).toEqual([
      { lineIndex: 1, checked: false, text: "a", raw: "- [ ] a" },
      { lineIndex: 2, checked: true, text: "b", raw: "- [x] b" },
      { lineIndex: 3, checked: true, text: "c", raw: "- [X] c" }
    ]);
  });
});

describe("reorderChecklistItems", () => {
  it("reorders tasks within a contiguous list", () => {
    const source = "- [ ] a\n- [ ] b\n- [x] c";
    expect(reorderChecklistItems(source, 0, 2)).toBe(
      "- [ ] b\n- [x] c\n- [ ] a"
    );
    expect(reorderChecklistItems(source, 2, 0)).toBe(
      "- [x] c\n- [ ] a\n- [ ] b"
    );
    expect(reorderChecklistItems(source, 0, 1)).toBe(
      "- [ ] b\n- [ ] a\n- [x] c"
    );
  });

  it("moves task lines past surrounding non-checklist markdown", () => {
    const source = [
      "## Intro",
      "- [ ] first",
      "- [ ] second",
      "",
      "A paragraph",
      "",
      "- [x] third"
    ].join("\n");

    expect(reorderChecklistItems(source, 2, 0)).toBe(
      [
        "## Intro",
        "- [x] third",
        "- [ ] first",
        "- [ ] second",
        "",
        "A paragraph",
        ""
      ].join("\n")
    );

    expect(reorderChecklistItems(source, 0, 2)).toBe(
      [
        "## Intro",
        "- [ ] second",
        "",
        "A paragraph",
        "",
        "- [x] third",
        "- [ ] first"
      ].join("\n")
    );
  });

  it("treats toIndex === length as move-to-end", () => {
    const source = "- [ ] a\n- [ ] b\n- [ ] c";
    expect(reorderChecklistItems(source, 0, 3)).toBe(
      "- [ ] b\n- [ ] c\n- [ ] a"
    );
    expect(reorderChecklistItems(source, 2, 3)).toBe(source);
  });

  it("is a no-op for identical or out-of-range indices", () => {
    const source = "- [ ] a\n- [ ] b";
    expect(reorderChecklistItems(source, 1, 1)).toBe(source);
    expect(reorderChecklistItems(source, -1, 0)).toBe(source);
    expect(reorderChecklistItems(source, 0, 9)).toBe(source);
  });
});

describe("moveChecklistItem between sections", () => {
  it("moves a task line from one markdown body into another", () => {
    const source = "- [ ] keep\n- [x] move me\n- [ ] also";
    const dest = "## Done\n- [x] already";

    expect(moveChecklistItem(source, dest, 1, 0)).toEqual({
      source: "- [ ] keep\n- [ ] also",
      dest: "## Done\n- [x] move me\n- [x] already"
    });

    expect(moveChecklistItem(source, dest, 1, 1)).toEqual({
      source: "- [ ] keep\n- [ ] also",
      dest: "## Done\n- [x] already\n- [x] move me"
    });
  });

  it("appends into an empty destination without leaving blank padding", () => {
    const source = "- [ ] only";
    expect(moveChecklistItem(source, "", 0, 0)).toEqual({
      source: "",
      dest: "- [ ] only"
    });
    expect(moveChecklistItem(source, "Notes only", 0, 0)).toEqual({
      source: "",
      dest: "Notes only\n- [ ] only"
    });
  });

  it("remove and insert helpers round-trip a task line", () => {
    const original = "Intro\n- [ ] a\n- [x] b\nOutro";
    const { markdown, removed } = removeChecklistItem(original, 1);
    expect(removed).toBe("- [x] b");
    expect(markdown).toBe("Intro\n- [ ] a\nOutro");
    expect(insertChecklistItem(markdown, removed, 0)).toBe(
      "Intro\n- [x] b\n- [ ] a\nOutro"
    );
  });
});

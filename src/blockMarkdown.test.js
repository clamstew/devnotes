import { describe, expect, it } from "vitest";
import {
  BLOCK_TYPES,
  applyMarkdownPrefix,
  createChecklistBlock,
  normalizeMarkdownViaBlocks,
  parseMarkdownToBlocks,
  serializeBlocksToMarkdown,
  toggleChecklistBlock
} from "./blockMarkdown";

describe("parseMarkdownToBlocks / serializeBlocksToMarkdown", () => {
  it("round-trips headings, paragraphs, checklists, and bullets", () => {
    const source = [
      "# Heading one",
      "## Heading two",
      "### Heading three",
      "",
      "A paragraph with **markdown** left as text",
      "",
      "- [ ] open task",
      "- [x] done task",
      "- [X] upper task",
      "",
      "- bullet one",
      "* bullet two"
    ].join("\n");

    const blocks = parseMarkdownToBlocks(source);
    expect(blocks.map((b) => b.type)).toEqual([
      BLOCK_TYPES.heading1,
      BLOCK_TYPES.heading2,
      BLOCK_TYPES.heading3,
      BLOCK_TYPES.blank,
      BLOCK_TYPES.paragraph,
      BLOCK_TYPES.blank,
      BLOCK_TYPES.checklist,
      BLOCK_TYPES.checklist,
      BLOCK_TYPES.checklist,
      BLOCK_TYPES.blank,
      BLOCK_TYPES.bullet,
      BLOCK_TYPES.bullet
    ]);
    expect(blocks[6].checked).toBe(false);
    expect(blocks[7].checked).toBe(true);
    expect(blocks[8].checked).toBe(true);
    expect(blocks[8].text).toBe("upper task");

    const serialized = serializeBlocksToMarkdown(blocks);
    expect(serialized).toBe(
      [
        "# Heading one",
        "## Heading two",
        "### Heading three",
        "",
        "A paragraph with **markdown** left as text",
        "",
        "- [ ] open task",
        "- [x] done task",
        "- [x] upper task",
        "",
        "- bullet one",
        "- bullet two"
      ].join("\n")
    );
  });

  it("round-trips empty documents and draft checklist lines", () => {
    expect(serializeBlocksToMarkdown(parseMarkdownToBlocks(""))).toBe("");
    expect(serializeBlocksToMarkdown(parseMarkdownToBlocks("- [ ] "))).toBe(
      "- [ ] "
    );
    expect(normalizeMarkdownViaBlocks("Notes\n- [ ] buy milk")).toBe(
      "Notes\n- [ ] buy milk"
    );
  });

  it("preserves blank-line spacing between blocks", () => {
    const source = "## Title\n\n- [ ] first\n- [ ] second\n\nOutro";
    expect(normalizeMarkdownViaBlocks(source)).toBe(source);
  });
});

describe("applyMarkdownPrefix", () => {
  it("converts heading prefixes", () => {
    expect(applyMarkdownPrefix("# Hello")).toEqual({
      type: BLOCK_TYPES.heading1,
      text: "Hello"
    });
    expect(applyMarkdownPrefix("## Hello")).toEqual({
      type: BLOCK_TYPES.heading2,
      text: "Hello"
    });
    expect(applyMarkdownPrefix("### Hello")).toEqual({
      type: BLOCK_TYPES.heading3,
      text: "Hello"
    });
  });

  it("converts checklist prefixes including mobile shorthand", () => {
    expect(applyMarkdownPrefix("- [ ] ")).toEqual({
      type: BLOCK_TYPES.checklist,
      checked: false,
      text: ""
    });
    expect(applyMarkdownPrefix("- [x] done")).toEqual({
      type: BLOCK_TYPES.checklist,
      checked: true,
      text: "done"
    });
    expect(applyMarkdownPrefix("[] task")).toEqual({
      type: BLOCK_TYPES.checklist,
      checked: false,
      text: "task"
    });
    expect(applyMarkdownPrefix("[ ] task")).toEqual({
      type: BLOCK_TYPES.checklist,
      checked: false,
      text: "task"
    });
  });

  it("converts bullet prefixes and ignores non-prefixes", () => {
    expect(applyMarkdownPrefix("- item")).toEqual({
      type: BLOCK_TYPES.bullet,
      text: "item"
    });
    expect(applyMarkdownPrefix("* item")).toEqual({
      type: BLOCK_TYPES.bullet,
      text: "item"
    });
    // Bare `- ` waits so `- [ ] ` can become a checklist.
    expect(applyMarkdownPrefix("- ")).toBeNull();
    expect(applyMarkdownPrefix("plain text")).toBeNull();
    expect(applyMarkdownPrefix("#nospace")).toBeNull();
  });
});

describe("checklist block helpers", () => {
  it("creates and toggles checklist blocks by index", () => {
    const blocks = [
      createChecklistBlock({ text: "a" }),
      { id: "p", type: BLOCK_TYPES.paragraph, text: "note" },
      createChecklistBlock({ text: "b", checked: true })
    ];
    const next = toggleChecklistBlock(blocks, 1);
    expect(next[2].checked).toBe(false);
    expect(next[0].checked).toBe(false);
    expect(toggleChecklistBlock(blocks, 0)[0].checked).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { renderInlineMarkdownHtml } from "./inlineMarkdownPreview";
import {
  BLOCK_TYPES,
  normalizeMarkdownViaBlocks,
  parseMarkdownToBlocks
} from "./blockMarkdown";

describe("renderInlineMarkdownHtml", () => {
  it("renders bold, italic, code, strike, and links", () => {
    const html = renderInlineMarkdownHtml(
      "Hi **bold** and *italic* plus `code` and ~~old~~ and [docs](https://example.com)"
    );
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>italic</em>");
    expect(html).toContain("<code>code</code>");
    expect(html).toContain("<del>old</del>");
    expect(html).toContain('<a href="https://example.com">docs</a>');
  });
});

describe("Inline Blocks extended Markdown types", () => {
  it("parses quotes, numbered lists, and fenced code", () => {
    const source = [
      "> quoted line",
      "1. first",
      "```js",
      "const x = 1",
      "```",
      "- [ ] task with **bold**"
    ].join("\n");

    const blocks = parseMarkdownToBlocks(source);
    expect(blocks.map((b) => b.type)).toEqual([
      BLOCK_TYPES.quote,
      BLOCK_TYPES.numbered,
      BLOCK_TYPES.code,
      BLOCK_TYPES.checklist
    ]);
    expect(blocks[2].text).toBe("const x = 1");
    expect(blocks[2].lang).toBe("js");
    expect(blocks[3].text).toBe("task with **bold**");
    expect(normalizeMarkdownViaBlocks(source)).toContain("> quoted line");
    expect(normalizeMarkdownViaBlocks(source)).toContain("```js");
  });
});

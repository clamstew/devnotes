import { describe, expect, it } from "vitest";
import {
  editorHtmlToMarkdown,
  markdownToEditorHtml
} from "./liveMarkdownCodec";

describe("markdownToEditorHtml / editorHtmlToMarkdown", () => {
  it("round-trips headings, paragraphs, and inline marks", () => {
    const source = [
      "# Title",
      "",
      "Hello **bold** and *italic* plus `code`",
      "",
      "## Sub"
    ].join("\n");

    const html = markdownToEditorHtml(source);
    expect(html).toContain("<h1>");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>italic</em>");
    expect(html).toContain("<code>code</code>");
    expect(html).toContain("<h2>");

    const back = editorHtmlToMarkdown(html);
    expect(back).toContain("# Title");
    expect(back).toContain("**bold**");
    expect(back).toContain("*italic*");
    expect(back).toContain("`code`");
    expect(back).toContain("## Sub");
  });

  it("round-trips checklist and bullet lists", () => {
    const source = [
      "- [ ] open",
      "- [x] done",
      "",
      "- bullet"
    ].join("\n");

    const html = markdownToEditorHtml(source);
    expect(html).toContain('data-type="taskList"');
    expect(html).toContain('data-checked="true"');
    expect(html).toContain("<ul>");

    const back = editorHtmlToMarkdown(html);
    expect(back).toContain("- [ ] open");
    expect(back).toContain("- [x] done");
    expect(back).toContain("- bullet");
  });

  it("maps empty markdown to an empty paragraph and back", () => {
    expect(markdownToEditorHtml("")).toBe("<p></p>");
    expect(editorHtmlToMarkdown("<p></p>")).toBe("");
  });
});

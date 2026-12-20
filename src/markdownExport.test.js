import { afterEach, describe, expect, it, vi } from "vitest";
import {
  copyTextToClipboard,
  isNonEmptyMarkdown,
  issueToMarkdown
} from "./markdownExport";
import { createIssue, createSection } from "./sample-data";
import { TEMPLATE_IDS } from "./templates";

describe("issueToMarkdown", () => {
  it("serializes title, description, and non-empty sections", () => {
    const issue = createIssue({
      title: "CLA-999",
      summary: "Ship agentic template picker",
      templateId: TEMPLATE_IDS.agentic,
      groups: [
        createSection({
          title: "Goal & Context",
          icon: "🎯",
          description: "One-tap templates + markdown copy."
        }),
        createSection({
          title: "Key Decisions",
          icon: "🧠",
          description: ""
        }),
        createSection({
          title: "Next Steps",
          icon: "🔴",
          description: "- [ ] Open PR\n- [x] Write tests"
        })
      ]
    });

    expect(issueToMarkdown(issue)).toBe(
      [
        "# CLA-999",
        "",
        "Ship agentic template picker",
        "",
        "## 🎯 Goal & Context",
        "",
        "One-tap templates + markdown copy.",
        "",
        "## 🔴 Next Steps",
        "",
        "- [ ] Open PR",
        "- [x] Write tests",
        ""
      ].join("\n")
    );
  });

  it("skips empty sections and missing description", () => {
    const issue = createIssue({
      title: "Bare",
      summary: "   ",
      groups: [
        createSection({ title: "Do Next", icon: "🔴" }),
        createSection({
          title: "ToDo",
          icon: "🔴",
          description: "   \n  "
        }),
        createSection({
          title: "Done",
          icon: "✅",
          description: "- [x] kept"
        })
      ]
    });

    expect(issueToMarkdown(issue)).toBe(
      ["# Bare", "", "## ✅ Done", "", "- [x] kept", ""].join("\n")
    );
  });

  it("preserves checklist markdown exactly and handles untitled issues", () => {
    const issue = createIssue({
      title: "  ",
      summary: "",
      groups: [
        createSection({
          title: "Agent Specs & Prompts",
          icon: "🤖",
          description: "- [ ] Implement\n- [ ] Verify on iPhone\n- [x] Unit tests"
        })
      ]
    });

    const markdown = issueToMarkdown(issue);
    expect(markdown.startsWith("# Untitled\n")).toBe(true);
    expect(markdown).toContain("- [ ] Implement");
    expect(markdown).toContain("- [x] Unit tests");
    expect(isNonEmptyMarkdown(null)).toBe(false);
    expect(isNonEmptyMarkdown("ok")).toBe(true);
  });

  it("returns empty string for nullish issues", () => {
    expect(issueToMarkdown(null)).toBe("");
    expect(issueToMarkdown(undefined)).toBe("");
  });
});

describe("copyTextToClipboard", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses navigator.clipboard.writeText when available", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    const result = await copyTextToClipboard("# Hello\n");
    expect(result).toEqual({ ok: true, method: "clipboard" });
    expect(writeText).toHaveBeenCalledWith("# Hello\n");
  });

  it("falls back to execCommand when clipboard.writeText is missing", async () => {
    vi.stubGlobal("navigator", {});

    const textarea = {
      value: "",
      style: {},
      setAttribute: vi.fn(),
      focus: vi.fn(),
      select: vi.fn(),
      setSelectionRange: vi.fn(),
      remove: vi.fn()
    };
    const doc = {
      body: { appendChild: vi.fn() },
      createElement: vi.fn(() => textarea),
      execCommand: vi.fn(() => true)
    };

    const result = await copyTextToClipboard("fallback text", {
      doc,
      nav: {}
    });

    expect(result).toEqual({ ok: true, method: "execCommand" });
    expect(doc.createElement).toHaveBeenCalledWith("textarea");
    expect(textarea.value).toBe("fallback text");
    expect(doc.execCommand).toHaveBeenCalledWith("copy");
    expect(textarea.remove).toHaveBeenCalled();
  });

  it("falls back when clipboard.writeText rejects", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    const textarea = {
      value: "",
      style: {},
      setAttribute: vi.fn(),
      focus: vi.fn(),
      select: vi.fn(),
      setSelectionRange: vi.fn(),
      remove: vi.fn()
    };
    const doc = {
      body: { appendChild: vi.fn() },
      createElement: vi.fn(() => textarea),
      execCommand: vi.fn(() => true)
    };

    const result = await copyTextToClipboard("retry", {
      doc,
      nav: { clipboard: { writeText } }
    });

    expect(result.ok).toBe(true);
    expect(result.method).toBe("execCommand");
  });
});

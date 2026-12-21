import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MarkdownToolbar } from "./MarkdownToolbar";
import { TOOLBAR_ACTIONS } from "./markdownToolbar";

describe("MarkdownToolbar", () => {
  it("renders the lean GitHub-style action set", () => {
    render(<MarkdownToolbar onAction={() => {}} />);

    expect(
      screen.getByRole("toolbar", { name: "Markdown formatting" })
    ).toBeInTheDocument();

    for (const label of [
      "Heading",
      "Bold",
      "Italic",
      "Inline code",
      "Link",
      "Bullet list",
      "Checklist"
    ]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
  });

  it("prevents pointerdown/mousedown default so the editor keeps focus", () => {
    const onAction = vi.fn();
    render(<MarkdownToolbar onAction={onAction} />);
    const bold = screen.getByRole("button", { name: "Bold" });

    const pointer = fireEvent.pointerDown(bold);
    expect(pointer).toBe(false);

    const mouse = fireEvent.mouseDown(bold);
    expect(mouse).toBe(false);

    fireEvent.click(bold);
    expect(onAction).toHaveBeenCalledWith(TOOLBAR_ACTIONS.bold);
  });
});

import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { EditableMarkdownArea } from "./EditableMarkdownArea";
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

function EditorHarness({ initialMarkdown = "hello world" }) {
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const editorRef = useRef(null);

  return (
    <div>
      <button
        type="button"
        data-section-quick-add="section-a"
        aria-label="Add checklist item to Do Next"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
          editorRef.current?.appendChecklistItemAndFocus();
        }}
      >
        +
      </button>
      <EditableMarkdownArea
        ref={editorRef}
        sectionId="section-a"
        markdown={markdown}
        onChange={setMarkdown}
      />
      <button type="button" aria-label="Outside">
        Outside
      </button>
    </div>
  );
}

describe("EditableMarkdownArea markdown toolbar", () => {
  it("shows the toolbar only while a section is being edited", () => {
    render(<EditorHarness />);

    expect(
      screen.queryByRole("toolbar", { name: "Markdown formatting" })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("hello world"));

    expect(
      screen.getByRole("toolbar", { name: "Markdown formatting" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Edit markdown")).toBeInTheDocument();
  });

  it("applies bold around a selection and keeps the editor focused", () => {
    render(<EditorHarness />);
    fireEvent.click(screen.getByText("hello world"));

    const textarea = screen.getByLabelText("Edit markdown");
    textarea.setSelectionRange(6, 11);

    const bold = screen.getByRole("button", { name: "Bold" });
    fireEvent.pointerDown(bold);
    fireEvent.click(bold);

    expect(screen.getByLabelText("Edit markdown")).toBeInTheDocument();
    expect(textarea).toHaveValue("hello **world**");
    expect(document.activeElement).toBe(textarea);
    expect(textarea.selectionStart).toBe(8);
    expect(textarea.selectionEnd).toBe(13);
  });

  it("inserts checklist syntax at the caret without closing edit mode", () => {
    render(<EditorHarness initialMarkdown="note" />);
    fireEvent.click(screen.getByText("note"));

    const textarea = screen.getByLabelText("Edit markdown");
    textarea.setSelectionRange(0, 0);

    const checklist = screen.getByRole("button", { name: "Checklist" });
    fireEvent.pointerDown(checklist);
    fireEvent.click(checklist);

    expect(textarea).toHaveValue("- [ ] note");
    expect(document.activeElement).toBe(textarea);
    expect(textarea.selectionStart).toBe(6);
    expect(textarea.selectionEnd).toBe(6);
  });

  it("keeps edit mode open across repeated toolbar taps", () => {
    render(<EditorHarness initialMarkdown="item" />);
    fireEvent.click(screen.getByText("item"));

    const textarea = screen.getByLabelText("Edit markdown");
    textarea.setSelectionRange(4, 4);

    const italic = screen.getByRole("button", { name: "Italic" });
    fireEvent.pointerDown(italic);
    fireEvent.click(italic);
    fireEvent.pointerDown(italic);
    fireEvent.click(italic);

    expect(screen.getByLabelText("Edit markdown")).toBeInTheDocument();
    expect(textarea).toHaveValue("item****");
    expect(document.activeElement).toBe(textarea);
  });

  it("still appends checklist items via the section + button while editing", () => {
    render(<EditorHarness initialMarkdown="- [ ] one" />);
    fireEvent.click(screen.getByText("one"));

    const textarea = screen.getByLabelText("Edit markdown");
    fireEvent.change(textarea, {
      target: { value: "- [ ] one\ndraft" }
    });

    const add = screen.getByRole("button", {
      name: "Add checklist item to Do Next"
    });
    fireEvent.pointerDown(add);

    expect(screen.getByLabelText("Edit markdown")).toHaveValue(
      "- [ ] one\ndraft\n- [ ] "
    );
    expect(
      screen.getByRole("toolbar", { name: "Markdown formatting" })
    ).toBeInTheDocument();
  });
});

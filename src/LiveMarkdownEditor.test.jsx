import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { LiveMarkdownEditor } from "./LiveMarkdownEditor";
import { ChecklistDragProvider } from "./checklistDragContext";

function Harness({
  initialMarkdown = "- [ ] alpha",
  sectionId = "section-a",
  onChange = vi.fn()
}) {
  const editorRef = useRef(null);
  return (
    <ChecklistDragProvider onReorder={() => {}} onMove={() => {}}>
      <button
        type="button"
        data-section-quick-add={sectionId}
        aria-label="Add checklist item"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
          editorRef.current?.appendChecklistItemAndFocus();
        }}
      >
        +
      </button>
      <LiveMarkdownEditor
        ref={editorRef}
        sectionId={sectionId}
        markdown={initialMarkdown}
        onChange={onChange}
      />
    </ChecklistDragProvider>
  );
}

describe("LiveMarkdownEditor", () => {
  it("renders checklist items with drag handles", async () => {
    render(<Harness />);

    await waitFor(() => {
      expect(document.querySelectorAll("[data-checklist-item]")).toHaveLength(
        1
      );
    });
    expect(
      screen.getByRole("button", { name: "Drag checklist item" })
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Live markdown editor")
    ).toBeInTheDocument();
  });

  it("appends checklist items on repeated + without leaving Live edit", async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await waitFor(() => {
      expect(document.querySelectorAll("[data-checklist-item]")).toHaveLength(
        1
      );
    });

    const add = screen.getByRole("button", { name: "Add checklist item" });
    await act(async () => {
      fireEvent.pointerDown(add);
    });
    await waitFor(() => {
      expect(document.querySelectorAll("[data-checklist-item]")).toHaveLength(
        2
      );
    });

    await act(async () => {
      fireEvent.pointerDown(add);
    });
    await waitFor(() => {
      expect(document.querySelectorAll("[data-checklist-item]")).toHaveLength(
        3
      );
    });

    expect(onChange).toHaveBeenCalled();
    const last = onChange.mock.calls.at(-1)?.[0] ?? "";
    expect(last).toContain("- [ ]");
  });

  it("shows the formatting toolbar once the editor is focused", async () => {
    render(<Harness initialMarkdown="hello world" />);

    await waitFor(() => {
      expect(
        screen.getByLabelText("Live markdown editor")
      ).toBeInTheDocument();
    });

    expect(
      screen.queryByRole("toolbar", { name: "Markdown formatting" })
    ).not.toBeInTheDocument();

    const surface = screen.getByLabelText("Live markdown editor");
    await act(async () => {
      fireEvent.focus(surface);
      fireEvent.pointerDown(surface);
    });

    await waitFor(() => {
      expect(
        screen.getByRole("toolbar", { name: "Markdown formatting" })
      ).toBeInTheDocument();
    });
  });
});

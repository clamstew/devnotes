import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { EditableMarkdownArea } from "./EditableMarkdownArea";

function Harness({
  initialMarkdown = "",
  sectionId = "section-a",
  onChange
}) {
  const editorRef = useRef(null);
  return (
    <div>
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
      <button
        type="button"
        data-section-quick-add="section-other"
        aria-label="Other section add"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        other+
      </button>
      <EditableMarkdownArea
        ref={editorRef}
        sectionId={sectionId}
        markdown={initialMarkdown}
        onChange={onChange}
      />
    </div>
  );
}

describe("EditableMarkdownArea quick-add", () => {
  it("keeps the editor open and appends checklist lines on repeated + taps", () => {
    const onChange = vi.fn();
    render(<Harness initialMarkdown="- [ ] first" onChange={onChange} />);

    fireEvent.click(screen.getByText("first"));
    const textarea = screen.getByLabelText("Edit markdown");
    expect(textarea).toBeInTheDocument();

    fireEvent.change(textarea, {
      target: { value: "- [ ] first\ntyped note" }
    });

    const addButton = screen.getByRole("button", {
      name: "Add checklist item"
    });

    fireEvent.pointerDown(addButton);

    expect(screen.getByLabelText("Edit markdown")).toBeInTheDocument();
    expect(screen.getByLabelText("Edit markdown")).toHaveValue(
      "- [ ] first\ntyped note\n- [ ] "
    );
    expect(onChange).toHaveBeenCalledWith("- [ ] first\ntyped note\n- [ ] ");

    fireEvent.pointerDown(addButton);

    expect(screen.getByLabelText("Edit markdown")).toBeInTheDocument();
    expect(screen.getByLabelText("Edit markdown")).toHaveValue(
      "- [ ] first\ntyped note\n- [ ] \n- [ ] "
    );

    const focused = screen.getByLabelText("Edit markdown");
    expect(document.activeElement).toBe(focused);
    expect(focused.selectionStart).toBe(focused.value.length);
    expect(focused.selectionEnd).toBe(focused.value.length);
  });

  it("closes the editor when a different section + is pressed outside", () => {
    const onChange = vi.fn();
    render(
      <Harness initialMarkdown="- [ ] keep" onChange={onChange} />
    );

    fireEvent.click(screen.getByText("keep"));
    const textarea = screen.getByLabelText("Edit markdown");
    fireEvent.change(textarea, {
      target: { value: "- [ ] keep\ndraft text" }
    });

    const otherAdd = screen.getByRole("button", { name: "Other section add" });
    fireEvent.pointerDown(otherAdd, { bubbles: true });

    expect(screen.queryByLabelText("Edit markdown")).not.toBeInTheDocument();
    expect(onChange).toHaveBeenCalledWith("- [ ] keep\ndraft text");
  });

  it("exposes appendChecklistItemAndFocus for parent quick-add wiring", () => {
    const onChange = vi.fn();
    let api;
    function RefCapture() {
      const ref = useRef(null);
      return (
        <EditableMarkdownArea
          ref={(node) => {
            api = node;
            ref.current = node;
          }}
          sectionId="sec"
          markdown="Notes"
          onChange={onChange}
        />
      );
    }

    render(<RefCapture />);
    expect(api).toBeTruthy();

    act(() => {
      api.enterEditMode("Notes\nmore");
    });
    expect(screen.getByLabelText("Edit markdown")).toHaveValue("Notes\nmore");

    act(() => {
      api.appendChecklistItemAndFocus();
    });

    expect(screen.getByLabelText("Edit markdown")).toHaveValue(
      "Notes\nmore\n- [ ] "
    );
    expect(onChange).toHaveBeenCalledWith("Notes\nmore\n- [ ] ");
  });
});

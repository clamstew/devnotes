import { describe, expect, it, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { IssueDataProvider } from "./useIssues";
import { ModalProvider } from "./useModals";
import { EditorModeProvider } from "./editorModeContext";
import { STORAGE_KEYS } from "./storage";
import { EDITOR_MODES } from "./editorMode";
import { ListOfLists } from "./List";
import { createIssue, createSection } from "./sample-data";

function renderList(workspace) {
  return render(
    <EditorModeProvider>
      <IssueDataProvider initialState={workspace}>
        <ModalProvider>
          <ListOfLists />
        </ModalProvider>
      </IssueDataProvider>
    </EditorModeProvider>
  );
}

function workspaceWithTwoSections() {
  const issue = createIssue({
    id: "issue-1",
    title: "CLA-123",
    order: 0,
    groups: [
      createSection({
        id: "section-a",
        title: "Do Next",
        icon: "🔴",
        description: "- [ ] alpha"
      }),
      createSection({
        id: "section-b",
        title: "ToDo",
        icon: "🔴",
        description: "- [ ] beta"
      })
    ]
  });
  return {
    issues: [issue],
    activeIssueId: issue.id
  };
}

describe("ListOfLists quick-add checklist", () => {
  beforeEach(() => {
    window.localStorage.clear();
    // Classic exposes the textarea contract these tests assert against.
    window.localStorage.setItem(STORAGE_KEYS.editorMode, EDITOR_MODES.classic);
  });

  it("appends multiple checklist items while keeping the section editor open", () => {
    renderList(workspaceWithTwoSections());

    const addDoNext = screen.getByRole("button", {
      name: "Add checklist item to Do Next"
    });

    fireEvent.pointerDown(addDoNext);

    let editor = screen.getByLabelText("Edit markdown");
    expect(editor).toHaveValue("- [ ] alpha\n- [ ] ");

    fireEvent.change(editor, {
      target: { value: "- [ ] alpha\n- [ ] typed here" }
    });

    fireEvent.pointerDown(addDoNext);

    editor = screen.getByLabelText("Edit markdown");
    expect(editor).toHaveValue("- [ ] alpha\n- [ ] typed here\n- [ ] ");
    expect(document.activeElement).toBe(editor);
    expect(editor.selectionStart).toBe(editor.value.length);
  });

  it("saves the open section and opens another when + is tapped on a different section", () => {
    renderList(workspaceWithTwoSections());

    const addDoNext = screen.getByRole("button", {
      name: "Add checklist item to Do Next"
    });
    const addToDo = screen.getByRole("button", {
      name: "Add checklist item to ToDo"
    });

    fireEvent.pointerDown(addDoNext);

    const editorA = screen.getByLabelText("Edit markdown");
    fireEvent.change(editorA, {
      target: { value: "- [ ] alpha\n- [ ] draft A" }
    });

    fireEvent.pointerDown(addToDo);

    const editors = screen.getAllByLabelText("Edit markdown");
    expect(editors).toHaveLength(1);
    expect(editors[0]).toHaveValue("- [ ] beta\n- [ ] ");

    // Section A should have persisted its draft in view mode.
    expect(screen.getByText("draft A")).toBeInTheDocument();
  });
});

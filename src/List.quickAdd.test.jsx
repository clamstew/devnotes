import { describe, expect, it, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { IssueDataProvider } from "./useIssues";
import { ModalProvider } from "./useModals";
import { ListOfLists } from "./List";
import { createIssue, createSection } from "./sample-data";

function renderList(workspace) {
  return render(
    <IssueDataProvider initialState={workspace}>
      <ModalProvider>
        <ListOfLists />
      </ModalProvider>
    </IssueDataProvider>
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

function checklistItemsInSection(sectionId) {
  return document.querySelectorAll(
    `[data-section-id="${sectionId}"][data-checklist-item]`
  );
}

describe("ListOfLists quick-add checklist", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("appends multiple checklist items on repeated + taps in Live Markdown", async () => {
    renderList(workspaceWithTwoSections());

    await waitFor(() => {
      expect(checklistItemsInSection("section-a")).toHaveLength(1);
    });

    const addDoNext = screen.getByRole("button", {
      name: "Add checklist item to Do Next"
    });

    fireEvent.pointerDown(addDoNext);
    await waitFor(() => {
      expect(checklistItemsInSection("section-a")).toHaveLength(2);
    });

    fireEvent.pointerDown(addDoNext);
    await waitFor(() => {
      expect(checklistItemsInSection("section-a")).toHaveLength(3);
    });

    expect(screen.getAllByLabelText("Live markdown editor").length).toBeGreaterThanOrEqual(
      1
    );
  });

  it("appends into another section when + is tapped there", async () => {
    renderList(workspaceWithTwoSections());

    await waitFor(() => {
      expect(checklistItemsInSection("section-a")).toHaveLength(1);
      expect(checklistItemsInSection("section-b")).toHaveLength(1);
    });

    fireEvent.pointerDown(
      screen.getByRole("button", { name: "Add checklist item to Do Next" })
    );
    await waitFor(() => {
      expect(checklistItemsInSection("section-a")).toHaveLength(2);
    });

    fireEvent.pointerDown(
      screen.getByRole("button", { name: "Add checklist item to ToDo" })
    );
    await waitFor(() => {
      expect(checklistItemsInSection("section-b")).toHaveLength(2);
    });

    // Do Next keeps its items when focus moves to ToDo.
    expect(checklistItemsInSection("section-a").length).toBeGreaterThanOrEqual(
      2
    );
  });
});

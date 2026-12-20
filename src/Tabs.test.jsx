import { describe, expect, it, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { IssueDataProvider } from "./useIssues";
import { ModalProvider } from "./useModals";
import { IssueTabs } from "./Tabs";
import { Modal } from "./Modal";
import { createIssue, createSection } from "./sample-data";
import { STORAGE_KEYS } from "./storage";

function renderTabs(workspace) {
  return render(
    <IssueDataProvider initialState={workspace}>
      <ModalProvider>
        <IssueTabs />
        <Modal />
      </ModalProvider>
    </IssueDataProvider>
  );
}

function twoIssueWorkspace() {
  const first = createIssue({
    id: "issue-cla-123",
    title: "CLA-123",
    order: 0,
    groups: [
      createSection({
        title: "Do Next",
        description: "- [ ] keep these notes"
      })
    ]
  });
  const second = createIssue({
    id: "issue-cla-456",
    title: "CLA-456",
    order: 1,
    groups: []
  });
  return {
    issues: [first, second],
    activeIssueId: first.id
  };
}

describe("IssueTabs delete confirmation", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("does not delete a tab until Delete is confirmed", () => {
    renderTabs(twoIssueWorkspace());

    const closeButtons = screen.getAllByRole("button", {
      name: "Close issue tab"
    });
    fireEvent.click(closeButtons[0]);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(
      within(dialog).getByRole("heading", { name: /Delete .CLA-123.\?/ })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /CLA-123/ })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /CLA-456/ })
    ).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /CLA-123/ })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /CLA-456/ })
    ).toBeInTheDocument();

    fireEvent.click(closeButtons[0]);
    const confirmDialog = screen.getByRole("dialog");
    fireEvent.click(
      within(confirmDialog).getByRole("button", { name: "Delete" })
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /CLA-123/ })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /CLA-456/ })
    ).toBeInTheDocument();

    const stored = JSON.parse(
      window.localStorage.getItem(STORAGE_KEYS.workspace)
    );
    expect(stored.issues.map((issue) => issue.title)).toEqual(["CLA-456"]);
  });

  it("cancels delete on Escape and backdrop click", () => {
    renderTabs(twoIssueWorkspace());

    fireEvent.click(
      screen.getAllByRole("button", { name: "Close issue tab" })[0]
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /CLA-123/ })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getAllByRole("button", { name: "Close issue tab" })[0]
    );
    const dialog = screen.getByRole("dialog");
    fireEvent.click(dialog.parentElement);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /CLA-123/ })
    ).toBeInTheDocument();
  });
});

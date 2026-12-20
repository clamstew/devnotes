import { describe, expect, it } from "vitest";
import { reducer, createInitialState } from "./useIssues";
import {
  createIssue,
  createSampleWorkspace,
  createSection
} from "./sample-data";
import { createLocalStorageAdapter, saveWorkspace } from "./storage";

function workspaceWithTwoIssues() {
  const first = createIssue({
    title: "A",
    order: 0,
    groups: [
      createSection({ title: "Do Next", icon: "🔴", description: "one" }),
      createSection({ title: "ToDo", icon: "🔴", description: "two" })
    ]
  });
  const second = createIssue({
    title: "B",
    order: 1,
    groups: [
      createSection({ title: "Do Next", icon: "🔴", description: "other" })
    ]
  });
  return {
    issues: [first, second],
    activeIssueId: first.id
  };
}

describe("useIssues reducer", () => {
  it("adds sections with unique ids and rejects duplicate titles on the same issue", () => {
    const state = workspaceWithTwoIssues();
    const issueId = state.activeIssueId;

    const added = reducer(state, {
      type: "ADD_SECTION",
      payload: {
        issueId,
        title: "Clean up",
        icon: "⚠️",
        id: "section-cleanup"
      }
    });

    const groups = added.issues.find((issue) => issue.id === issueId).groups;
    expect(groups).toHaveLength(3);
    expect(groups[2]).toMatchObject({
      id: "section-cleanup",
      title: "Clean up",
      icon: "⚠️"
    });

    const duplicate = reducer(added, {
      type: "ADD_SECTION",
      payload: { issueId, title: "Clean up", icon: "⚠️" }
    });
    expect(
      duplicate.issues.find((issue) => issue.id === issueId).groups
    ).toHaveLength(3);
  });

  it("updates markdown by section id so same titles across tabs stay independent", () => {
    const state = workspaceWithTwoIssues();
    const first = state.issues[0];
    const second = state.issues[1];
    const firstDoNext = first.groups[0];
    const secondDoNext = second.groups[0];

    const next = reducer(state, {
      type: "UPDATE_SECTION_MARKDOWN",
      payload: {
        issueId: first.id,
        sectionId: firstDoNext.id,
        description: "updated only on first tab"
      }
    });

    expect(
      next.issues.find((issue) => issue.id === first.id).groups[0].description
    ).toBe("updated only on first tab");
    expect(
      next.issues.find((issue) => issue.id === second.id).groups[0].description
    ).toBe("other");
    expect(secondDoNext.id).not.toBe(firstDoNext.id);
  });

  it("updates multiple section markdown bodies atomically", () => {
    const state = workspaceWithTwoIssues();
    const issue = state.issues[0];
    const [first, second] = issue.groups;

    const next = reducer(state, {
      type: "UPDATE_SECTIONS_MARKDOWN",
      payload: {
        issueId: issue.id,
        updates: [
          { sectionId: first.id, description: "- [ ] left" },
          { sectionId: second.id, description: "- [x] right" }
        ]
      }
    });

    const groups = next.issues.find((entry) => entry.id === issue.id).groups;
    expect(groups[0].description).toBe("- [ ] left");
    expect(groups[1].description).toBe("- [x] right");
  });

  it("updates a section icon without touching markdown", () => {
    const state = workspaceWithTwoIssues();
    const issue = state.issues[0];
    const section = issue.groups[0];

    const next = reducer(state, {
      type: "UPDATE_SECTION_ICON",
      payload: {
        issueId: issue.id,
        sectionId: section.id,
        icon: "🚀"
      }
    });

    const updated = next.issues.find((entry) => entry.id === issue.id).groups[0];
    expect(updated.icon).toBe("🚀");
    expect(updated.description).toBe(section.description);
    expect(updated.title).toBe(section.title);

    const ignored = reducer(next, {
      type: "UPDATE_SECTION_ICON",
      payload: {
        issueId: issue.id,
        sectionId: section.id,
        icon: ""
      }
    });
    expect(
      ignored.issues.find((entry) => entry.id === issue.id).groups[0].icon
    ).toBe("🚀");
  });

  it("reorders sections and issue tabs", () => {
    const state = workspaceWithTwoIssues();
    const issueId = state.activeIssueId;

    const sectionsMoved = reducer(state, {
      type: "REORDER_SECTIONS",
      payload: { issueId, sourceIndex: 0, destinationIndex: 1 }
    });
    const groups = sectionsMoved.issues.find((issue) => issue.id === issueId)
      .groups;
    expect(groups.map((group) => group.title)).toEqual(["ToDo", "Do Next"]);

    const tabsMoved = reducer(sectionsMoved, {
      type: "REORDER_ISSUES",
      payload: { sourceIndex: 0, destinationIndex: 1 }
    });
    expect(tabsMoved.issues.map((issue) => issue.title)).toEqual(["B", "A"]);
    expect(tabsMoved.issues.map((issue) => issue.order)).toEqual([0, 1]);
  });

  it("removes an issue and selects a remaining active tab", () => {
    const state = workspaceWithTwoIssues();
    const removedId = state.activeIssueId;
    const next = reducer(state, {
      type: "REMOVE_ISSUE",
      payload: { issueId: removedId }
    });

    expect(next.issues).toHaveLength(1);
    expect(next.issues[0].title).toBe("B");
    expect(next.activeIssueId).toBe(next.issues[0].id);
  });

  it("resets and hydrates workspace state", () => {
    const state = workspaceWithTwoIssues();
    const blank = reducer(state, {
      type: "RESET_WORKSPACE",
      payload: { withSampleData: false }
    });
    expect(blank.issues).toHaveLength(1);
    expect(blank.issues[0].groups).toEqual([]);

    const sample = createSampleWorkspace();
    const hydrated = reducer(blank, {
      type: "HYDRATE_WORKSPACE",
      payload: { workspace: sample }
    });
    expect(hydrated.issues.length).toBeGreaterThan(1);
    expect(hydrated.activeIssueId).toBe(sample.activeIssueId);
  });

  it("loads persisted workspace through createInitialState", () => {
    const memory = {};
    const adapter = createLocalStorageAdapter({
      getItem: (key) => memory[key] ?? null,
      setItem: (key, value) => {
        memory[key] = value;
      },
      removeItem: (key) => {
        delete memory[key];
      }
    });

    const workspace = workspaceWithTwoIssues();
    saveWorkspace(workspace, adapter);

    const loaded = createInitialState(() => {
      const raw = adapter.getItem("notes.build.workspace.v1");
      return raw ? JSON.parse(raw) : null;
    });

    expect(loaded.issues).toHaveLength(2);
    expect(loaded.activeIssueId).toBe(workspace.activeIssueId);
    expect(loaded.issues[0].groups[0].id).toBe(workspace.issues[0].groups[0].id);
  });
});

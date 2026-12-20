import { describe, expect, it } from "vitest";
import { initialState, reducer } from "./useModals";

describe("useModals reducer", () => {
  it("opens and closes the delete-issue confirmation modal", () => {
    const opened = reducer(initialState, {
      type: "SHOW_DELETE_ISSUE_MODAL",
      payload: { issueId: "issue-1", title: "CLA-123" }
    });

    expect(opened.deleteIssueModal).toEqual({
      issueId: "issue-1",
      title: "CLA-123"
    });

    const closed = reducer(opened, { type: "HIDE_DELETE_ISSUE_MODAL" });
    expect(closed.deleteIssueModal).toBeNull();
  });
});

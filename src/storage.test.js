import { describe, expect, it } from "vitest";
import {
  clearWorkspace,
  createLocalStorageAdapter,
  isWorkspaceShape,
  loadThemePreference,
  loadWorkspace,
  saveThemePreference,
  saveWorkspace,
  STORAGE_KEYS
} from "./storage";
import { createSampleWorkspace } from "./sample-data";

function memoryAdapter() {
  const memory = {};
  return createLocalStorageAdapter({
    getItem: (key) => memory[key] ?? null,
    setItem: (key, value) => {
      memory[key] = String(value);
    },
    removeItem: (key) => {
      delete memory[key];
    }
  });
}

describe("storage adapter", () => {
  it("round-trips workspace state and clears it", () => {
    const adapter = memoryAdapter();
    const workspace = createSampleWorkspace();

    expect(saveWorkspace(workspace, adapter)).toBe(true);
    expect(adapter.getItem(STORAGE_KEYS.workspace)).toContain('"version":1');

    const loaded = loadWorkspace(adapter);
    expect(loaded.issues).toHaveLength(workspace.issues.length);
    expect(loaded.activeIssueId).toBe(workspace.activeIssueId);
    expect(loaded.issues[0].groups[0].id).toBe(
      workspace.issues[0].groups[0].id
    );

    clearWorkspace(adapter);
    expect(loadWorkspace(adapter)).toBeNull();
  });

  it("rejects malformed workspace payloads", () => {
    const adapter = memoryAdapter();
    adapter.setItem(STORAGE_KEYS.workspace, JSON.stringify({ issues: "nope" }));
    expect(loadWorkspace(adapter)).toBeNull();

    expect(
      isWorkspaceShape({
        activeIssueId: "x",
        issues: [{ id: "x", title: "t", order: 0, summary: "s", groups: [] }]
      })
    ).toBe(true);

    expect(
      isWorkspaceShape({
        activeIssueId: "x",
        issues: [
          {
            id: "x",
            title: "t",
            order: 0,
            summary: "s",
            groups: [{ title: "missing-id", icon: "x" }]
          }
        ]
      })
    ).toBe(false);
  });

  it("persists theme preference", () => {
    const adapter = memoryAdapter();
    expect(loadThemePreference(adapter)).toBeNull();
    saveThemePreference("light", adapter);
    expect(loadThemePreference(adapter)).toBe("light");
    saveThemePreference("dark", adapter);
    expect(loadThemePreference(adapter)).toBe("dark");
  });
});

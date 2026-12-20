/**
 * Browser storage adapter for notes.build.
 *
 * Uses localStorage: synchronous hydration (no flash of sample data),
 * zero dependencies, and more than enough quota for plain markdown notes.
 * The adapter shape keeps a future IndexedDB swap straightforward if we
 * add attachments or multi-workspace data later.
 */

export const STORAGE_KEYS = {
  workspace: "notes.build.workspace.v1",
  theme: "notes.build.theme",
  editorMode: "notes.build.editorMode"
};

export function createLocalStorageAdapter(storage = globalThis.localStorage) {
  return {
    getItem(key) {
      try {
        return storage?.getItem?.(key) ?? null;
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      try {
        storage?.setItem?.(key, value);
        return true;
      } catch {
        return false;
      }
    },
    removeItem(key) {
      try {
        storage?.removeItem?.(key);
        return true;
      } catch {
        return false;
      }
    }
  };
}

const defaultAdapter = createLocalStorageAdapter();

export function loadWorkspace(adapter = defaultAdapter) {
  const raw = adapter.getItem(STORAGE_KEYS.workspace);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!isWorkspaceShape(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveWorkspace(workspace, adapter = defaultAdapter) {
  if (!isWorkspaceShape(workspace)) {
    throw new Error("Cannot save invalid workspace shape");
  }
  return adapter.setItem(
    STORAGE_KEYS.workspace,
    JSON.stringify({
      version: 1,
      savedAt: new Date().toISOString(),
      activeIssueId: workspace.activeIssueId,
      issues: workspace.issues
    })
  );
}

export function clearWorkspace(adapter = defaultAdapter) {
  return adapter.removeItem(STORAGE_KEYS.workspace);
}

export function loadThemePreference(adapter = defaultAdapter) {
  const value = adapter.getItem(STORAGE_KEYS.theme);
  if (value === "light" || value === "dark") return value;
  return null;
}

export function saveThemePreference(theme, adapter = defaultAdapter) {
  if (theme !== "light" && theme !== "dark") return false;
  return adapter.setItem(STORAGE_KEYS.theme, theme);
}

export function isWorkspaceShape(value) {
  if (!value || typeof value !== "object") return false;
  if (!Array.isArray(value.issues)) return false;
  if (
    value.activeIssueId !== null &&
    value.activeIssueId !== undefined &&
    typeof value.activeIssueId !== "string"
  ) {
    return false;
  }

  return value.issues.every(isIssueShape);
}

export function isIssueShape(issue) {
  if (!issue || typeof issue !== "object") return false;
  if (typeof issue.id !== "string") return false;
  if (typeof issue.title !== "string") return false;
  if (typeof issue.order !== "number") return false;
  if (typeof issue.summary !== "string") return false;
  if (!Array.isArray(issue.groups)) return false;
  // Optional templateId keeps Classic / Agentic choice without breaking
  // legacy localStorage / JSON exports that omit the field.
  if (
    issue.templateId !== undefined &&
    typeof issue.templateId !== "string"
  ) {
    return false;
  }
  return issue.groups.every(isSectionShape);
}

export function isSectionShape(section) {
  if (!section || typeof section !== "object") return false;
  if (typeof section.id !== "string") return false;
  if (typeof section.title !== "string") return false;
  if (typeof section.icon !== "string") return false;
  if (
    section.description !== undefined &&
    typeof section.description !== "string"
  ) {
    return false;
  }
  return true;
}

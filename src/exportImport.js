import { isWorkspaceShape } from "./storage";

export const EXPORT_FORMAT = "notes.build.workspace";
export const EXPORT_VERSION = 1;

/**
 * Build a downloadable notes.build export document from workspace state.
 */
export function buildExportDocument(workspace) {
  if (!isWorkspaceShape(workspace)) {
    throw new Error("Workspace is not a valid notes.build database");
  }

  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    activeIssueId: workspace.activeIssueId,
    issues: workspace.issues
  };
}

/**
 * Validate and normalize an imported JSON document into workspace state.
 * Accepts either a full export document or a bare { issues, activeIssueId } workspace.
 */
export function parseImportDocument(raw) {
  let data = raw;

  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      return {
        ok: false,
        error: "File is not valid JSON."
      };
    }
  }

  if (!data || typeof data !== "object") {
    return {
      ok: false,
      error: "Import must be a JSON object."
    };
  }

  // Full export document
  if (data.format === EXPORT_FORMAT) {
    if (typeof data.version !== "number") {
      return {
        ok: false,
        error: "Missing export version."
      };
    }

    if (!Array.isArray(data.issues) || data.issues.length === 0) {
      return {
        ok: false,
        error: "Export is missing a valid issues database."
      };
    }

    const workspace = {
      activeIssueId: data.activeIssueId ?? null,
      issues: data.issues
    };

    if (!isWorkspaceShape(workspace)) {
      return {
        ok: false,
        error: "Export is missing a valid issues database."
      };
    }

    return { ok: true, workspace };
  }

  // Bare workspace / legacy-ish shape with issues array
  if (Array.isArray(data.issues)) {
    if (data.issues.length === 0) {
      return {
        ok: false,
        error: "Import has an empty issues array."
      };
    }

    const workspace = {
      activeIssueId: data.activeIssueId ?? data.issues[0]?.id ?? null,
      issues: data.issues
    };

    if (!isWorkspaceShape(workspace)) {
      return {
        ok: false,
        error:
          "JSON has an issues array, but sections/issues are missing required fields (id, title, icon, …)."
      };
    }

    // Require notes.build markers when format is present but wrong
    if (data.format && data.format !== EXPORT_FORMAT) {
      return {
        ok: false,
        error:
          "Not a notes.build export. Expected format \"notes.build.workspace\" or a workspace with an issues array."
      };
    }

    return { ok: true, workspace };
  }

  return {
    ok: false,
    error:
      "Not a notes.build export. Expected format \"notes.build.workspace\" or a workspace with an issues array."
  };
}

export function downloadWorkspaceJson(workspace, filename) {
  const document = buildExportDocument(workspace);
  const blob = new Blob([JSON.stringify(document, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const anchor = globalThis.document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = filename || `notes-build-${stamp}.json`;
  globalThis.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return document;
}

export async function readJsonFile(file) {
  if (!file) {
    return { ok: false, error: "No file provided." };
  }

  const name = file.name || "";
  if (name && !name.toLowerCase().endsWith(".json")) {
    return {
      ok: false,
      error: "Please drop a .json notes.build export file."
    };
  }

  try {
    const text = await file.text();
    return parseImportDocument(text);
  } catch {
    return {
      ok: false,
      error: "Could not read the dropped file."
    };
  }
}

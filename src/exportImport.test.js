import { describe, expect, it } from "vitest";
import {
  buildExportDocument,
  EXPORT_FORMAT,
  parseImportDocument
} from "./exportImport";
import { createSampleWorkspace } from "./sample-data";

describe("JSON export/import", () => {
  it("builds a versioned notes.build export document", () => {
    const workspace = createSampleWorkspace();
    const doc = buildExportDocument(workspace);

    expect(doc.format).toBe(EXPORT_FORMAT);
    expect(doc.version).toBe(1);
    expect(doc.issues).toHaveLength(workspace.issues.length);
    expect(doc.activeIssueId).toBe(workspace.activeIssueId);
  });

  it("parses a full export and a bare workspace", () => {
    const workspace = createSampleWorkspace();
    const doc = buildExportDocument(workspace);

    const fromDoc = parseImportDocument(JSON.stringify(doc));
    expect(fromDoc.ok).toBe(true);
    expect(fromDoc.workspace.issues[0].groups[0].title).toBe("Do Next");

    const fromBare = parseImportDocument({
      activeIssueId: workspace.activeIssueId,
      issues: workspace.issues
    });
    expect(fromBare.ok).toBe(true);
    expect(fromBare.workspace.issues).toHaveLength(2);
  });

  it("returns clear errors for invalid imports", () => {
    expect(parseImportDocument("{not-json").ok).toBe(false);
    expect(parseImportDocument({ hello: "world" }).ok).toBe(false);
    expect(
      parseImportDocument({
        format: EXPORT_FORMAT,
        version: 1,
        issues: [{ id: 1 }]
      }).ok
    ).toBe(false);

    const emptyIssues = parseImportDocument({
      format: EXPORT_FORMAT,
      version: 1,
      issues: []
    });
    expect(emptyIssues.ok).toBe(false);

    const wrongFormat = parseImportDocument({
      format: "something.else",
      issues: createSampleWorkspace().issues
    });
    expect(wrongFormat.ok).toBe(false);
    expect(wrongFormat.error).toMatch(/notes\.build/i);
  });
});

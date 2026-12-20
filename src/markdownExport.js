/**
 * Serialize a notes.build issue to GitHub-flavored Markdown and copy it.
 */

export function isNonEmptyMarkdown(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Build clean GFM for an issue: title, optional description, then each
 * non-empty section (emoji + title heading + body). Empty sections and a
 * missing/blank description are omitted.
 *
 * @param {{ title?: string, summary?: string, groups?: Array<{ icon?: string, title?: string, description?: string }> } | null | undefined} issue
 * @returns {string}
 */
export function issueToMarkdown(issue) {
  if (!issue || typeof issue !== "object") {
    return "";
  }

  const lines = [];
  const title = (issue.title || "").trim() || "Untitled";
  lines.push(`# ${title}`);
  lines.push("");

  if (isNonEmptyMarkdown(issue.summary)) {
    lines.push(issue.summary.trim());
    lines.push("");
  }

  const groups = Array.isArray(issue.groups) ? issue.groups : [];
  for (const section of groups) {
    if (!section || !isNonEmptyMarkdown(section.description)) {
      continue;
    }

    const icon = (section.icon || "").trim();
    const sectionTitle = (section.title || "").trim() || "Section";
    const heading = icon ? `## ${icon} ${sectionTitle}` : `## ${sectionTitle}`;
    lines.push(heading);
    lines.push("");
    lines.push(section.description.trim());
    lines.push("");
  }

  const markdown = lines.join("\n").replace(/\n+$/, "\n");
  return markdown === "\n" ? "" : markdown;
}

/**
 * Copy text to the clipboard. Prefers `navigator.clipboard.writeText`, with a
 * hidden textarea + `document.execCommand("copy")` fallback for older /
 * restricted contexts.
 *
 * @param {string} text
 * @param {{ doc?: Document, nav?: Navigator }} [options]
 * @returns {Promise<{ ok: boolean, method: "clipboard" | "execCommand" | "none", error?: string }>}
 */
export async function copyTextToClipboard(
  text,
  { doc = typeof document !== "undefined" ? document : undefined, nav = typeof navigator !== "undefined" ? navigator : undefined } = {}
) {
  const value = text ?? "";

  if (nav?.clipboard?.writeText) {
    try {
      await nav.clipboard.writeText(value);
      return { ok: true, method: "clipboard" };
    } catch {
      // Fall through to execCommand fallback.
    }
  }

  if (!doc?.body) {
    return {
      ok: false,
      method: "none",
      error: "Clipboard API unavailable."
    };
  }

  const textarea = doc.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.width = "1px";
  textarea.style.height = "1px";
  textarea.style.padding = "0";
  textarea.style.border = "none";
  textarea.style.outline = "none";
  textarea.style.boxShadow = "none";
  textarea.style.background = "transparent";
  textarea.style.opacity = "0";

  doc.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  let ok = false;
  try {
    ok = Boolean(doc.execCommand && doc.execCommand("copy"));
  } catch {
    ok = false;
  } finally {
    textarea.remove();
  }

  if (ok) {
    return { ok: true, method: "execCommand" };
  }

  return {
    ok: false,
    method: "none",
    error: "Could not copy to clipboard."
  };
}

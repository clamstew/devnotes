/**
 * Pure Markdown formatting helpers for the section editor toolbar.
 * Each action takes an editor snapshot and returns the next value + selection.
 */

export const TOOLBAR_ACTIONS = Object.freeze({
  heading: "heading",
  bold: "bold",
  italic: "italic",
  code: "code",
  link: "link",
  bullet: "bullet",
  checklist: "checklist"
});

/**
 * @typedef {{ value: string, selectionStart: number, selectionEnd: number }} EditorSnapshot
 */

/**
 * @param {EditorSnapshot} snapshot
 * @returns {EditorSnapshot}
 */
export function applyMarkdownAction(action, snapshot) {
  const value = String(snapshot?.value ?? "");
  let selectionStart = clampIndex(snapshot?.selectionStart, value.length);
  let selectionEnd = clampIndex(snapshot?.selectionEnd, value.length);
  if (selectionEnd < selectionStart) {
    [selectionStart, selectionEnd] = [selectionEnd, selectionStart];
  }

  const state = { value, selectionStart, selectionEnd };

  switch (action) {
    case TOOLBAR_ACTIONS.bold:
      return wrapInline(state, "**", "**");
    case TOOLBAR_ACTIONS.italic:
      return wrapInline(state, "*", "*");
    case TOOLBAR_ACTIONS.code:
      return wrapInline(state, "`", "`");
    case TOOLBAR_ACTIONS.link:
      return wrapLink(state);
    case TOOLBAR_ACTIONS.heading:
      return prefixLines(state, {
        kind: "heading",
        prefix: "## "
      });
    case TOOLBAR_ACTIONS.bullet:
      return prefixLines(state, {
        kind: "bullet",
        prefix: "- "
      });
    case TOOLBAR_ACTIONS.checklist:
      return prefixLines(state, {
        kind: "checklist",
        prefix: "- [ ] "
      });
    default:
      return state;
  }
}

function clampIndex(index, length) {
  const n = Number.isFinite(index) ? Math.trunc(index) : 0;
  return Math.max(0, Math.min(length, n));
}

/**
 * Wrap the selection (or insert markers) for inline formatting.
 * Empty selection places the caret between the markers.
 */
function wrapInline(state, before, after) {
  const { value, selectionStart, selectionEnd } = state;
  const selected = value.slice(selectionStart, selectionEnd);

  if (selected.length > 0) {
    const next =
      value.slice(0, selectionStart) +
      before +
      selected +
      after +
      value.slice(selectionEnd);
    const innerStart = selectionStart + before.length;
    return {
      value: next,
      selectionStart: innerStart,
      selectionEnd: innerStart + selected.length
    };
  }

  const next =
    value.slice(0, selectionStart) + before + after + value.slice(selectionEnd);
  const caret = selectionStart + before.length;
  return {
    value: next,
    selectionStart: caret,
    selectionEnd: caret
  };
}

/**
 * Link: wrap selection as [text](url) and select `url` for quick paste.
 * Empty selection inserts [text](url) and selects `text`.
 */
function wrapLink(state) {
  const { value, selectionStart, selectionEnd } = state;
  const selected = value.slice(selectionStart, selectionEnd);

  if (selected.length > 0) {
    const insertion = `[${selected}](url)`;
    const next =
      value.slice(0, selectionStart) + insertion + value.slice(selectionEnd);
    const urlStart = selectionStart + selected.length + 3; // `[` + text + `](`
    return {
      value: next,
      selectionStart: urlStart,
      selectionEnd: urlStart + 3
    };
  }

  const insertion = "[text](url)";
  const next =
    value.slice(0, selectionStart) + insertion + value.slice(selectionEnd);
  const textStart = selectionStart + 1;
  return {
    value: next,
    selectionStart: textStart,
    selectionEnd: textStart + 4
  };
}

const HEADING_PREFIX_RE = /^(#{1,6})\s+/;
const CHECKLIST_PREFIX_RE = /^(\s*)([-*+]|\d+\.)\s+\[[ xX]\]\s+/;
const BULLET_PREFIX_RE = /^(\s*)([-*+]|\d+\.)\s+/;

/**
 * Apply a line-start prefix to every line intersecting the selection.
 * Preserves surrounding lines and leading indentation where appropriate.
 */
function prefixLines(state, { kind, prefix }) {
  const { value, selectionStart, selectionEnd } = state;
  const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
  let lineEnd = value.indexOf("\n", selectionEnd);
  if (lineEnd === -1) lineEnd = value.length;

  // When the caret sits at the start of a following line with an empty
  // selection, still operate on that line (not the previous one).
  const block = value.slice(lineStart, lineEnd);
  const lines = block.length === 0 ? [""] : block.split("\n");

  const rewritten = lines.map((line) => applyLinePrefix(line, kind, prefix));

  const nextValue =
    value.slice(0, lineStart) + rewritten.join("\n") + value.slice(lineEnd);

  // Place caret after the prefix on the first affected line when the
  // selection was empty; otherwise keep a selection over the rewritten block.
  if (selectionStart === selectionEnd) {
    const first = rewritten[0] ?? "";
    const caret = lineStart + caretAfterPrefix(first, kind, prefix);
    return {
      value: nextValue,
      selectionStart: caret,
      selectionEnd: caret
    };
  }

  return {
    value: nextValue,
    selectionStart: lineStart,
    selectionEnd: lineStart + rewritten.join("\n").length
  };
}

function applyLinePrefix(line, kind, prefix) {
  if (kind === "heading") {
    if (HEADING_PREFIX_RE.test(line)) {
      return line.replace(HEADING_PREFIX_RE, prefix);
    }
    return prefix + line;
  }

  if (kind === "checklist") {
    if (CHECKLIST_PREFIX_RE.test(line)) {
      return line;
    }
    const bullet = line.match(BULLET_PREFIX_RE);
    if (bullet) {
      return line.replace(BULLET_PREFIX_RE, `${bullet[1]}- [ ] `);
    }
    return prefix + line;
  }

  // bullet
  if (CHECKLIST_PREFIX_RE.test(line)) {
    return line.replace(CHECKLIST_PREFIX_RE, (_m, indent) => `${indent}- `);
  }
  if (BULLET_PREFIX_RE.test(line)) {
    return line;
  }
  return prefix + line;
}

function caretAfterPrefix(line, kind, prefix) {
  if (kind === "heading") {
    const match = line.match(HEADING_PREFIX_RE);
    return match ? match[0].length : prefix.length;
  }
  if (kind === "checklist") {
    const match = line.match(CHECKLIST_PREFIX_RE);
    return match ? match[0].length : prefix.length;
  }
  const match = line.match(BULLET_PREFIX_RE);
  return match ? match[0].length : prefix.length;
}

/** Match a single GFM task list line (`- [ ]`, `* [x]`, `1. [X]`, etc.). */
export const TASK_LINE_RE =
  /^(\s*)([-*+]|\d+\.)\s+\[([ xX])\](\s)(.*)$/;

/** Same pattern, global + multiline, for checkbox index toggles. */
const TASK_TOGGLE_RE = /^(\s*(?:[-*+]|\d+\.)\s+)\[([ xX])\](\s)/gm;

export function isTaskLine(line) {
  return typeof line === "string" && TASK_LINE_RE.test(line);
}

/**
 * Collect every GFM task line in document order.
 * @returns {{ lineIndex: number, checked: boolean, text: string, raw: string }[]}
 */
export function getTaskLines(markdown) {
  const lines = String(markdown ?? "").split("\n");
  const tasks = [];

  lines.forEach((line, lineIndex) => {
    const match = line.match(TASK_LINE_RE);
    if (!match) return;
    tasks.push({
      lineIndex,
      checked: match[3].toLowerCase() === "x",
      text: match[5],
      raw: line
    });
  });

  return tasks;
}

function taskLineIndices(lines) {
  const indices = [];
  lines.forEach((line, index) => {
    if (isTaskLine(line)) indices.push(index);
  });
  return indices;
}

/**
 * Append an unchecked GFM task item (`- [ ] `) to a section body.
 * Empty bodies become just the task prefix. Non-empty bodies get a single
 * newline before the new item (no double blank lines).
 */
export function appendChecklistItem(markdown) {
  const text = markdown ?? "";
  if (text.trim() === "") return "- [ ] ";
  const withoutTrailingNewlines = text.replace(/\n+$/, "");
  return `${withoutTrailingNewlines}\n- [ ] `;
}

/**
 * Toggle a GFM task checkbox at a 0-based task index within markdown source.
 * Returns the updated markdown string, or the original if the index is missing.
 */
export function toggleTaskCheckbox(markdown, taskIndex) {
  if (typeof markdown !== "string" || taskIndex < 0) return markdown;

  let current = -1;

  return markdown.replace(TASK_TOGGLE_RE, (match, prefix, mark, suffix) => {
    current += 1;
    if (current !== taskIndex) return match;
    const next = mark.toLowerCase() === "x" ? " " : "x";
    return `${prefix}[${next}]${suffix}`;
  });
}

/**
 * Physically move a task line among other task lines while leaving
 * non-checklist lines in place relative to the surrounding document.
 */
export function reorderChecklistItems(markdown, fromIndex, toIndex) {
  const source = markdown ?? "";
  const lines = source.split("\n");
  const indices = taskLineIndices(lines);

  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= indices.length ||
    toIndex > indices.length
  ) {
    return source;
  }

  // Allow toIndex === length (drop after last item) as "move to end".
  const targetIndex =
    toIndex === indices.length ? indices.length - 1 : toIndex;
  if (fromIndex === targetIndex) return source;

  const fromLine = indices[fromIndex];
  const [moved] = lines.splice(fromLine, 1);
  const remaining = taskLineIndices(lines);

  let insertAt;
  if (targetIndex <= 0) {
    insertAt = remaining[0] ?? 0;
  } else if (targetIndex >= remaining.length) {
    const last = remaining[remaining.length - 1];
    insertAt = last == null ? lines.length : last + 1;
  } else {
    // Place after the task that should precede us (targetIndex tasks before).
    insertAt = remaining[targetIndex - 1] + 1;
  }

  lines.splice(insertAt, 0, moved);
  return lines.join("\n");
}

/**
 * Remove a task by 0-based task index.
 * @returns {{ markdown: string, removed: string | null }}
 */
export function removeChecklistItem(markdown, taskIndex) {
  const source = markdown ?? "";
  const lines = source.split("\n");
  const indices = taskLineIndices(lines);

  if (taskIndex < 0 || taskIndex >= indices.length) {
    return { markdown: source, removed: null };
  }

  const [removed] = lines.splice(indices[taskIndex], 1);
  return { markdown: lines.join("\n"), removed };
}

/**
 * Insert a raw task line before the task at `atTaskIndex`, or append when
 * `atTaskIndex` is past the last task / the destination has no tasks.
 */
export function insertChecklistItem(markdown, taskLine, atTaskIndex = Infinity) {
  if (typeof taskLine !== "string" || taskLine.length === 0) {
    return markdown ?? "";
  }

  const source = markdown ?? "";
  const lines = source.split("\n");
  const indices = taskLineIndices(lines);

  if (indices.length === 0) {
    if (source.trim() === "") return taskLine;
    const withoutTrailingNewlines = source.replace(/\n+$/, "");
    return `${withoutTrailingNewlines}\n${taskLine}`;
  }

  let insertAt;
  if (atTaskIndex <= 0) {
    insertAt = indices[0];
  } else if (atTaskIndex >= indices.length) {
    insertAt = indices[indices.length - 1] + 1;
  } else {
    insertAt = indices[atTaskIndex];
  }

  lines.splice(insertAt, 0, taskLine);
  return lines.join("\n");
}

/**
 * Move a checklist item between two markdown bodies (or no-op when missing).
 * When source and dest are the same string identity path, prefer
 * {@link reorderChecklistItems} from the caller instead.
 */
export function moveChecklistItem(
  sourceMarkdown,
  destMarkdown,
  fromIndex,
  toIndex
) {
  const { markdown: nextSource, removed } = removeChecklistItem(
    sourceMarkdown,
    fromIndex
  );
  if (!removed) {
    return { source: sourceMarkdown ?? "", dest: destMarkdown ?? "" };
  }

  const nextDest = insertChecklistItem(destMarkdown, removed, toIndex);
  return { source: nextSource, dest: nextDest };
}

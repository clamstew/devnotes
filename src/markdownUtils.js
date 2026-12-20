/**
 * Toggle a GFM task checkbox at a 0-based task index within markdown source.
 * Returns the updated markdown string, or the original if the index is missing.
 */
export function toggleTaskCheckbox(markdown, taskIndex) {
  if (typeof markdown !== "string" || taskIndex < 0) return markdown;

  const taskPattern = /^(\s*(?:[-*+]|\d+\.)\s+)\[([ xX])\](\s)/gm;
  let current = -1;

  return markdown.replace(taskPattern, (match, prefix, mark, suffix) => {
    current += 1;
    if (current !== taskIndex) return match;
    const next = mark.toLowerCase() === "x" ? " " : "x";
    return `${prefix}[${next}]${suffix}`;
  });
}

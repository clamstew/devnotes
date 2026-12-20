/**
 * Lightweight inline Markdown → HTML for Inline Blocks preview (unfocused).
 * Supports bold, italic, strikethrough, inline code, and links.
 */

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Render a single line of Markdown inline markup to safe HTML.
 */
export function renderInlineMarkdownHtml(text) {
  const source = String(text ?? "");
  if (!source) return "";

  // Avoid lookbehind for broader Safari coverage — use a simpler tokenizer.
  const tokenRe =
    /(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

  let html = "";
  let lastIndex = 0;
  let match;
  while ((match = tokenRe.exec(source))) {
    html += escapeHtml(source.slice(lastIndex, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      html += `<strong>${escapeHtml(token.slice(2, -2))}</strong>`;
    } else if (token.startsWith("~~")) {
      html += `<del>${escapeHtml(token.slice(2, -2))}</del>`;
    } else if (token.startsWith("*")) {
      html += `<em>${escapeHtml(token.slice(1, -1))}</em>`;
    } else if (token.startsWith("`")) {
      html += `<code>${escapeHtml(token.slice(1, -1))}</code>`;
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        html += `<a href="${escapeHtml(linkMatch[2])}">${escapeHtml(linkMatch[1])}</a>`;
      } else {
        html += escapeHtml(token);
      }
    }
    lastIndex = match.index + token.length;
  }
  html += escapeHtml(source.slice(lastIndex));
  return html;
}

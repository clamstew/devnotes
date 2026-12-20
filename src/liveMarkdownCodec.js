/**
 * Lightweight Markdown ↔ HTML codec for the Live Markdown (TipTap) editor.
 * Covers headings, paragraphs, bold/italic/code/links, bullets, and GFM tasks.
 */

const INLINE_TOKEN_RE =
  /(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderInline(text) {
  const source = String(text ?? "");
  if (!source) return "";

  let html = "";
  let lastIndex = 0;
  INLINE_TOKEN_RE.lastIndex = 0;
  let match;
  while ((match = INLINE_TOKEN_RE.exec(source))) {
    html += escapeHtml(source.slice(lastIndex, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      html += `<strong>${escapeHtml(token.slice(2, -2))}</strong>`;
    } else if (token.startsWith("~~")) {
      html += `<s>${escapeHtml(token.slice(2, -2))}</s>`;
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

function serializeInline(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? "";
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";

  const tag = node.tagName.toLowerCase();
  const children = Array.from(node.childNodes).map(serializeInline).join("");

  switch (tag) {
    case "strong":
    case "b":
      return `**${children}**`;
    case "em":
    case "i":
      return `*${children}*`;
    case "s":
    case "del":
    case "strike":
      return `~~${children}~~`;
    case "code":
      return `\`${children}\``;
    case "a": {
      const href = node.getAttribute("href") || "";
      return `[${children}](${href})`;
    }
    case "br":
      return "\n";
    default:
      return children;
  }
}

/**
 * Convert Markdown source into HTML TipTap can ingest.
 */
export function markdownToEditorHtml(markdown) {
  const source = String(markdown ?? "");
  if (source.trim() === "") return "<p></p>";

  const lines = source.split("\n");
  const parts = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      parts.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      i += 1;
      continue;
    }

    if (line.startsWith("```")) {
      const lang = line.slice(3).trim();
      i += 1;
      const codeLines = [];
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      parts.push(
        `<pre><code${lang ? ` class="language-${escapeHtml(lang)}"` : ""}>${escapeHtml(codeLines.join("\n"))}</code></pre>`
      );
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      parts.push(
        `<blockquote><p>${quoteLines.map(renderInline).join("<br>")}</p></blockquote>`
      );
      continue;
    }

    const task = line.match(/^(\s*)([-*+]|\d+\.)\s+\[([ xX])\](?:\s(.*))?$/);
    const bullet = line.match(/^(\s*)([-*+])\s+(.*)$/);

    if (task || (bullet && !task)) {
      const items = [];
      let isTaskList = Boolean(task);

      while (i < lines.length) {
        const current = lines[i];
        const taskMatch = current.match(
          /^(\s*)([-*+]|\d+\.)\s+\[([ xX])\](?:\s(.*))?$/
        );
        const bulletMatch = current.match(/^(\s*)([-*+])\s+(.*)$/);

        if (isTaskList) {
          if (!taskMatch) break;
          const checked = taskMatch[3].toLowerCase() === "x";
          items.push(
            `<li data-type="taskItem" data-checked="${checked}"><label><input type="checkbox" ${checked ? "checked" : ""}><span></span></label><div><p>${renderInline(taskMatch[4] ?? "")}</p></div></li>`
          );
          i += 1;
          continue;
        }

        if (!bulletMatch || taskMatch) break;
        items.push(`<li><p>${renderInline(bulletMatch[3] ?? "")}</p></li>`);
        i += 1;
      }

      if (isTaskList) {
        parts.push(
          `<ul data-type="taskList">${items.join("")}</ul>`
        );
      } else {
        parts.push(`<ul>${items.join("")}</ul>`);
      }
      continue;
    }

    // Paragraph: consume consecutive non-blank, non-block lines.
    const paraLines = [];
    while (i < lines.length) {
      const current = lines[i];
      if (current.trim() === "") break;
      if (/^#{1,3}\s+/.test(current)) break;
      if (current.startsWith("```")) break;
      if (/^>\s?/.test(current)) break;
      if (/^\s*(?:[-*+]|\d+\.)\s+\[/.test(current)) break;
      if (/^\s*[-*+]\s+/.test(current)) break;
      if (/^\s*\d+\.\s+/.test(current)) break;
      paraLines.push(current);
      i += 1;
    }
    parts.push(`<p>${paraLines.map(renderInline).join("<br>")}</p>`);
  }

  return parts.join("") || "<p></p>";
}

function serializeList(listEl) {
  const isTask = listEl.getAttribute("data-type") === "taskList";
  const items = Array.from(listEl.children).filter(
    (child) => child.tagName?.toLowerCase() === "li"
  );

  return items
    .map((li) => {
      if (isTask || li.getAttribute("data-type") === "taskItem") {
        const checked =
          li.getAttribute("data-checked") === "true" ||
          Boolean(li.querySelector('input[type="checkbox"]')?.checked);
        const contentRoot =
          li.querySelector("div") ||
          li.querySelector("p") ||
          li;
        const text = Array.from(contentRoot.childNodes)
          .map(serializeInline)
          .join("")
          .replace(/\n+$/, "");
        // Prefer paragraph text inside task item wrappers.
        const paragraph = li.querySelector("p");
        const body = paragraph
          ? Array.from(paragraph.childNodes).map(serializeInline).join("")
          : text;
        // Always keep the GFM-required space after ] so empty drafts stay
        // task items (`- [ ] `) rather than falling back to bullets.
        const mark = checked ? "x" : " ";
        return body ? `- [${mark}] ${body}` : `- [${mark}] `;
      }

      const paragraph = li.querySelector("p");
      const body = paragraph
        ? Array.from(paragraph.childNodes).map(serializeInline).join("")
        : Array.from(li.childNodes).map(serializeInline).join("");
      return `- ${body}`;
    })
    .join("\n");
}

/**
 * Convert TipTap HTML back to GitHub-flavored Markdown.
 */
export function editorHtmlToMarkdown(html) {
  const source = String(html ?? "").trim();
  if (!source || source === "<p></p>") return "";

  const template = document.createElement("template");
  template.innerHTML = source;
  const root = template.content;
  const chunks = [];

  Array.from(root.childNodes).forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim();
      if (text) chunks.push(text);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const tag = node.tagName.toLowerCase();
    if (tag === "h1" || tag === "h2" || tag === "h3") {
      const level = Number(tag[1]);
      const body = Array.from(node.childNodes).map(serializeInline).join("");
      chunks.push(`${"#".repeat(level)} ${body}`);
      return;
    }

    if (tag === "ul" || tag === "ol") {
      chunks.push(serializeList(node));
      return;
    }

    if (tag === "blockquote") {
      const body = Array.from(node.querySelectorAll("p"))
        .map((p) =>
          Array.from(p.childNodes).map(serializeInline).join("")
        )
        .join("\n");
      chunks.push(
        body
          .split("\n")
          .map((line) => `> ${line}`)
          .join("\n")
      );
      return;
    }

    if (tag === "p") {
      const body = Array.from(node.childNodes)
        .map((child) => {
          if (
            child.nodeType === Node.ELEMENT_NODE &&
            child.tagName.toLowerCase() === "br"
          ) {
            return "\n";
          }
          return serializeInline(child);
        })
        .join("");
      chunks.push(body);
      return;
    }

    if (tag === "pre") {
      const code = node.textContent ?? "";
      chunks.push("```\n" + code.replace(/\n$/, "") + "\n```");
      return;
    }

    chunks.push(Array.from(node.childNodes).map(serializeInline).join(""));
  });

  return chunks.join("\n\n").replace(/\n{3,}/g, "\n\n").trimEnd();
}

/**
 * Append an unchecked checklist item in Live editor HTML terms by working on Markdown.
 */
export function appendChecklistItemMarkdown(markdown) {
  const text = markdown ?? "";
  if (text.trim() === "") return "- [ ] ";
  return `${text.replace(/\n+$/, "")}\n- [ ] `;
}

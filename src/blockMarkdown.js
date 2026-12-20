/**
 * Block-model helpers for Inline Blocks editing.
 *
 * Parses GitHub-flavored Markdown into a flat list of editable blocks and
 * serializes those blocks back to standard Markdown. Round-trips are designed
 * to be lossless for the block types we support.
 */

import { v4 as uuidv4 } from "uuid";

export const BLOCK_TYPES = {
  heading1: "heading1",
  heading2: "heading2",
  heading3: "heading3",
  paragraph: "paragraph",
  checklist: "checklist",
  bullet: "bullet",
  numbered: "numbered",
  quote: "quote",
  code: "code",
  blank: "blank"
};

const HEADING_RE = /^(#{1,3})\s+(.*)$/;
const CHECKLIST_RE = /^(\s*)([-*+]|\d+\.)\s+\[([ xX])\](?:\s(.*))?$/;
const BULLET_RE = /^(\s*)([-*+])\s+(.*)$/;
const NUMBERED_RE = /^(\s*)(\d+)\.\s+(.*)$/;
const QUOTE_RE = /^>\s?(.*)$/;

/** Detect Markdown prefixes typed at the start of a line and convert the block. */
export const PREFIX_TRANSFORMS = [
  {
    id: "heading3",
    test: (text) => /^###\s/.test(text),
    apply: (text) => ({
      type: BLOCK_TYPES.heading3,
      text: text.replace(/^###\s/, "")
    })
  },
  {
    id: "heading2",
    test: (text) => /^##\s/.test(text),
    apply: (text) => ({
      type: BLOCK_TYPES.heading2,
      text: text.replace(/^##\s/, "")
    })
  },
  {
    id: "heading1",
    test: (text) => /^#\s/.test(text),
    apply: (text) => ({
      type: BLOCK_TYPES.heading1,
      text: text.replace(/^#\s/, "")
    })
  },
  {
    id: "checklistChecked",
    test: (text) => /^(?:[-*+]\s+)?\[[xX]\]\s/.test(text),
    apply: (text) => ({
      type: BLOCK_TYPES.checklist,
      checked: true,
      text: text.replace(/^(?:[-*+]\s+)?\[[xX]\]\s/, "")
    })
  },
  {
    id: "checklistUnchecked",
    test: (text) => /^(?:[-*+]\s+)?\[\s?\]\s/.test(text),
    apply: (text) => ({
      type: BLOCK_TYPES.checklist,
      checked: false,
      text: text.replace(/^(?:[-*+]\s+)?\[\s?\]\s/, "")
    })
  },
  {
    id: "checklistShorthand",
    test: (text) => /^\[\]\s/.test(text),
    apply: (text) => ({
      type: BLOCK_TYPES.checklist,
      checked: false,
      text: text.replace(/^\[\]\s/, "")
    })
  },
  {
    id: "quote",
    test: (text) => /^>\s/.test(text),
    apply: (text) => ({
      type: BLOCK_TYPES.quote,
      text: text.replace(/^>\s/, "")
    })
  },
  {
    id: "codeFence",
    test: (text) => /^```/.test(text),
    apply: (text) => ({
      type: BLOCK_TYPES.code,
      text: text.replace(/^```[^\n]*\n?/, "").replace(/\n?```$/, ""),
      lang: (text.match(/^```(\S*)/) || [])[1] || ""
    })
  },
  {
    id: "numbered",
    test: (text) => /^\d+\.\s/.test(text) && !/^\d+\.\s+\[/.test(text),
    apply: (text) => ({
      type: BLOCK_TYPES.numbered,
      text: text.replace(/^\d+\.\s/, "")
    })
  },
  {
    // Wait until there is content after `- ` / `* ` so `- [ ] ` can become a
    // checklist instead of a bullet. Bare `- ` stays put until the next char.
    id: "bullet",
    test: (text) =>
      /^[-*]\s/.test(text) &&
      !/^[-*]\s$/.test(text) &&
      !/^[-*]\s\[/.test(text),
    apply: (text) => ({
      type: BLOCK_TYPES.bullet,
      text: text.replace(/^[-*]\s/, "")
    })
  }
];

export function createBlock(partial = {}) {
  const type = partial.type ?? BLOCK_TYPES.paragraph;
  const block = {
    id: partial.id ?? uuidv4(),
    type,
    text: partial.text ?? ""
  };
  if (type === BLOCK_TYPES.checklist) {
    block.checked = Boolean(partial.checked);
  }
  if (type === BLOCK_TYPES.code && partial.lang != null) {
    block.lang = partial.lang;
  }
  return block;
}

function parseLineToBlock(line) {
  if (line === "") {
    return createBlock({ type: BLOCK_TYPES.blank, text: "" });
  }

  const heading = line.match(HEADING_RE);
  if (heading) {
    const level = heading[1].length;
    const type =
      level === 1
        ? BLOCK_TYPES.heading1
        : level === 2
          ? BLOCK_TYPES.heading2
          : BLOCK_TYPES.heading3;
    return createBlock({ type, text: heading[2] });
  }

  const checklist = line.match(CHECKLIST_RE);
  if (checklist) {
    return createBlock({
      type: BLOCK_TYPES.checklist,
      checked: checklist[3].toLowerCase() === "x",
      text: checklist[4] ?? ""
    });
  }

  const quote = line.match(QUOTE_RE);
  if (quote) {
    return createBlock({ type: BLOCK_TYPES.quote, text: quote[1] ?? "" });
  }

  const numbered = line.match(NUMBERED_RE);
  if (numbered) {
    return createBlock({
      type: BLOCK_TYPES.numbered,
      text: numbered[3] ?? ""
    });
  }

  const bullet = line.match(BULLET_RE);
  if (bullet) {
    return createBlock({
      type: BLOCK_TYPES.bullet,
      text: bullet[3] ?? ""
    });
  }

  return createBlock({ type: BLOCK_TYPES.paragraph, text: line });
}

/**
 * Parse markdown into editable blocks (fence-aware for fenced code).
 */
export function parseMarkdownToBlocks(markdown) {
  const source = String(markdown ?? "");
  if (source === "") {
    return [createBlock({ type: BLOCK_TYPES.paragraph, text: "" })];
  }

  const lines = source.split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("```")) {
      const lang = line.slice(3).trim();
      i += 1;
      const codeLines = [];
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].startsWith("```")) {
        i += 1;
      }
      blocks.push(
        createBlock({
          type: BLOCK_TYPES.code,
          text: codeLines.join("\n"),
          lang
        })
      );
      continue;
    }

    blocks.push(parseLineToBlock(line));
    i += 1;
  }

  return blocks.length > 0
    ? blocks
    : [createBlock({ type: BLOCK_TYPES.paragraph, text: "" })];
}

function serializeBlock(block) {
  switch (block.type) {
    case BLOCK_TYPES.heading1:
      return `# ${block.text ?? ""}`;
    case BLOCK_TYPES.heading2:
      return `## ${block.text ?? ""}`;
    case BLOCK_TYPES.heading3:
      return `### ${block.text ?? ""}`;
    case BLOCK_TYPES.checklist: {
      const mark = block.checked ? "x" : " ";
      return `- [${mark}] ${block.text ?? ""}`;
    }
    case BLOCK_TYPES.bullet:
      return `- ${block.text ?? ""}`;
    case BLOCK_TYPES.numbered:
      return `1. ${block.text ?? ""}`;
    case BLOCK_TYPES.quote:
      return `> ${block.text ?? ""}`;
    case BLOCK_TYPES.code: {
      const lang = block.lang ?? "";
      return `\`\`\`${lang}\n${block.text ?? ""}\n\`\`\``;
    }
    case BLOCK_TYPES.blank:
      return "";
    case BLOCK_TYPES.paragraph:
    default:
      return block.text ?? "";
  }
}

/**
 * Serialize blocks back to GFM Markdown.
 * A lone empty paragraph becomes "" so empty sections stay empty.
 */
export function serializeBlocksToMarkdown(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) return "";

  if (
    blocks.length === 1 &&
    blocks[0].type === BLOCK_TYPES.paragraph &&
    (blocks[0].text ?? "") === ""
  ) {
    return "";
  }

  return blocks.map(serializeBlock).join("\n");
}

/**
 * Apply the first matching Markdown prefix transform to `text`.
 * Returns null when no transform applies.
 */
export function applyMarkdownPrefix(text) {
  const value = String(text ?? "");
  for (const transform of PREFIX_TRANSFORMS) {
    if (transform.test(value)) {
      return transform.apply(value);
    }
  }
  return null;
}

export function isListLikeBlock(block) {
  return (
    block?.type === BLOCK_TYPES.checklist ||
    block?.type === BLOCK_TYPES.bullet ||
    block?.type === BLOCK_TYPES.numbered
  );
}

export function isHeadingBlock(block) {
  return (
    block?.type === BLOCK_TYPES.heading1 ||
    block?.type === BLOCK_TYPES.heading2 ||
    block?.type === BLOCK_TYPES.heading3
  );
}

export function isStructuredBlock(block) {
  return (
    isListLikeBlock(block) ||
    isHeadingBlock(block) ||
    block?.type === BLOCK_TYPES.quote ||
    block?.type === BLOCK_TYPES.code
  );
}

/**
 * Convert a structured/heading/list block back to a plain paragraph
 * (used when Backspace is pressed on an empty non-paragraph block).
 */
export function demoteBlockToParagraph(block) {
  return createBlock({
    id: block?.id,
    type: BLOCK_TYPES.paragraph,
    text: block?.text ?? ""
  });
}

export function createChecklistBlock({ checked = false, text = "", id } = {}) {
  return createBlock({
    id,
    type: BLOCK_TYPES.checklist,
    checked,
    text
  });
}

/**
 * Count checklist blocks — used for drop-zone indices and drag handles.
 */
export function countChecklistBlocks(blocks) {
  if (!Array.isArray(blocks)) return 0;
  return blocks.filter((block) => block.type === BLOCK_TYPES.checklist).length;
}

/**
 * Toggle a checklist block by 0-based checklist index among checklist blocks.
 */
export function toggleChecklistBlock(blocks, checklistIndex) {
  if (!Array.isArray(blocks) || checklistIndex < 0) return blocks;
  let current = -1;
  return blocks.map((block) => {
    if (block.type !== BLOCK_TYPES.checklist) return block;
    current += 1;
    if (current !== checklistIndex) return block;
    return { ...block, checked: !block.checked };
  });
}

/**
 * Round-trip helper used by tests and mode switches.
 */
export function normalizeMarkdownViaBlocks(markdown) {
  return serializeBlocksToMarkdown(parseMarkdownToBlocks(markdown));
}

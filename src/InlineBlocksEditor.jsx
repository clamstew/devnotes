import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import styled from "@emotion/styled";
import {
  BLOCK_TYPES,
  applyMarkdownPrefix,
  countChecklistBlocks,
  createBlock,
  createChecklistBlock,
  demoteBlockToParagraph,
  isStructuredBlock,
  parseMarkdownToBlocks,
  serializeBlocksToMarkdown,
  toggleChecklistBlock
} from "./blockMarkdown";
import { renderInlineMarkdownHtml } from "./inlineMarkdownPreview";
import { applyMarkdownAction } from "./markdownToolbar";
import { MarkdownToolbar } from "./MarkdownToolbar";
import { appendChecklistItem } from "./markdownUtils";
import { useChecklistDrag } from "./checklistDragContext";
import {
  COARSE_POINTER,
  MIN_IOS_INPUT_FONT_PX,
  restoreViewportAfterKeyboard,
  scheduleFocusScroll
} from "./mobileUi";

const EditorRoot = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: 2,
  minHeight: 28,
  width: "100%",
  [COARSE_POINTER]: {
    minHeight: 44,
    gap: 4
  }
});

const BlockRow = styled.div({
  display: "flex",
  alignItems: "flex-start",
  gap: 0.15,
  margin: "0.05rem 0",
  padding: "0.05rem 0.1rem",
  borderRadius: "var(--nb-radius-sm)",
  border: "1px solid transparent",
  transition: "background 120ms ease, border-color 120ms ease, opacity 120ms ease",
  "&.nb-checklist-item--drop-target": {
    borderColor: "var(--nb-accent)",
    background: "var(--nb-accent-soft)"
  },
  "&.nb-checklist-item--dragging": {
    opacity: 0.45
  },
  [COARSE_POINTER]: {
    margin: "0.15rem 0",
    padding: "0.1rem 0.15rem"
  }
});

const BulletMarker = styled.span({
  flexShrink: 0,
  width: 28,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  color: "var(--nb-text-muted)",
  fontSize: 18,
  lineHeight: 1.45,
  paddingTop: 8,
  userSelect: "none",
  [COARSE_POINTER]: {
    width: 44,
    minHeight: 44,
    paddingTop: 0,
    alignItems: "center"
  }
});

const QuoteBar = styled.span({
  flexShrink: 0,
  width: 4,
  alignSelf: "stretch",
  margin: "4px 8px 4px 4px",
  borderRadius: 2,
  background: "var(--nb-border-strong)"
});

const BlockInput = styled.textarea({
  display: "block",
  width: "100%",
  minWidth: 0,
  flex: 1,
  resize: "none",
  overflow: "hidden",
  border: "none",
  outline: "none",
  boxShadow: "none",
  background: "transparent",
  color: "var(--nb-text)",
  fontFamily: "var(--nb-font)",
  fontSize: MIN_IOS_INPUT_FONT_PX,
  lineHeight: 1.5,
  padding: "6px 4px",
  margin: 0,
  borderRadius: 4,
  caretColor: "var(--nb-accent)",
  transition: "background 120ms ease",
  "::placeholder": {
    color: "var(--nb-text-faint)"
  },
  ":focus": {
    outline: "none",
    boxShadow: "none",
    background: "color-mix(in srgb, var(--nb-accent-soft) 55%, transparent)"
  },
  [COARSE_POINTER]: {
    minHeight: 44,
    padding: "10px 6px"
  }
});

const CodeInput = styled(BlockInput)({
  fontFamily: "var(--nb-mono)",
  fontSize: 14,
  background: "var(--nb-markdown-empty)",
  padding: "8px 10px",
  borderRadius: "var(--nb-radius-sm)",
  [COARSE_POINTER]: {
    fontSize: MIN_IOS_INPUT_FONT_PX
  }
});

const HeadingInput = styled(BlockInput)(
  {
    fontWeight: 700,
    letterSpacing: "-0.02em",
    lineHeight: 1.3
  },
  (props) => {
    if (props.$level === 1) {
      return { fontSize: 26, paddingTop: 8, paddingBottom: 8 };
    }
    if (props.$level === 2) {
      return { fontSize: 20, paddingTop: 7, paddingBottom: 7 };
    }
    return { fontSize: 17, fontWeight: 650, paddingTop: 6, paddingBottom: 6 };
  }
);

const Preview = styled.div(
  {
    flex: 1,
    minWidth: 0,
    minHeight: 28,
    padding: "6px 4px",
    borderRadius: 4,
    cursor: "text",
    lineHeight: 1.5,
    fontSize: MIN_IOS_INPUT_FONT_PX,
    color: "var(--nb-text)",
    wordBreak: "break-word",
    "& code": {
      fontFamily: "var(--nb-mono)",
      fontSize: "0.9em",
      padding: "0.1em 0.35em",
      borderRadius: 4,
      background: "var(--nb-markdown-empty)"
    },
    "& a": {
      color: "var(--nb-accent)"
    },
    "& strong": {
      fontWeight: 700
    },
    "& em": {
      fontStyle: "italic"
    },
    "& del": {
      textDecoration: "line-through",
      color: "var(--nb-text-muted)"
    },
    [COARSE_POINTER]: {
      minHeight: 44,
      padding: "10px 6px",
      // Keep block layout so inline <strong>/<code> stay in the text flow
      // (display:flex was splitting words onto separate lines on phone).
      display: "block"
    }
  },
  (props) => {
    if (props.$level === 1) {
      return { fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em" };
    }
    if (props.$level === 2) {
      return { fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em" };
    }
    if (props.$level === 3) {
      return { fontSize: 17, fontWeight: 650 };
    }
    if (props.$code) {
      return {
        fontFamily: "var(--nb-mono)",
        fontSize: 14,
        whiteSpace: "pre-wrap",
        background: "var(--nb-markdown-empty)",
        padding: "8px 10px",
        borderRadius: "var(--nb-radius-sm)",
        alignItems: "flex-start"
      };
    }
    if (props.$quote) {
      return { color: "var(--nb-text-muted)", fontStyle: "italic" };
    }
    return null;
  }
);

function autosize(node) {
  if (!node) return;
  node.style.height = "auto";
  node.style.height = `${Math.max(node.scrollHeight, 24)}px`;
}

function headingLevel(type) {
  if (type === BLOCK_TYPES.heading1) return 1;
  if (type === BLOCK_TYPES.heading2) return 2;
  if (type === BLOCK_TYPES.heading3) return 3;
  return 0;
}

export const InlineBlocksEditor = forwardRef(function InlineBlocksEditor(
  { markdown, onChange, placeholder = "Tap to add a note", sectionId },
  ref
) {
  const [blocks, setBlocks] = useState(() => parseMarkdownToBlocks(markdown));
  const [focusedId, setFocusedId] = useState(null);
  const blocksRef = useRef(blocks);
  const markdownRef = useRef(markdown);
  const onChangeRef = useRef(onChange);
  const inputRefs = useRef(new Map());
  const pendingFocusRef = useRef(null);
  const pendingSelectionRef = useRef(null);
  const rootRef = useRef(null);
  const checklistDrag = useChecklistDrag();
  const dragState = checklistDrag?.dragState;

  blocksRef.current = blocks;
  markdownRef.current = markdown;
  onChangeRef.current = onChange;

  useEffect(() => {
    const incoming = markdown ?? "";
    const current = serializeBlocksToMarkdown(blocksRef.current);
    if (incoming !== current) {
      setBlocks(parseMarkdownToBlocks(incoming));
    }
  }, [markdown]);

  useLayoutEffect(() => {
    inputRefs.current.forEach((node) => autosize(node));
  }, [blocks, focusedId]);

  useLayoutEffect(() => {
    const focus = pendingFocusRef.current;
    if (!focus) return;
    pendingFocusRef.current = null;
    const node = inputRefs.current.get(focus.id);
    if (!node) return;
    node.focus({ preventScroll: true });
    const pending = pendingSelectionRef.current;
    pendingSelectionRef.current = null;
    if (pending) {
      node.setSelectionRange(pending.selectionStart, pending.selectionEnd);
    } else {
      const pos =
        focus.cursor === "start"
          ? 0
          : (node.value?.length ?? focus.cursor ?? 0);
      try {
        node.setSelectionRange(pos, pos);
      } catch {
        // ignore
      }
    }
    scheduleFocusScroll(node);
  }, [blocks, focusedId]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll("[data-checklist-item]"));
    items.forEach((el, index) => {
      el.setAttribute("data-task-index", String(index));
      const isSource =
        dragState?.fromSectionId === sectionId &&
        dragState?.fromIndex === index;
      const isOver =
        dragState?.overSectionId === sectionId &&
        dragState?.overIndex === index &&
        !isSource;
      el.classList.toggle("nb-checklist-item--dragging", Boolean(isSource));
      el.classList.toggle("nb-checklist-item--drop-target", Boolean(isOver));
    });
  }, [blocks, dragState, sectionId]);

  function commitBlocks(nextBlocks) {
    setBlocks(nextBlocks);
    const nextMarkdown = serializeBlocksToMarkdown(nextBlocks);
    markdownRef.current = nextMarkdown;
    if (nextMarkdown !== (markdown ?? "")) {
      onChangeRef.current?.(nextMarkdown);
    }
  }

  function focusBlock(id, cursor = "end") {
    setFocusedId(id);
    pendingFocusRef.current = { id, cursor };
  }

  useImperativeHandle(ref, () => ({
    enterEditMode(nextMarkdown) {
      const source =
        typeof nextMarkdown === "string" ? nextMarkdown : markdownRef.current;
      const nextBlocks = parseMarkdownToBlocks(source ?? "");
      setBlocks(nextBlocks);
      markdownRef.current = serializeBlocksToMarkdown(nextBlocks);
      const lastChecklist = [...nextBlocks]
        .reverse()
        .find((block) => block.type === BLOCK_TYPES.checklist);
      const target = lastChecklist ?? nextBlocks[nextBlocks.length - 1];
      if (target) focusBlock(target.id, "end");
    },
    appendChecklistItemAndFocus() {
      const base = serializeBlocksToMarkdown(blocksRef.current);
      const next = appendChecklistItem(base);
      const nextBlocks = parseMarkdownToBlocks(next);
      commitBlocks(nextBlocks);
      const lastChecklist = [...nextBlocks]
        .reverse()
        .find((block) => block.type === BLOCK_TYPES.checklist);
      if (lastChecklist) focusBlock(lastChecklist.id, "end");
    },
    commitAndClose() {
      const value = serializeBlocksToMarkdown(blocksRef.current);
      if (value !== (markdownRef.current ?? "")) {
        onChangeRef.current?.(value);
      }
      setFocusedId(null);
      return true;
    },
    isEditing() {
      return focusedId != null;
    }
  }));

  function updateBlockText(blockId, text) {
    const index = blocksRef.current.findIndex((block) => block.id === blockId);
    if (index < 0) return;

    const current = blocksRef.current[index];
    const transformed = applyMarkdownPrefix(text);

    if (
      transformed &&
      (current.type === BLOCK_TYPES.paragraph ||
        current.type === BLOCK_TYPES.blank ||
        (transformed.type === BLOCK_TYPES.checklist &&
          (current.type === BLOCK_TYPES.bullet ||
            current.type === BLOCK_TYPES.numbered)))
    ) {
      const nextBlock = createBlock({
        id: current.id,
        type: transformed.type,
        text: transformed.text,
        checked: transformed.checked,
        lang: transformed.lang
      });
      const nextBlocks = [...blocksRef.current];
      nextBlocks[index] = nextBlock;
      commitBlocks(nextBlocks);
      focusBlock(nextBlock.id, "end");
      return;
    }

    const nextBlocks = [...blocksRef.current];
    nextBlocks[index] = { ...current, text };
    commitBlocks(nextBlocks);
  }

  function handleKeyDown(event, block, index) {
    if (event.key === "Enter" && !event.shiftKey && block.type !== BLOCK_TYPES.code) {
      event.preventDefault();
      const nextBlocks = [...blocksRef.current];

      if (block.type === BLOCK_TYPES.checklist) {
        if ((block.text ?? "") === "") {
          nextBlocks[index] = demoteBlockToParagraph(block);
          commitBlocks(nextBlocks);
          focusBlock(block.id, "end");
          return;
        }
        const created = createChecklistBlock({ checked: false, text: "" });
        nextBlocks.splice(index + 1, 0, created);
        commitBlocks(nextBlocks);
        focusBlock(created.id, "end");
        return;
      }

      if (block.type === BLOCK_TYPES.bullet || block.type === BLOCK_TYPES.numbered) {
        if ((block.text ?? "") === "") {
          nextBlocks[index] = demoteBlockToParagraph(block);
          commitBlocks(nextBlocks);
          focusBlock(block.id, "end");
          return;
        }
        const created = createBlock({ type: block.type, text: "" });
        nextBlocks.splice(index + 1, 0, created);
        commitBlocks(nextBlocks);
        focusBlock(created.id, "end");
        return;
      }

      const created = createBlock({ type: BLOCK_TYPES.paragraph, text: "" });
      nextBlocks.splice(index + 1, 0, created);
      commitBlocks(nextBlocks);
      focusBlock(created.id, "end");
      return;
    }

    if (event.key === "Backspace") {
      const node = event.currentTarget;
      const atStart = node.selectionStart === 0 && node.selectionEnd === 0;
      if (!atStart) return;

      if ((block.text ?? "") === "" && isStructuredBlock(block)) {
        event.preventDefault();
        const nextBlocks = [...blocksRef.current];
        nextBlocks[index] = demoteBlockToParagraph(block);
        commitBlocks(nextBlocks);
        focusBlock(block.id, "start");
        return;
      }

      if ((block.text ?? "") === "" && index > 0) {
        event.preventDefault();
        const nextBlocks = [...blocksRef.current];
        const previous = nextBlocks[index - 1];
        nextBlocks.splice(index, 1);
        commitBlocks(nextBlocks);
        focusBlock(previous.id, "end");
      }
    }
  }

  function handleCheckboxChange(checklistIndex) {
    commitBlocks(toggleChecklistBlock(blocksRef.current, checklistIndex));
  }

  function beginChecklistDrag(event, block) {
    if (!checklistDrag || sectionId == null) return;
    event.preventDefault();
    event.stopPropagation();

    const checklistIndex = blocksRef.current
      .filter((item) => item.type === BLOCK_TYPES.checklist)
      .findIndex((item) => item.id === block.id);
    if (checklistIndex < 0) return;

    checklistDrag.startDrag(
      sectionId,
      checklistIndex,
      block.text?.trim() || "Checklist item"
    );
  }

  function handleToolbarAction(action) {
    if (!focusedId) return;
    const node = inputRefs.current.get(focusedId);
    const index = blocksRef.current.findIndex((block) => block.id === focusedId);
    if (index < 0 || !node) return;

    const current = blocksRef.current[index];
    const next = applyMarkdownAction(action, {
      value: current.text ?? "",
      selectionStart: node.selectionStart,
      selectionEnd: node.selectionEnd
    });

    // Line-prefix actions (heading/bullet/checklist) should convert the block.
    if (action === "heading" || action === "bullet" || action === "checklist") {
      let blockUpdate;
      if (action === "heading") {
        blockUpdate = createBlock({
          id: current.id,
          type: BLOCK_TYPES.heading2,
          text: next.value.replace(/^##\s/, "")
        });
      } else if (action === "checklist") {
        blockUpdate = createChecklistBlock({
          id: current.id,
          text: next.value.replace(/^- \[[ xX]\]\s/, ""),
          checked: false
        });
      } else {
        blockUpdate = createBlock({
          id: current.id,
          type: BLOCK_TYPES.bullet,
          text: next.value.replace(/^-\s/, "")
        });
      }

      const nextBlocks = [...blocksRef.current];
      nextBlocks[index] = blockUpdate;
      commitBlocks(nextBlocks);
      pendingSelectionRef.current = {
        selectionStart: Math.min(next.selectionStart, blockUpdate.text.length),
        selectionEnd: Math.min(next.selectionEnd, blockUpdate.text.length)
      };
      focusBlock(blockUpdate.id, "end");
      return;
    }

    const nextBlocks = [...blocksRef.current];
    nextBlocks[index] = { ...current, text: next.value };
    commitBlocks(nextBlocks);
    pendingSelectionRef.current = {
      selectionStart: next.selectionStart,
      selectionEnd: next.selectionEnd
    };
    focusBlock(current.id, "end");
  }

  const taskCount = countChecklistBlocks(blocks);
  let checklistCounter = -1;
  const editorFieldId = `nb-inline-editor-${sectionId ?? "active"}`;

  return (
    <div data-markdown-editor="">
      {focusedId ? (
        <MarkdownToolbar
          aria-controls={editorFieldId}
          onAction={handleToolbarAction}
        />
      ) : null}
      <EditorRoot
        ref={rootRef}
        id={editorFieldId}
        data-checklist-drop-zone=""
        data-section-id={sectionId}
        data-drop-index={String(taskCount)}
        className="nb-inline-blocks"
      >
        {blocks.map((block, index) => {
          if (block.type === BLOCK_TYPES.blank) {
            return (
              <div
                key={block.id}
                aria-hidden="true"
                style={{ height: 6, margin: 0, padding: 0 }}
              />
            );
          }

          const isChecklist = block.type === BLOCK_TYPES.checklist;
          const isBullet = block.type === BLOCK_TYPES.bullet;
          const isNumbered = block.type === BLOCK_TYPES.numbered;
          const isQuote = block.type === BLOCK_TYPES.quote;
          const isCode = block.type === BLOCK_TYPES.code;
          const level = headingLevel(block.type);
          const isFocused = focusedId === block.id;
          let taskIndex = null;
          if (isChecklist) {
            checklistCounter += 1;
            taskIndex = checklistCounter;
          }

          let InputComponent = BlockInput;
          if (level > 0) InputComponent = HeadingInput;
          if (isCode) InputComponent = CodeInput;

          return (
            <BlockRow
              key={block.id}
              className={isChecklist ? "nb-checklist-item" : undefined}
              data-checklist-item={isChecklist ? "" : undefined}
              data-section-id={isChecklist ? sectionId : undefined}
            >
              {isChecklist ? (
                <button
                  type="button"
                  className="nb-checklist-handle"
                  aria-label="Drag checklist item"
                  title="Drag to reorder"
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    beginChecklistDrag(event, block);
                  }}
                >
                  <span aria-hidden="true">⠿</span>
                </button>
              ) : null}

              {isChecklist ? (
                <span className="nb-checklist-checkbox">
                  <input
                    type="checkbox"
                    checked={Boolean(block.checked)}
                    aria-label="Toggle checklist item"
                    onChange={() => handleCheckboxChange(taskIndex)}
                  />
                </span>
              ) : null}

              {isBullet ? <BulletMarker aria-hidden="true">•</BulletMarker> : null}
              {isNumbered ? (
                <BulletMarker aria-hidden="true">1.</BulletMarker>
              ) : null}
              {isQuote ? <QuoteBar aria-hidden="true" /> : null}

              {isFocused ? (
                <InputComponent
                  ref={(node) => {
                    if (node) inputRefs.current.set(block.id, node);
                    else inputRefs.current.delete(block.id);
                  }}
                  $level={level || undefined}
                  rows={isCode ? Math.max(2, (block.text || "").split("\n").length) : 1}
                  value={block.text ?? ""}
                  placeholder={
                    index === 0 && blocks.length <= 1 ? placeholder : undefined
                  }
                  aria-label={
                    isChecklist
                      ? "Checklist item text"
                      : level > 0
                        ? `Heading ${level}`
                        : isBullet
                          ? "Bullet item text"
                          : isNumbered
                            ? "Numbered item text"
                            : isQuote
                              ? "Quote text"
                              : isCode
                                ? "Code block"
                                : "Paragraph text"
                  }
                  onChange={(event) => {
                    updateBlockText(block.id, event.target.value);
                    autosize(event.target);
                  }}
                  onKeyDown={(event) => handleKeyDown(event, block, index)}
                  onFocus={(event) => {
                    setFocusedId(block.id);
                    autosize(event.currentTarget);
                    scheduleFocusScroll(event.currentTarget);
                  }}
                  onBlur={() => {
                    window.setTimeout(() => {
                      // Keep focus if toolbar stole the click (preventDefault).
                      if (
                        document.activeElement?.closest?.(
                          "[data-markdown-toolbar]"
                        )
                      ) {
                        return;
                      }
                      setFocusedId((current) =>
                        current === block.id ? null : current
                      );
                      restoreViewportAfterKeyboard();
                    }, 50);
                  }}
                />
              ) : (
                <Preview
                  $level={level || undefined}
                  $code={isCode}
                  $quote={isQuote}
                  role="button"
                  tabIndex={0}
                  aria-label="Edit block"
                  onClick={() => focusBlock(block.id, "end")}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      focusBlock(block.id, "end");
                    }
                  }}
                  dangerouslySetInnerHTML={{
                    __html:
                      (block.text ?? "") === ""
                        ? `<span style="color:var(--nb-text-faint)">${
                            index === 0 && blocks.length <= 1
                              ? escapePreview(placeholder)
                              : "&nbsp;"
                          }</span>`
                        : isCode
                          ? escapePreview(block.text)
                          : renderInlineMarkdownHtml(block.text)
                  }}
                />
              )}
            </BlockRow>
          );
        })}
      </EditorRoot>
    </div>
  );
});

function escapePreview(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

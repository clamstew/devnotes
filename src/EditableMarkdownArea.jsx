import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import styled from "@emotion/styled";
import TextareaAutosize from "react-textarea-autosize";
import { toggleTaskCheckbox } from "./markdownUtils";
import { useChecklistDrag } from "./checklistDragContext";
import {
  COARSE_POINTER,
  MIN_IOS_INPUT_FONT_PX,
  restoreViewportAfterKeyboard,
  scheduleFocusScroll,
  scrollElementIntoVisualViewport
} from "./mobileUi";

const EditModeTextArea = styled(TextareaAutosize)({
  background: "var(--nb-input)",
  fontFamily: "var(--nb-mono)",
  color: "var(--nb-text)",
  resize: "none",
  border: "1px solid var(--nb-border-strong)",
  borderRadius: "var(--nb-radius-sm)",
  padding: 12,
  width: "100%",
  boxSizing: "border-box",
  /* >= 16px prevents iOS Safari focus auto-zoom. */
  fontSize: MIN_IOS_INPUT_FONT_PX,
  lineHeight: 1.5,
  outline: "none",
  boxShadow: "var(--nb-focus)"
});

const MarkdownViewerWrapper = styled.div({
  cursor: "text",
  borderRadius: "var(--nb-radius-sm)",
  padding: "0.15rem 0.1rem",
  minHeight: 28,
  transition: "background 120ms ease",
  ":hover": {
    background: "var(--nb-accent-soft)"
  },
  [COARSE_POINTER]: {
    minHeight: 44
  }
});

const NoContentPrompt = styled.div({
  backgroundColor: "var(--nb-markdown-empty)",
  padding: "0.55rem 0.75rem",
  borderRadius: "var(--nb-radius-sm)",
  color: "var(--nb-text-faint)",
  textAlign: "center",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: 12,
  border: "1px dashed var(--nb-border)",
  transition: "border-color 120ms ease, color 120ms ease",
  touchAction: "manipulation",
  ":hover": {
    borderColor: "var(--nb-border-strong)",
    color: "var(--nb-text-muted)"
  },
  [COARSE_POINTER]: {
    minHeight: 44,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 14,
    padding: "0.75rem 0.85rem"
  }
});

function isInteractiveTarget(target) {
  return Boolean(
    target?.closest?.(
      'input[type="checkbox"], .nb-checklist-checkbox, .nb-checklist-handle'
    )
  );
}

function countTaskItems(markdown) {
  if (!markdown) return 0;
  return (markdown.match(/^\s*(?:[-*+]|\d+\.)\s+\[[ xX]\]\s/gm) || []).length;
}

function listChecklistItems(root) {
  if (!root) return [];
  return Array.from(root.querySelectorAll("[data-checklist-item]"));
}

export const EditableMarkdownArea = forwardRef(function EditableMarkdownArea(
  {
    markdown,
    onChange,
    placeholder = "Click to add markdown text",
    sectionId
  },
  ref
) {
  const [viewMarkdownMode, setViewMarkdown] = useState(true);
  const [draft, setDraft] = useState(markdown ?? "");
  const textareaRef = useRef(null);
  const editorRef = useRef(null);
  const viewerRef = useRef(null);
  const draftRef = useRef(draft);
  const markdownRef = useRef(markdown);
  const onChangeRef = useRef(onChange);
  const skipNextBlurCommit = useRef(false);
  const checklistDrag = useChecklistDrag();

  draftRef.current = draft;
  markdownRef.current = markdown;
  onChangeRef.current = onChange;

  useEffect(() => {
    setDraft(markdown ?? "");
  }, [markdown]);

  function focusTextareaAtEnd() {
    const node = textareaRef.current;
    if (!node) return;
    const length = node.value.length;
    node.focus({ preventScroll: true });
    node.setSelectionRange(length, length);
    node.scrollTop = node.scrollHeight;
    scheduleFocusScroll(node);
  }

  useEffect(() => {
    if (!viewMarkdownMode && textareaRef.current) {
      focusTextareaAtEnd();
    }
  }, [viewMarkdownMode]);

  // Keep the focused editor visible while the iOS keyboard animates
  // (visualViewport height/offset changes).
  useEffect(() => {
    if (viewMarkdownMode) return undefined;
    const vv = window.visualViewport;
    if (!vv) return undefined;

    function handleViewportChange() {
      const node = textareaRef.current;
      if (!node || document.activeElement !== node) return;
      scrollElementIntoVisualViewport(node, { behavior: "auto" });
    }

    vv.addEventListener("resize", handleViewportChange);
    vv.addEventListener("scroll", handleViewportChange);
    return () => {
      vv.removeEventListener("resize", handleViewportChange);
      vv.removeEventListener("scroll", handleViewportChange);
    };
  }, [viewMarkdownMode]);

  useImperativeHandle(ref, () => ({
    enterEditMode(nextMarkdown) {
      if (typeof nextMarkdown === "string") {
        setDraft(nextMarkdown);
      }
      setViewMarkdown(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(focusTextareaAtEnd);
      });
    }
  }));

  // Commit draft before leaving edit mode on outside tap/click.
  // Capture-phase pointerdown covers mouse + touch on iOS; committing here
  // avoids unmounting the textarea before blur can persist edits.
  useEffect(() => {
    if (viewMarkdownMode) return undefined;

    function commitIfNeeded(nextValue = draftRef.current) {
      if ((markdownRef.current ?? "") !== nextValue) {
        onChangeRef.current?.(nextValue);
      }
    }

    function handlePointerDown(event) {
      if (editorRef.current && !editorRef.current.contains(event.target)) {
        skipNextBlurCommit.current = true;
        commitIfNeeded();
        setViewMarkdown(true);
        // Defer until after keyboard dismissal settles.
        window.setTimeout(() => restoreViewportAfterKeyboard(), 50);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, [viewMarkdownMode]);

  const dragState = checklistDrag?.dragState;

  // Stamp stable DOM indices after paint. A render-time counter is unsafe under
  // React StrictMode because custom `li` renderers can be invoked twice.
  useLayoutEffect(() => {
    const root = viewerRef.current;
    if (!root || !viewMarkdownMode) return;

    const items = listChecklistItems(root);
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
  }, [markdown, dragState, sectionId, viewMarkdownMode]);

  function commitDraft(nextValue = draft) {
    if ((markdown ?? "") !== nextValue) {
      onChange?.(nextValue);
    }
  }

  function enterEditMode(event) {
    if (isInteractiveTarget(event?.target)) {
      return;
    }
    setViewMarkdown(false);
  }

  function handleTaskToggle(checkboxNode) {
    const root = viewerRef.current;
    if (!root || !checkboxNode) return;
    const checkboxes = root.querySelectorAll('input[type="checkbox"]');
    const index = Array.from(checkboxes).indexOf(checkboxNode);
    if (index < 0) return;

    const next = toggleTaskCheckbox(markdown ?? "", index);
    if (next !== markdown) {
      onChange?.(next);
    }
  }

  function beginChecklistDrag(event) {
    if (!checklistDrag || sectionId == null) return;
    event.preventDefault();
    event.stopPropagation();

    const item = event.currentTarget.closest("[data-checklist-item]");
    const root = viewerRef.current;
    const taskIndex = listChecklistItems(root).indexOf(item);
    if (taskIndex < 0) return;

    const preview =
      item?.querySelector(".nb-checklist-body")?.textContent?.trim() ||
      "Checklist item";

    checklistDrag.startDrag(sectionId, taskIndex, preview);
  }

  if (viewMarkdownMode && (markdown === undefined || markdown === "")) {
    return (
      <NoContentPrompt
        data-checklist-drop-zone=""
        data-section-id={sectionId}
        data-drop-index="0"
        onClick={() => setViewMarkdown(false)}
        className={
          dragState?.overSectionId === sectionId
            ? "nb-checklist-drop-active"
            : undefined
        }
      >
        {placeholder}
      </NoContentPrompt>
    );
  }

  if (viewMarkdownMode) {
    const taskCount = countTaskItems(markdown);

    return (
      <MarkdownViewerWrapper
        ref={viewerRef}
        className="nb-markdown"
        onClick={enterEditMode}
        data-checklist-drop-zone=""
        data-section-id={sectionId}
        data-drop-index={String(taskCount)}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            li: ({ children, className, ...props }) => {
              const isTask = Boolean(
                className && String(className).includes("task-list-item")
              );

              if (!isTask) {
                return (
                  <li className={className} {...props}>
                    {children}
                  </li>
                );
              }

              return (
                <li
                  className={[className, "nb-checklist-item"]
                    .filter(Boolean)
                    .join(" ")}
                  data-checklist-item=""
                  data-section-id={sectionId}
                  {...props}
                >
                  <button
                    type="button"
                    className="nb-checklist-handle"
                    aria-label="Drag checklist item"
                    title="Drag to reorder"
                    onClick={(event) => event.stopPropagation()}
                    onPointerDown={(event) => {
                      if (event.button !== 0) return;
                      beginChecklistDrag(event);
                    }}
                  >
                    <span aria-hidden="true">⠿</span>
                  </button>
                  <span className="nb-checklist-body">{children}</span>
                </li>
              );
            },
            input: ({ node, ...props }) => {
              if (props.type === "checkbox") {
                return (
                  <span className="nb-checklist-checkbox">
                    <input
                      {...props}
                      disabled={false}
                      onClick={(event) => event.stopPropagation()}
                      onChange={(event) => {
                        event.stopPropagation();
                        handleTaskToggle(event.currentTarget);
                      }}
                    />
                  </span>
                );
              }
              return <input {...props} />;
            }
          }}
        >
          {markdown}
        </ReactMarkdown>
      </MarkdownViewerWrapper>
    );
  }

  return (
    <div ref={editorRef}>
      <EditModeTextArea
        ref={textareaRef}
        value={draft}
        aria-label="Edit markdown"
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            skipNextBlurCommit.current = true;
            setDraft(markdown ?? "");
            setViewMarkdown(true);
          }
        }}
        onBlur={() => {
          if (skipNextBlurCommit.current) {
            skipNextBlurCommit.current = false;
            window.setTimeout(() => restoreViewportAfterKeyboard(), 50);
            return;
          }
          commitDraft();
          setViewMarkdown(true);
          window.setTimeout(() => restoreViewportAfterKeyboard(), 50);
        }}
      />
    </div>
  );
});

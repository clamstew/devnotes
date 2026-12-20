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
import { appendChecklistItem, toggleTaskCheckbox } from "./markdownUtils";
import { applyMarkdownAction } from "./markdownToolbar";
import { MarkdownToolbar } from "./MarkdownToolbar";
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
  const viewMarkdownModeRef = useRef(viewMarkdownMode);
  const sectionIdRef = useRef(sectionId);
  const skipNextBlurCommit = useRef(false);
  // Absorb the trailing touch click / blur that follows a quick-add gesture
  // after another section's editor closes and the layout shifts.
  const suppressOutsideCloseUntilRef = useRef(0);
  // Prevent the synthesized click (often on the previous section's markdown
  // after layout shift) from immediately re-entering edit mode.
  const suppressEnterEditUntilRef = useRef(0);
  // Restore selection after a toolbar action updates the controlled value.
  const pendingSelectionRef = useRef(null);
  const checklistDrag = useChecklistDrag();

  draftRef.current = draft;
  markdownRef.current = markdown;
  onChangeRef.current = onChange;
  viewMarkdownModeRef.current = viewMarkdownMode;
  sectionIdRef.current = sectionId;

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

  useLayoutEffect(() => {
    const pending = pendingSelectionRef.current;
    const node = textareaRef.current;
    if (!pending || !node) return;
    pendingSelectionRef.current = null;
    node.focus({ preventScroll: true });
    node.setSelectionRange(pending.selectionStart, pending.selectionEnd);
  }, [draft]);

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

  function armOutsideCloseSuppression() {
    // Long enough to cover iOS/Playwright touch click synthesis after layout shift.
    suppressOutsideCloseUntilRef.current = performance.now() + 500;
  }

  function leaveEditMode() {
    suppressOutsideCloseUntilRef.current = 0;
    suppressEnterEditUntilRef.current = performance.now() + 500;
    setViewMarkdown(true);
    window.setTimeout(() => restoreViewportAfterKeyboard(), 50);
  }

  useImperativeHandle(ref, () => ({
    enterEditMode(nextMarkdown) {
      if (typeof nextMarkdown === "string") {
        setDraft(nextMarkdown);
      }
      setViewMarkdown(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(focusTextareaAtEnd);
      });
    },
    /**
     * Append a checklist line using the live draft when already editing, so
     * repeated + taps do not drop typed text or close the editor.
     */
    appendChecklistItemAndFocus() {
      const base = viewMarkdownModeRef.current
        ? (markdownRef.current ?? "")
        : draftRef.current;
      const next = appendChecklistItem(base);
      setDraft(next);
      if ((markdownRef.current ?? "") !== next) {
        onChangeRef.current?.(next);
      }
      armOutsideCloseSuppression();
      setViewMarkdown(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(focusTextareaAtEnd);
      });
    },
    commitAndClose() {
      if (viewMarkdownModeRef.current) return false;
      const value = draftRef.current;
      if ((markdownRef.current ?? "") !== value) {
        onChangeRef.current?.(value);
      }
      skipNextBlurCommit.current = true;
      leaveEditMode();
      return true;
    },
    isEditing() {
      return !viewMarkdownModeRef.current;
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

    function isSameSectionQuickAdd(target) {
      const quickAdd =
        target?.closest?.("[data-section-quick-add]") ||
        (target?.parentElement?.closest?.("[data-section-quick-add]") ?? null);
      if (!quickAdd) return false;
      return (
        quickAdd.getAttribute("data-section-quick-add") ===
        String(sectionIdRef.current ?? "")
      );
    }

    function handlePointerDown(event) {
      // Same-section + must keep the editor open so it can append in place.
      if (isSameSectionQuickAdd(event.target)) {
        return;
      }

      // Mode switcher commits via registerCommitter; skip the leave/focus
      // suppression dance so Classic does not flicker on mode changes.
      if (event.target?.closest?.("[data-editor-mode-switcher]")) {
        skipNextBlurCommit.current = true;
        commitIfNeeded();
        leaveEditMode();
        return;
      }

      const otherQuickAdd = event.target?.closest?.(
        "[data-section-quick-add]"
      );
      const isOtherSectionQuickAdd = Boolean(
        otherQuickAdd &&
          otherQuickAdd.getAttribute("data-section-quick-add") !==
            String(sectionIdRef.current ?? "")
      );

      // Suppression only absorbs ghost taps after opening — never blocks
      // closing when the user taps a different section's +.
      if (
        !isOtherSectionQuickAdd &&
        performance.now() < suppressOutsideCloseUntilRef.current
      ) {
        return;
      }

      if (editorRef.current && !editorRef.current.contains(event.target)) {
        skipNextBlurCommit.current = true;
        commitIfNeeded();
        leaveEditMode();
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
    if (performance.now() < suppressEnterEditUntilRef.current) {
      return;
    }
    if (isInteractiveTarget(event?.target)) {
      return;
    }
    setViewMarkdown(false);
  }

  function enterEditModeFromEmptyPrompt() {
    if (performance.now() < suppressEnterEditUntilRef.current) {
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

  function handleToolbarAction(action) {
    const node = textareaRef.current;
    if (!node) return;

    const next = applyMarkdownAction(action, {
      value: draftRef.current,
      selectionStart: node.selectionStart,
      selectionEnd: node.selectionEnd
    });

    pendingSelectionRef.current = {
      selectionStart: next.selectionStart,
      selectionEnd: next.selectionEnd
    };
    setDraft(next.value);
    draftRef.current = next.value;

    // Re-assert focus immediately so iOS does not dismiss the keyboard
    // between pointerdown preventDefault and the layout effect.
    node.focus({ preventScroll: true });
    node.setSelectionRange(next.selectionStart, next.selectionEnd);
  }

  if (viewMarkdownMode && (markdown === undefined || markdown === "")) {
    return (
      <NoContentPrompt
        data-checklist-drop-zone=""
        data-section-id={sectionId}
        data-drop-index="0"
        onClick={enterEditModeFromEmptyPrompt}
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

  const editorFieldId = `nb-markdown-editor-${sectionId ?? "active"}`;

  return (
    <div ref={editorRef} data-markdown-editor="">
      <MarkdownToolbar
        aria-controls={editorFieldId}
        onAction={handleToolbarAction}
      />
      <EditModeTextArea
        ref={textareaRef}
        id={editorFieldId}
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
          if (performance.now() < suppressOutsideCloseUntilRef.current) {
            // iOS/touch often blurs before the pointerdown that switches
            // sections. Defer reclaiming focus so a cross-section + can close
            // us first; only refocus if we are still editing afterward.
            window.setTimeout(() => {
              if (viewMarkdownModeRef.current) return;
              if (
                performance.now() < suppressOutsideCloseUntilRef.current &&
                textareaRef.current &&
                document.activeElement !== textareaRef.current
              ) {
                focusTextareaAtEnd();
              }
            }, 0);
            return;
          }
          commitDraft();
          leaveEditMode();
        }}
      />
    </div>
  );
});

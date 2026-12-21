import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import styled from "@emotion/styled";
import { EditorContent, ReactNodeViewRenderer, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Placeholder from "@tiptap/extension-placeholder";
import {
  editorHtmlToMarkdown,
  markdownToEditorHtml
} from "./liveMarkdownCodec";
import {
  appendTaskItemAtEnd,
  applyLiveToolbarAction,
  exitEmptyTaskItem,
  focusLastTaskItem,
  isInEmptyTaskItem
} from "./liveMarkdownCommands";
import { LiveTaskItemView } from "./LiveTaskItemView";
import { MarkdownToolbar } from "./MarkdownToolbar";
import { appendChecklistItem } from "./markdownUtils";
import {
  COARSE_POINTER,
  MIN_IOS_INPUT_FONT_PX,
  restoreViewportAfterKeyboard,
  scheduleFocusScroll
} from "./mobileUi";

const TaskItemWithHandle = TaskItem.extend({
  addNodeView() {
    return ReactNodeViewRenderer(LiveTaskItemView, {
      as: "li",
      attrs: {
        "data-type": "taskItem"
      }
    });
  },
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        if (isInEmptyTaskItem(editor)) {
          return exitEmptyTaskItem(editor);
        }
        return false;
      },
      Backspace: ({ editor }) => {
        if (isInEmptyTaskItem(editor)) {
          return exitEmptyTaskItem(editor);
        }
        return false;
      }
    };
  }
});

const Surface = styled.div({
  width: "100%",
  minHeight: 28,
  borderRadius: "var(--nb-radius-sm)",
  padding: "0.15rem 0.2rem",
  background: "transparent",
  border: "none",
  boxShadow: "none",
  [COARSE_POINTER]: {
    minHeight: 44
  },
  "& .ProseMirror": {
    outline: "none",
    border: "none",
    boxShadow: "none",
    minHeight: 28,
    fontFamily: "var(--nb-font)",
    fontSize: MIN_IOS_INPUT_FONT_PX,
    lineHeight: 1.55,
    color: "var(--nb-text)",
    caretColor: "var(--nb-accent)",
    padding: "0.1rem 0.15rem",
    borderRadius: 4,
    transition: "background 120ms ease"
  },
  "& .ProseMirror:focus": {
    outline: "none",
    boxShadow: "none",
    background: "color-mix(in srgb, var(--nb-accent-soft) 40%, transparent)"
  },
  "& .ProseMirror p.is-editor-empty:first-child::before": {
    color: "var(--nb-text-faint)",
    content: "attr(data-placeholder)",
    float: "left",
    height: 0,
    pointerEvents: "none",
    fontWeight: 600,
    fontSize: 13
  },
  "& .ProseMirror h1": {
    fontSize: 26,
    fontWeight: 700,
    letterSpacing: "-0.02em",
    lineHeight: 1.25,
    margin: "0.3rem 0 0.2rem"
  },
  "& .ProseMirror h2": {
    fontSize: 20,
    fontWeight: 700,
    letterSpacing: "-0.02em",
    lineHeight: 1.3,
    margin: "0.25rem 0 0.15rem"
  },
  "& .ProseMirror h3": {
    fontSize: 17,
    fontWeight: 650,
    lineHeight: 1.35,
    margin: "0.2rem 0 0.1rem"
  },
  "& .ProseMirror p": {
    margin: "0.15rem 0"
  },
  "& .ProseMirror blockquote": {
    margin: "0.35rem 0",
    paddingLeft: "0.85rem",
    borderLeft: "3px solid var(--nb-border-strong)",
    color: "var(--nb-text-muted)"
  },
  "& .ProseMirror pre": {
    margin: "0.35rem 0",
    padding: "0.65rem 0.75rem",
    borderRadius: "var(--nb-radius-sm)",
    background: "var(--nb-bg)",
    border: "1px solid var(--nb-border)",
    fontFamily: "var(--nb-mono)",
    fontSize: "0.9rem",
    overflow: "auto"
  },
  "& .ProseMirror ul": {
    margin: "0.35rem 0",
    paddingLeft: "1.25rem"
  },
  "& .ProseMirror ul[data-type='taskList']": {
    listStyle: "none",
    paddingLeft: 0,
    margin: "0.35rem 0"
  },
  "& .ProseMirror li.nb-live-task-item": {
    display: "flex",
    alignItems: "flex-start",
    gap: "0.15rem",
    margin: "0.2rem 0",
    padding: "0.1rem 0.15rem",
    borderRadius: "var(--nb-radius-sm)",
    border: "1px solid transparent",
    transition: "background 120ms ease, border-color 120ms ease, opacity 120ms ease"
  },
  "& .ProseMirror li.nb-checklist-item--drop-target": {
    borderColor: "var(--nb-accent)",
    background: "var(--nb-accent-soft)"
  },
  "& .ProseMirror li.nb-checklist-item--dragging": {
    opacity: 0.45
  },
  "& .ProseMirror .nb-live-task-body": {
    minWidth: 0,
    flex: 1,
    paddingTop: "0.35rem",
    lineHeight: 1.45
  },
  "& .ProseMirror .nb-live-task-body > p": {
    margin: 0
  },
  "& .ProseMirror ul[data-type='taskList'] input[type='checkbox']": {
    width: "1.15rem",
    height: "1.15rem",
    accentColor: "var(--nb-accent)",
    cursor: "pointer",
    touchAction: "manipulation"
  },
  "& .ProseMirror code": {
    fontFamily: "var(--nb-mono)",
    fontSize: "0.9em",
    padding: "0.1em 0.35em",
    borderRadius: 4,
    background: "var(--nb-markdown-empty)"
  },
  "& .ProseMirror a": {
    color: "var(--nb-accent)"
  },
  [COARSE_POINTER]: {
    "& .ProseMirror": {
      minHeight: 44,
      padding: "0.35rem 0.2rem"
    },
    "& .ProseMirror li.nb-live-task-item": {
      alignItems: "center",
      minHeight: 44,
      gap: "0.25rem"
    },
    "& .ProseMirror .nb-live-task-body": {
      paddingTop: "0.15rem"
    },
    "& .ProseMirror ul[data-type='taskList'] input[type='checkbox']": {
      width: "1.35rem",
      height: "1.35rem"
    },
    "& .ProseMirror p.is-editor-empty:first-child::before": {
      fontSize: 14
    }
  }
});

const EditorShell = styled.div({
  width: "100%",
  maxWidth: "100%"
});

export const LiveMarkdownEditor = forwardRef(function LiveMarkdownEditor(
  {
    markdown,
    onChange,
    placeholder = "Start typing — Markdown renders as you go",
    sectionId
  },
  ref
) {
  const onChangeRef = useRef(onChange);
  const markdownRef = useRef(markdown ?? "");
  const applyingExternalRef = useRef(false);
  const focusedRef = useRef(false);
  const [, setFocusedTick] = useState(0);
  const editorFieldId = `nb-live-editor-${sectionId ?? "active"}`;
  onChangeRef.current = onChange;

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: true,
        blockquote: true,
        horizontalRule: false,
        link: {
          openOnClick: false,
          autolink: true
        }
      }),
      TaskList,
      TaskItemWithHandle.configure({
        nested: false
      }),
      Placeholder.configure({
        placeholder
      })
    ],
    content: markdownToEditorHtml(markdown ?? ""),
    editorProps: {
      attributes: {
        id: editorFieldId,
        "aria-label": "Live markdown editor",
        "data-section-id": sectionId ? String(sectionId) : "",
        "data-checklist-drop-zone": "",
        spellcheck: "true"
      },
      handleDOMEvents: {
        blur: () => {
          focusedRef.current = false;
          setFocusedTick((n) => n + 1);
          window.setTimeout(() => restoreViewportAfterKeyboard(), 50);
          return false;
        },
        focus: (_view, event) => {
          focusedRef.current = true;
          setFocusedTick((n) => n + 1);
          scheduleFocusScroll(event.target);
          return false;
        }
      }
    },
    onCreate: ({ editor: current }) => {
      current.storage.notesBuild = {
        ...(current.storage.notesBuild || {}),
        sectionId
      };
    },
    onUpdate: ({ editor: current }) => {
      if (applyingExternalRef.current) return;
      const nextMarkdown = editorHtmlToMarkdown(current.getHTML());
      const previous = markdownRef.current;
      markdownRef.current = nextMarkdown;
      if (nextMarkdown !== previous) {
        onChangeRef.current?.(nextMarkdown);
      }
    }
  });

  useEffect(() => {
    if (!editor) return;
    editor.storage.notesBuild = {
      ...(editor.storage.notesBuild || {}),
      sectionId
    };
  }, [editor, sectionId]);

  useEffect(() => {
    if (!editor) return;
    if (applyingExternalRef.current) return;
    const incoming = markdown ?? "";
    if (incoming === markdownRef.current) return;

    // Avoid clobbering the caret for equivalent Markdown (trailing space /
    // empty paragraph normalization differences after a quick-add).
    const current = editorHtmlToMarkdown(editor.getHTML());
    if (incoming === current || incoming.trimEnd() === current.trimEnd()) {
      markdownRef.current = incoming;
      return;
    }

    // Never replace the document while this editor is focused — parent
    // echo from onChange would steal the caret (breaks repeated + taps).
    if (editor.isFocused || focusedRef.current) {
      markdownRef.current = incoming;
      return;
    }

    applyingExternalRef.current = true;
    editor.commands.setContent(markdownToEditorHtml(incoming), {
      emitUpdate: false
    });
    markdownRef.current = incoming;
    applyingExternalRef.current = false;
  }, [markdown, editor]);

  useLayoutEffect(() => {
    if (!editor) return undefined;
    const root = editor.view?.dom;
    if (!root) return undefined;

    function stampIndices() {
      const items = Array.from(root.querySelectorAll("[data-checklist-item]"));
      items.forEach((el, index) => {
        el.setAttribute("data-task-index", String(index));
        if (sectionId != null) {
          el.setAttribute("data-section-id", String(sectionId));
        }
      });
    }

    stampIndices();
    const observer = new MutationObserver(stampIndices);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [editor, sectionId, markdown]);

  useImperativeHandle(
    ref,
    () => ({
      enterEditMode(nextMarkdown) {
        if (!editor) return;
        if (typeof nextMarkdown === "string") {
          applyingExternalRef.current = true;
          editor.commands.setContent(markdownToEditorHtml(nextMarkdown), {
            emitUpdate: false
          });
          markdownRef.current = nextMarkdown;
          applyingExternalRef.current = false;
        }
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            focusLastTaskItem(editor);
            scheduleFocusScroll(editor.view?.dom);
          });
        });
      },
      appendChecklistItemAndFocus() {
        if (!editor) {
          const next = appendChecklistItem(markdownRef.current);
          markdownRef.current = next;
          onChangeRef.current?.(next);
          return;
        }

        focusedRef.current = true;
        applyingExternalRef.current = true;

        // Prefer in-document TipTap insert so we do not rebuild NodeViews.
        const inserted = appendTaskItemAtEnd(editor);
        if (!inserted) {
          const next = appendChecklistItem(markdownRef.current);
          editor.commands.setContent(markdownToEditorHtml(next), {
            emitUpdate: false
          });
          markdownRef.current = next;
        }

        const nextMarkdown = editorHtmlToMarkdown(editor.getHTML());
        markdownRef.current = nextMarkdown;
        applyingExternalRef.current = false;

        // Focus synchronously BEFORE notifying parent — parent re-renders from
        // onChange must not race the first keystrokes into the heading.
        focusLastTaskItem(editor);
        setFocusedTick((n) => n + 1);
        onChangeRef.current?.(nextMarkdown);

        window.setTimeout(() => {
          if (!editor.isDestroyed) focusLastTaskItem(editor);
        }, 0);
      },
      commitAndClose() {
        if (!editor) return false;
        const value = editorHtmlToMarkdown(editor.getHTML());
        markdownRef.current = value;
        if (value !== (markdown ?? "")) {
          onChangeRef.current?.(value);
        }
        editor.commands.blur();
        return true;
      },
      isEditing() {
        return Boolean(editor?.isFocused);
      }
    }),
    [editor, markdown]
  );

  const taskCount = (markdownRef.current.match(
    /^\s*(?:[-*+]|\d+\.)\s+\[[ xX]\]\s/gm
  ) || []).length;

  function handleToolbarAction(action) {
    applyLiveToolbarAction(editor, action);
  }

  const showToolbar = focusedRef.current || editor?.isFocused;

  return (
    <EditorShell data-markdown-editor="">
      {showToolbar ? (
        <MarkdownToolbar
          aria-controls={editorFieldId}
          onAction={handleToolbarAction}
        />
      ) : null}
      <Surface
        data-checklist-drop-zone=""
        data-section-id={sectionId}
        data-drop-index={String(taskCount)}
        className="nb-live-markdown"
        onPointerDown={() => {
          // Ensure toolbar appears as soon as the user engages the surface.
          if (!focusedRef.current) {
            focusedRef.current = true;
            setFocusedTick((n) => n + 1);
          }
        }}
      >
        <EditorContent editor={editor} />
      </Surface>
    </EditorShell>
  );
});

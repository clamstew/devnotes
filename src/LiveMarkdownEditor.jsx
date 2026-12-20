import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef
} from "react";
import styled from "@emotion/styled";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Placeholder from "@tiptap/extension-placeholder";
import {
  appendChecklistItemMarkdown,
  editorHtmlToMarkdown,
  markdownToEditorHtml
} from "./liveMarkdownCodec";
import {
  COARSE_POINTER,
  MIN_IOS_INPUT_FONT_PX,
  restoreViewportAfterKeyboard,
  scheduleFocusScroll
} from "./mobileUi";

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
    fontSize: 28,
    fontWeight: 700,
    letterSpacing: "-0.02em",
    lineHeight: 1.25,
    margin: "0.35rem 0 0.25rem"
  },
  "& .ProseMirror h2": {
    fontSize: 22,
    fontWeight: 700,
    letterSpacing: "-0.02em",
    lineHeight: 1.3,
    margin: "0.3rem 0 0.2rem"
  },
  "& .ProseMirror h3": {
    fontSize: 18,
    fontWeight: 650,
    lineHeight: 1.35,
    margin: "0.25rem 0 0.15rem"
  },
  "& .ProseMirror p": {
    margin: "0.2rem 0"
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
  "& .ProseMirror ul[data-type='taskList'] li": {
    display: "flex",
    alignItems: "flex-start",
    gap: "0.45rem",
    margin: "0.25rem 0"
  },
  "& .ProseMirror ul[data-type='taskList'] li > label": {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: 28,
    height: 28,
    marginTop: 2,
    touchAction: "manipulation"
  },
  "& .ProseMirror ul[data-type='taskList'] li > div": {
    minWidth: 0,
    flex: 1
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
    "& .ProseMirror ul[data-type='taskList'] li": {
      alignItems: "center",
      minHeight: 44
    },
    "& .ProseMirror ul[data-type='taskList'] li > label": {
      width: 44,
      height: 44,
      minWidth: 44,
      minHeight: 44,
      marginTop: 0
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

function focusLastTaskItem(editor) {
  if (!editor) return;

  let selectionPos = null;
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === "taskItem") {
      // Place the caret inside the task item's text content.
      selectionPos = pos + node.nodeSize - 2;
    }
  });

  if (selectionPos != null && selectionPos >= 0) {
    editor.chain().setTextSelection(selectionPos).focus().run();
  } else {
    editor.commands.focus("end");
  }

  const viewDom = editor.view?.dom;
  if (viewDom) scheduleFocusScroll(viewDom);
}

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
  onChangeRef.current = onChange;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
        link: {
          openOnClick: false,
          autolink: true
        }
      }),
      TaskList,
      TaskItem.configure({
        nested: false
      }),
      Placeholder.configure({
        placeholder
      })
    ],
    content: markdownToEditorHtml(markdown ?? ""),
    editorProps: {
      attributes: {
        "aria-label": "Live markdown editor",
        "data-section-id": sectionId ? String(sectionId) : "",
        "data-checklist-drop-zone": "",
        spellcheck: "true"
      },
      handleDOMEvents: {
        blur: () => {
          window.setTimeout(() => restoreViewportAfterKeyboard(), 50);
          return false;
        },
        focus: (_view, event) => {
          scheduleFocusScroll(event.target);
          return false;
        }
      }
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
    const incoming = markdown ?? "";
    if (incoming === markdownRef.current) return;

    const current = editorHtmlToMarkdown(editor.getHTML());
    if (incoming === current) {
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

  useImperativeHandle(ref, () => ({
    enterEditMode(nextMarkdown) {
      const source =
        typeof nextMarkdown === "string"
          ? nextMarkdown
          : appendChecklistItemMarkdown(markdownRef.current);
      markdownRef.current = source;
      if (!editor) return;

      applyingExternalRef.current = true;
      editor.commands.setContent(markdownToEditorHtml(source), {
        emitUpdate: false
      });
      applyingExternalRef.current = false;

      // Prefer TipTap's native task insert when the last line is an empty
      // checklist draft, so the caret lands in the task — not a trailing <p>.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => focusLastTaskItem(editor));
      });
    }
  }));

  const taskCount = (markdownRef.current.match(
    /^\s*(?:[-*+]|\d+\.)\s+\[[ xX]\]\s/gm
  ) || []).length;

  return (
    <Surface
      data-checklist-drop-zone=""
      data-section-id={sectionId}
      data-drop-index={String(taskCount)}
      className="nb-live-markdown"
    >
      <EditorContent editor={editor} />
    </Surface>
  );
});

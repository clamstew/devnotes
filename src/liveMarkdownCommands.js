import { TOOLBAR_ACTIONS } from "./markdownToolbar";

/**
 * Apply a MarkdownToolbar action to a TipTap editor without dropping focus.
 */
export function applyLiveToolbarAction(editor, action) {
  if (!editor) return false;

  switch (action) {
    case TOOLBAR_ACTIONS.bold:
      return editor.chain().focus().toggleBold().run();
    case TOOLBAR_ACTIONS.italic:
      return editor.chain().focus().toggleItalic().run();
    case TOOLBAR_ACTIONS.code:
      return editor.chain().focus().toggleCode().run();
    case TOOLBAR_ACTIONS.heading:
      return editor.chain().focus().toggleHeading({ level: 2 }).run();
    case TOOLBAR_ACTIONS.bullet:
      return editor.chain().focus().toggleBulletList().run();
    case TOOLBAR_ACTIONS.checklist:
      return editor.chain().focus().toggleTaskList().run();
    case TOOLBAR_ACTIONS.link: {
      const previous = editor.getAttributes("link").href;
      if (previous) {
        return editor.chain().focus().unsetLink().run();
      }
      // Mirror Classic: insert a link shell and leave the URL selected via
      // TipTap's setLink with a placeholder href the user can overwrite.
      const { from, to, empty } = editor.state.selection;
      if (empty) {
        return editor
          .chain()
          .focus()
          .insertContent("text")
          .setTextSelection({ from, to: from + 4 })
          .setLink({ href: "url" })
          .run();
      }
      return editor.chain().focus().setLink({ href: "url" }).run();
    }
    default:
      return false;
  }
}

/**
 * True when the caret is inside an empty task item.
 */
export function isInEmptyTaskItem(editor) {
  if (!editor) return false;
  const { $from } = editor.state.selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const node = $from.node(depth);
    if (node.type.name === "taskItem") {
      return node.textContent.trim() === "";
    }
  }
  return false;
}

/**
 * Exit an empty task item into a following paragraph (or lift out of the list).
 */
export function exitEmptyTaskItem(editor) {
  if (!editor || !isInEmptyTaskItem(editor)) return false;

  // Prefer splitting out of the list into a clean paragraph.
  return editor
    .chain()
    .focus()
    .liftListItem("taskItem")
    .run();
}

/**
 * Append an unchecked task item at the end of the document and focus it.
 */
export function appendTaskItemAtEnd(editor) {
  if (!editor) return false;

  const end = editor.state.doc.content.size;
  const insertion = {
    type: "taskList",
    content: [
      {
        type: "taskItem",
        attrs: { checked: false },
        content: [{ type: "paragraph" }]
      }
    ]
  };

  // If the doc already ends with a taskList, append into that list instead of
  // nesting a second list after it.
  const lastChild = editor.state.doc.lastChild;
  if (lastChild?.type?.name === "taskList") {
    const insertPos = end - 1;
    return editor
      .chain()
      .insertContentAt(insertPos, {
        type: "taskItem",
        attrs: { checked: false },
        content: [{ type: "paragraph" }]
      })
      .focus()
      .run();
  }

  // If last child is an empty paragraph after a taskList, insert before it.
  if (
    lastChild?.type?.name === "paragraph" &&
    lastChild.content.size === 0 &&
    editor.state.doc.childCount >= 2
  ) {
    const prev = editor.state.doc.child(editor.state.doc.childCount - 2);
    if (prev?.type?.name === "taskList") {
      const insertPos = end - lastChild.nodeSize - 1;
      return editor
        .chain()
        .insertContentAt(insertPos, {
          type: "taskItem",
          attrs: { checked: false },
          content: [{ type: "paragraph" }]
        })
        .focus()
        .run();
    }
  }

  return editor.chain().focus("end").insertContent(insertion).focus().run();
}

export function focusLastTaskItem(editor) {
  if (!editor?.view) return;

  const { state, view } = editor;
  let targetPos = null;

  state.doc.descendants((node, pos) => {
    if (node.type.name !== "taskItem") return;
    // Place caret at the end of the task item's inner textblock.
    node.forEach((child, offset) => {
      if (child.isTextblock) {
        // pos = taskItem start; +1 enters taskItem; +offset reaches child;
        // +1 enters textblock; +content.size is end of textblock content.
        targetPos = pos + 1 + offset + 1 + child.content.size;
      }
    });
  });

  if (targetPos == null) {
    editor.commands.focus("end");
    view.focus();
    return;
  }

  const clamped = Math.max(1, Math.min(targetPos, state.doc.content.size));
  editor.chain().setTextSelection(clamped).focus().run();
  view.focus();
}

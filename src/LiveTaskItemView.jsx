import { useLayoutEffect, useRef } from "react";
import { NodeViewContent, NodeViewWrapper } from "@tiptap/react";
import { useChecklistDrag } from "./checklistDragContext";

/**
 * TipTap NodeView for task items: touch-friendly ⠿ drag handle + checkbox +
 * editable content, wired into the shared checklist drag context so items can
 * reorder within and across sections.
 */
export function LiveTaskItemView({
  node,
  updateAttributes,
  editor,
  selected
}) {
  const checklistDrag = useChecklistDrag();
  const rowRef = useRef(null);
  const sectionId = editor?.storage?.notesBuild?.sectionId ?? null;

  useLayoutEffect(() => {
    const root = editor?.view?.dom;
    if (!root) return;
    const items = Array.from(root.querySelectorAll("[data-checklist-item]"));
    const dragState = checklistDrag?.dragState;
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
  }, [checklistDrag?.dragState, editor, sectionId, node.attrs.checked, selected]);

  function beginDrag(event) {
    if (!checklistDrag || sectionId == null) return;
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();

    const root = editor?.view?.dom;
    const item = event.currentTarget.closest("[data-checklist-item]");
    if (!root || !item) return;
    const items = Array.from(root.querySelectorAll("[data-checklist-item]"));
    const taskIndex = items.indexOf(item);
    if (taskIndex < 0) return;

    const preview =
      item.querySelector(".nb-live-task-body")?.textContent?.trim() ||
      "Checklist item";
    checklistDrag.startDrag(sectionId, taskIndex, preview);
  }

  return (
    <NodeViewWrapper
      as="li"
      ref={rowRef}
      className="nb-checklist-item nb-live-task-item"
      data-checklist-item=""
      data-section-id={sectionId ?? undefined}
      data-checked={node.attrs.checked ? "true" : "false"}
      data-type="taskItem"
    >
      <button
        type="button"
        className="nb-checklist-handle"
        aria-label="Drag checklist item"
        title="Drag to reorder"
        contentEditable={false}
        draggable={false}
        onPointerDown={beginDrag}
        onClick={(event) => event.preventDefault()}
      >
        <span aria-hidden="true">⠿</span>
      </button>
      <span className="nb-checklist-checkbox" contentEditable={false}>
        <input
          type="checkbox"
          checked={Boolean(node.attrs.checked)}
          aria-label="Toggle checklist item"
          onChange={() =>
            updateAttributes({ checked: !node.attrs.checked })
          }
        />
      </span>
      <NodeViewContent className="nb-live-task-body" as="div" />
    </NodeViewWrapper>
  );
}

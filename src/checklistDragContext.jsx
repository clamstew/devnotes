import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

const ChecklistDragContext = createContext(null);

/**
 * Coordinates pointer-based checklist item dragging within and across
 * section markdown editors. Section reordering stays on @hello-pangea/dnd.
 */
export function ChecklistDragProvider({ children, onReorder, onMove }) {
  const [dragState, setDragState] = useState(null);
  const dragStateRef = useRef(null);
  const onReorderRef = useRef(onReorder);
  const onMoveRef = useRef(onMove);

  dragStateRef.current = dragState;
  onReorderRef.current = onReorder;
  onMoveRef.current = onMove;

  const cancelDrag = useCallback(() => {
    setDragState(null);
  }, []);

  const startDrag = useCallback((fromSectionId, fromIndex, previewText) => {
    setDragState({
      fromSectionId,
      fromIndex,
      previewText: previewText ?? "",
      overSectionId: fromSectionId,
      overIndex: fromIndex
    });
  }, []);

  const setHover = useCallback((overSectionId, overIndex) => {
    setDragState((current) => {
      if (!current) return current;
      if (
        current.overSectionId === overSectionId &&
        current.overIndex === overIndex
      ) {
        return current;
      }
      return { ...current, overSectionId, overIndex };
    });
  }, []);

  const commitDrag = useCallback(() => {
    const current = dragStateRef.current;
    if (!current || current.overSectionId == null || current.overIndex == null) {
      setDragState(null);
      return;
    }

    const {
      fromSectionId,
      fromIndex,
      overSectionId,
      overIndex
    } = current;

    if (fromSectionId === overSectionId) {
      if (fromIndex !== overIndex) {
        onReorderRef.current?.(fromSectionId, fromIndex, overIndex);
      }
    } else {
      onMoveRef.current?.(fromSectionId, overSectionId, fromIndex, overIndex);
    }

    setDragState(null);
  }, []);

  useEffect(() => {
    if (!dragState) return undefined;

    const previousUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = "none";

    function handlePointerUp() {
      commitDrag();
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        cancelDrag();
      }
    }

    function handlePointerMove(event) {
      const el = document.elementFromPoint(event.clientX, event.clientY);
      if (!el) return;

      const item = el.closest("[data-checklist-item]");
      if (item) {
        const sectionId = item.getAttribute("data-section-id");
        const index = Number(item.getAttribute("data-task-index"));
        if (sectionId && Number.isFinite(index)) {
          setHover(sectionId, index);
          return;
        }
      }

      const zone = el.closest("[data-checklist-drop-zone]");
      if (zone) {
        const sectionId = zone.getAttribute("data-section-id");
        const indexAttr = zone.getAttribute("data-drop-index");
        const index =
          indexAttr == null || indexAttr === ""
            ? Number.POSITIVE_INFINITY
            : Number(indexAttr);
        if (sectionId && Number.isFinite(index)) {
          setHover(sectionId, index);
        }
      }
    }

    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.userSelect = previousUserSelect;
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [dragState, cancelDrag, commitDrag, setHover]);

  const value = useMemo(
    () => ({
      dragState,
      startDrag,
      setHover,
      cancelDrag,
      isDragging: Boolean(dragState)
    }),
    [dragState, startDrag, setHover, cancelDrag]
  );

  return (
    <ChecklistDragContext.Provider value={value}>
      {children}
    </ChecklistDragContext.Provider>
  );
}

export function useChecklistDrag() {
  return useContext(ChecklistDragContext);
}

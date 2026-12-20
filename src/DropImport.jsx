import { useEffect, useRef, useState } from "react";
import { useIssues } from "./useIssues";
import { useModals } from "./useModals";
import { readJsonFile } from "./exportImport";

export function DropImport() {
  const [, dispatch] = useIssues();
  const [, modalDispatch] = useModals();
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);

  useEffect(() => {
    function hasFiles(event) {
      return Array.from(event.dataTransfer?.types || []).includes("Files");
    }

    function onDragEnter(event) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current += 1;
      setDragging(true);
    }

    function onDragOver(event) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    }

    function onDragLeave(event) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setDragging(false);
    }

    async function onDrop(event) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current = 0;
      setDragging(false);

      const file = event.dataTransfer.files?.[0];
      const result = await readJsonFile(file);

      if (!result.ok) {
        modalDispatch({
          type: "SHOW_TOAST",
          payload: {
            message: result.error || "Invalid notes.build export.",
            tone: "error"
          }
        });
        return;
      }

      dispatch({
        type: "HYDRATE_WORKSPACE",
        payload: { workspace: result.workspace }
      });
      modalDispatch({
        type: "SHOW_TOAST",
        payload: {
          message: `Imported ${result.workspace.issues.length} issue tab(s) from JSON.`,
          tone: "success"
        }
      });
    }

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);

    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [dispatch, modalDispatch]);

  if (!dragging) return null;

  return (
    <div className="nb-drop-overlay" aria-live="polite">
      <div className="nb-drop-overlay__card">
        <strong>Drop notes.build JSON to restore</strong>
        <div style={{ marginTop: 8, color: "var(--nb-text-muted)" }}>
          A valid export will replace the current workspace in this browser.
        </div>
      </div>
    </div>
  );
}

import { Suspense, forwardRef, lazy, useEffect, useRef } from "react";
import styled from "@emotion/styled";
import { EDITOR_MODES } from "./editorMode";
import { useEditorMode } from "./editorModeContext";
import { EditableMarkdownArea } from "./EditableMarkdownArea";
import { InlineBlocksEditor } from "./InlineBlocksEditor";

const LiveMarkdownEditor = lazy(() =>
  import("./LiveMarkdownEditor").then((mod) => ({
    default: mod.LiveMarkdownEditor
  }))
);

const Fallback = styled.div({
  minHeight: 28,
  color: "var(--nb-text-faint)",
  fontSize: 13,
  padding: "0.35rem 0.15rem"
});

/**
 * Routes a section body to Live / Inline / Classic editors and registers a
 * committer so mode switches flush drafts before remounting.
 */
export const SectionMarkdownEditor = forwardRef(function SectionMarkdownEditor(
  props,
  ref
) {
  const { mode, registerCommitter } = useEditorMode();
  const localRef = useRef(null);

  function setRefs(node) {
    localRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }

  useEffect(() => {
    return registerCommitter(() => {
      localRef.current?.commitAndClose?.();
    });
  }, [registerCommitter, mode]);

  if (mode === EDITOR_MODES.inline) {
    return <InlineBlocksEditor ref={setRefs} {...props} />;
  }

  if (mode === EDITOR_MODES.live) {
    return (
      <Suspense fallback={<Fallback>Loading live editor…</Fallback>}>
        <LiveMarkdownEditor ref={setRefs} {...props} />
      </Suspense>
    );
  }

  return <EditableMarkdownArea ref={setRefs} {...props} />;
});

import { Suspense, forwardRef, lazy } from "react";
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
 * Routes a section body to Classic / Inline Blocks / Live Markdown editors
 * based on the persisted editor-mode preference.
 */
export const SectionMarkdownEditor = forwardRef(function SectionMarkdownEditor(
  props,
  ref
) {
  const { mode } = useEditorMode();

  if (mode === EDITOR_MODES.inline) {
    return <InlineBlocksEditor ref={ref} {...props} />;
  }

  if (mode === EDITOR_MODES.live) {
    return (
      <Suspense fallback={<Fallback>Loading live editor…</Fallback>}>
        <LiveMarkdownEditor ref={ref} {...props} />
      </Suspense>
    );
  }

  return <EditableMarkdownArea ref={ref} {...props} />;
});

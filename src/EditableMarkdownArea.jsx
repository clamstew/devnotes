import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import styled from "@emotion/styled";
import TextareaAutosize from "react-textarea-autosize";
import { toggleTaskCheckbox } from "./markdownUtils";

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
  fontSize: 15,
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
  ":hover": {
    borderColor: "var(--nb-border-strong)",
    color: "var(--nb-text-muted)"
  }
});

export function EditableMarkdownArea({
  markdown,
  onChange,
  placeholder = "Click to add markdown text"
}) {
  const [viewMarkdownMode, setViewMarkdown] = useState(true);
  const [draft, setDraft] = useState(markdown ?? "");
  const textareaRef = useRef(null);
  const editorRef = useRef(null);
  const viewerRef = useRef(null);
  const draftRef = useRef(draft);
  const markdownRef = useRef(markdown);
  const onChangeRef = useRef(onChange);
  const skipNextBlurCommit = useRef(false);

  draftRef.current = draft;
  markdownRef.current = markdown;
  onChangeRef.current = onChange;

  useEffect(() => {
    setDraft(markdown ?? "");
  }, [markdown]);

  useEffect(() => {
    if (!viewMarkdownMode && textareaRef.current) {
      textareaRef.current.focus();
      const length = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(length, length);
    }
  }, [viewMarkdownMode]);

  // Commit draft before leaving edit mode on outside click.
  // A capture-phase mousedown that only toggles view mode would unmount the
  // textarea before blur can run, dropping unsaved edits.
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
      }
    }

    document.addEventListener("mousedown", handlePointerDown, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown, true);
    };
  }, [viewMarkdownMode]);

  function commitDraft(nextValue = draft) {
    if ((markdown ?? "") !== nextValue) {
      onChange?.(nextValue);
    }
  }

  function enterEditMode(event) {
    if (event?.target?.closest?.('input[type="checkbox"]')) {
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

  if (viewMarkdownMode && (markdown === undefined || markdown === "")) {
    return (
      <NoContentPrompt onClick={() => setViewMarkdown(false)}>
        {placeholder}
      </NoContentPrompt>
    );
  }

  if (viewMarkdownMode) {
    return (
      <MarkdownViewerWrapper
        ref={viewerRef}
        className="nb-markdown"
        onClick={enterEditMode}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            input: ({ node, ...props }) => {
              if (props.type === "checkbox") {
                return (
                  <input
                    {...props}
                    disabled={false}
                    onClick={(event) => event.stopPropagation()}
                    onChange={(event) => {
                      event.stopPropagation();
                      handleTaskToggle(event.currentTarget);
                    }}
                  />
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
            return;
          }
          commitDraft();
          setViewMarkdown(true);
        }}
      />
    </div>
  );
}

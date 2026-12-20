import styled from "@emotion/styled";
import {
  FiBold,
  FiCheckSquare,
  FiCode,
  FiItalic,
  FiLink,
  FiList
} from "react-icons/fi";
import { TOOLBAR_ACTIONS } from "./markdownToolbar";
import { COARSE_POINTER, coarseMinTapTarget } from "./mobileUi";

const ToolbarRoot = styled.div({
  display: "flex",
  alignItems: "center",
  gap: 2,
  marginBottom: 6,
  padding: "2px",
  borderRadius: "var(--nb-radius-sm)",
  border: "1px solid var(--nb-border)",
  background: "var(--nb-bg-elevated)",
  // Keep the bar on one row; scroll horizontally on narrow viewports
  // without growing the page width.
  overflowX: "auto",
  overflowY: "hidden",
  WebkitOverflowScrolling: "touch",
  overscrollBehaviorX: "contain",
  scrollbarWidth: "thin",
  maxWidth: "100%",
  [COARSE_POINTER]: {
    gap: 0,
    padding: 2
  }
});

const ToolbarButton = styled.button({
  flex: "0 0 auto",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 30,
  height: 28,
  margin: 0,
  padding: 0,
  border: "1px solid transparent",
  borderRadius: "var(--nb-radius-sm)",
  background: "transparent",
  color: "var(--nb-text-muted)",
  fontSize: 13,
  fontWeight: 700,
  fontFamily: "var(--nb-font)",
  lineHeight: 1,
  cursor: "pointer",
  touchAction: "manipulation",
  transition:
    "background 120ms ease, border-color 120ms ease, color 120ms ease",
  ":hover": {
    background: "var(--nb-accent-soft)",
    borderColor: "var(--nb-border)",
    color: "var(--nb-text)"
  },
  ":active": {
    background: "var(--nb-surface-hover)"
  },
  ":focus-visible": {
    outline: "none",
    boxShadow: "var(--nb-focus)"
  },
  ...coarseMinTapTarget(44),
  [COARSE_POINTER]: {
    width: 44,
    height: 44,
    minWidth: 44,
    minHeight: 44,
    fontSize: 15
  }
});

const HeadingGlyph = styled.span({
  fontSize: 12,
  fontWeight: 800,
  letterSpacing: "-0.02em",
  [COARSE_POINTER]: {
    fontSize: 14
  }
});

const ACTIONS = [
  {
    id: TOOLBAR_ACTIONS.heading,
    label: "Heading",
    title: "Heading",
    icon: <HeadingGlyph aria-hidden="true">H</HeadingGlyph>
  },
  {
    id: TOOLBAR_ACTIONS.bold,
    label: "Bold",
    title: "Bold",
    icon: <FiBold size={15} aria-hidden="true" />
  },
  {
    id: TOOLBAR_ACTIONS.italic,
    label: "Italic",
    title: "Italic",
    icon: <FiItalic size={15} aria-hidden="true" />
  },
  {
    id: TOOLBAR_ACTIONS.code,
    label: "Inline code",
    title: "Inline code",
    icon: <FiCode size={15} aria-hidden="true" />
  },
  {
    id: TOOLBAR_ACTIONS.link,
    label: "Link",
    title: "Link",
    icon: <FiLink size={15} aria-hidden="true" />
  },
  {
    id: TOOLBAR_ACTIONS.bullet,
    label: "Bullet list",
    title: "Bullet list",
    icon: <FiList size={15} aria-hidden="true" />
  },
  {
    id: TOOLBAR_ACTIONS.checklist,
    label: "Checklist",
    title: "Checklist",
    icon: <FiCheckSquare size={15} aria-hidden="true" />
  }
];

/**
 * Keep the textarea focused on iOS/desktop: preventDefault on pointer/mouse
 * down so the button never steals focus, then apply the action on click.
 */
function preserveEditorFocus(event) {
  // Ignore non-primary mouse buttons; still block default focus loss.
  if (typeof event.button === "number" && event.button !== 0) return;
  event.preventDefault();
}

export function MarkdownToolbar({ onAction, "aria-controls": ariaControls }) {
  return (
    <ToolbarRoot
      role="toolbar"
      aria-label="Markdown formatting"
      data-markdown-toolbar=""
    >
      {ACTIONS.map((action) => (
        <ToolbarButton
          key={action.id}
          type="button"
          aria-label={action.label}
          title={action.title}
          data-toolbar-action={action.id}
          aria-controls={ariaControls}
          onMouseDown={preserveEditorFocus}
          onPointerDown={preserveEditorFocus}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onAction?.(action.id);
          }}
        >
          {action.icon}
        </ToolbarButton>
      ))}
    </ToolbarRoot>
  );
}

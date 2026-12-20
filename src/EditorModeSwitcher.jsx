import styled from "@emotion/styled";
import { EDITOR_MODE_OPTIONS } from "./editorMode";
import { useEditorMode } from "./editorModeContext";
import { COARSE_POINTER } from "./mobileUi";

const Bar = styled.div({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
  margin: "0 10px 14px",
  flexWrap: "wrap"
});

const Label = styled.span({
  color: "var(--nb-text-muted)",
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  userSelect: "none",
  "@media (max-width: 720px)": {
    width: "100%",
    textAlign: "center",
    marginBottom: 2
  }
});

const PillGroup = styled.div({
  display: "inline-flex",
  alignItems: "center",
  padding: 3,
  gap: 2,
  borderRadius: 999,
  border: "1px solid var(--nb-border)",
  background: "var(--nb-surface)",
  boxShadow: "var(--nb-shadow)",
  maxWidth: "100%",
  overflowX: "auto",
  [COARSE_POINTER]: {
    padding: 4,
    gap: 4
  }
});

const Pill = styled.button(
  {
    appearance: "none",
    border: "1px solid transparent",
    cursor: "pointer",
    touchAction: "manipulation",
    borderRadius: 999,
    padding: "6px 12px",
    fontSize: 13,
    fontWeight: 600,
    lineHeight: 1.2,
    whiteSpace: "nowrap",
    transition:
      "background 120ms ease, color 120ms ease, border-color 120ms ease, box-shadow 120ms ease",
    ":focus-visible": {
      outline: "none",
      boxShadow: "var(--nb-focus)"
    },
    [COARSE_POINTER]: {
      minHeight: 44,
      padding: "10px 14px",
      fontSize: 14
    }
  },
  ({ $active }) =>
    $active
      ? {
          color: "var(--nb-text)",
          background: "var(--nb-bg-elevated)",
          borderColor: "var(--nb-border-strong)",
          boxShadow: "var(--nb-focus)",
          ":hover": {
            color: "var(--nb-text)",
            background: "var(--nb-bg-elevated)"
          }
        }
      : {
          color: "var(--nb-text-muted)",
          background: "transparent",
          boxShadow: "none",
          ":hover": {
            color: "var(--nb-text)",
            background: "var(--nb-surface-hover)"
          }
        }
);

export function EditorModeSwitcher() {
  const { mode, setMode } = useEditorMode();

  return (
    <Bar
      role="group"
      aria-label="Editor mode"
      data-editor-mode-switcher=""
    >
      <Label>Editor mode</Label>
      <PillGroup>
        {EDITOR_MODE_OPTIONS.map((option) => {
          const active = mode === option.id;
          return (
            <Pill
              key={option.id}
              type="button"
              $active={active}
              aria-pressed={active}
              title={option.description}
              onPointerDown={(event) => {
                // Prevent Classic/Live editors from treating the switcher as a
                // blur target that races with the mode remount.
                if (event.button !== 0) return;
                event.preventDefault();
              }}
              onClick={() => setMode(option.id)}
            >
              <span className="nb-mode-label-full">{option.label}</span>
              <span className="nb-mode-label-short">{option.shortLabel}</span>
            </Pill>
          );
        })}
      </PillGroup>
    </Bar>
  );
}

import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import styled from "@emotion/styled";
import { ISSUE_TEMPLATES } from "./templates";
import { COARSE_POINTER } from "./mobileUi";

const Popover = styled.div({
  position: "fixed",
  zIndex: 50,
  minWidth: 260,
  maxWidth: "min(320px, calc(100vw - 16px))",
  width: "max-content",
  padding: 8,
  background: "var(--nb-surface)",
  color: "var(--nb-text)",
  border: "1px solid var(--nb-border)",
  borderRadius: "var(--nb-radius)",
  boxShadow: "var(--nb-shadow)",
  [COARSE_POINTER]: {
    minWidth: 280
  }
});

const PopoverLabel = styled.div({
  fontSize: 11,
  fontWeight: 650,
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  color: "var(--nb-text-faint)",
  padding: "4px 8px 8px"
});

const TemplateOption = styled.button({
  display: "flex",
  alignItems: "flex-start",
  gap: 10,
  width: "100%",
  textAlign: "left",
  padding: "10px 10px",
  margin: 0,
  border: "1px solid transparent",
  borderRadius: "var(--nb-radius-sm)",
  background: "transparent",
  color: "var(--nb-text)",
  cursor: "pointer",
  touchAction: "manipulation",
  transition: "background 120ms ease, border-color 120ms ease",
  ":hover": {
    background: "var(--nb-surface-hover)",
    borderColor: "var(--nb-border)"
  },
  ":focus-visible": {
    outline: "none",
    boxShadow: "var(--nb-focus)"
  },
  [COARSE_POINTER]: {
    minHeight: 44,
    padding: "12px 12px"
  }
});

const OptionIcon = styled.span({
  fontSize: 18,
  lineHeight: 1.2,
  flexShrink: 0,
  marginTop: 1
});

const OptionText = styled.span({
  display: "flex",
  flexDirection: "column",
  gap: 2,
  minWidth: 0
});

const OptionLabel = styled.span({
  fontSize: 14,
  fontWeight: 650,
  lineHeight: 1.25
});

const OptionDescription = styled.span({
  fontSize: 12,
  color: "var(--nb-text-muted)",
  lineHeight: 1.35
});

function computePopoverStyle(anchorEl) {
  if (!anchorEl || typeof window === "undefined") {
    return { top: 8, left: 8 };
  }

  const rect = anchorEl.getBoundingClientRect();
  const margin = 8;
  const gap = 6;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const estimatedWidth = Math.min(320, viewportWidth - margin * 2);
  const estimatedHeight = 220;

  let left = rect.right - estimatedWidth;
  left = Math.min(left, viewportWidth - estimatedWidth - margin);
  left = Math.max(margin, left);

  let top = rect.bottom + gap;
  if (top + estimatedHeight > viewportHeight - margin) {
    top = Math.max(margin, rect.top - estimatedHeight - gap);
  }

  return {
    top: Math.round(top),
    left: Math.round(left),
    width: estimatedWidth
  };
}

/**
 * Lightweight portal popover to pick Classic Dev vs Agentic Build.
 * Fixed positioning avoids clipping by the horizontally scrolling tab strip.
 */
export function TemplatePicker({ open, onClose, onSelect, anchorRef }) {
  const [style, setStyle] = useState({ top: 8, left: 8 });

  useLayoutEffect(() => {
    if (!open) return undefined;

    function updatePosition() {
      setStyle(computePopoverStyle(anchorRef?.current));
    }

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, anchorRef]);

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event) {
      const target = event.target;
      if (target?.closest?.("[data-template-picker]")) return;
      if (anchorRef?.current?.contains(target)) return;
      onClose?.();
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose?.();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, anchorRef]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <Popover
      data-template-picker="true"
      role="menu"
      aria-label="Choose issue template"
      style={style}
    >
      <PopoverLabel>New issue template</PopoverLabel>
      {ISSUE_TEMPLATES.map((template) => (
        <TemplateOption
          key={template.id}
          type="button"
          role="menuitem"
          onClick={() => onSelect?.(template.id)}
        >
          <OptionIcon aria-hidden="true">{template.icon}</OptionIcon>
          <OptionText>
            <OptionLabel>{template.label}</OptionLabel>
            <OptionDescription>{template.description}</OptionDescription>
          </OptionText>
        </TemplateOption>
      ))}
    </Popover>,
    document.body
  );
}

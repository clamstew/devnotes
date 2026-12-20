import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import styled from "@emotion/styled";
import { GenericPortal } from "./portal";
import {
  COARSE_POINTER,
  MIN_IOS_INPUT_FONT_PX,
  coarseMinTapTarget,
  getVisualViewportMetrics
} from "./mobileUi";

/** Curated emoji groups for developer & agentic notes. */
export const EMOJI_GROUPS = [
  {
    id: "status",
    label: "Status / Priority",
    emojis: [
      { emoji: "🔴", keywords: ["red", "status", "priority", "blocker", "hot"] },
      { emoji: "🟠", keywords: ["orange", "status", "priority", "warn"] },
      { emoji: "🟡", keywords: ["yellow", "status", "priority", "caution"] },
      { emoji: "🟢", keywords: ["green", "status", "priority", "go", "ok"] },
      { emoji: "🔵", keywords: ["blue", "status", "priority", "info"] },
      { emoji: "🟣", keywords: ["purple", "status", "priority"] },
      { emoji: "⚪", keywords: ["white", "neutral", "status"] },
      { emoji: "⚠️", keywords: ["warning", "caution", "alert", "cleanup"] },
      { emoji: "✅", keywords: ["done", "check", "complete", "ok"] },
      { emoji: "❌", keywords: ["no", "fail", "cancel", "x", "error"] },
      { emoji: "⏳", keywords: ["waiting", "pending", "hourglass", "time"] },
      { emoji: "🔥", keywords: ["fire", "urgent", "hot", "priority"] }
    ]
  },
  {
    id: "work",
    label: "Work / Dev / Agentic",
    emojis: [
      { emoji: "🎯", keywords: ["target", "goal", "focus", "aim"] },
      { emoji: "🧠", keywords: ["brain", "think", "agent", "ai"] },
      { emoji: "🤖", keywords: ["robot", "agent", "bot", "ai", "automation"] },
      { emoji: "📝", keywords: ["notes", "memo", "write", "edit"] },
      { emoji: "📋", keywords: ["clipboard", "checklist", "todo", "list"] },
      { emoji: "🔍", keywords: ["search", "investigate", "debug", "look"] },
      { emoji: "🛠️", keywords: ["tools", "build", "fix", "wrench"] },
      { emoji: "🚀", keywords: ["ship", "launch", "deploy", "rocket"] },
      { emoji: "🧪", keywords: ["test", "lab", "experiment", "qa"] },
      { emoji: "📦", keywords: ["package", "release", "box", "bundle"] },
      { emoji: "🐛", keywords: ["bug", "defect", "issue", "fix"] },
      { emoji: "🔒", keywords: ["lock", "secure", "security", "private"] }
    ]
  },
  {
    id: "ideas",
    label: "Ideas / Comms / Misc",
    emojis: [
      { emoji: "💡", keywords: ["idea", "lightbulb", "tip", "insight"] },
      { emoji: "💬", keywords: ["chat", "comment", "message", "talk"] },
      { emoji: "📣", keywords: ["announce", "megaphone", "broadcast"] },
      { emoji: "📌", keywords: ["pin", "important", "bookmark"] },
      { emoji: "⭐", keywords: ["star", "favorite", "highlight"] },
      { emoji: "📎", keywords: ["attach", "paperclip", "link", "file"] },
      { emoji: "🧭", keywords: ["compass", "direction", "navigate"] },
      { emoji: "🗺️", keywords: ["map", "plan", "roadmap"] },
      { emoji: "🎉", keywords: ["celebrate", "party", "done", "shipped"] },
      { emoji: "👀", keywords: ["eyes", "review", "watch", "look"] }
    ]
  }
];

const VIEWPORT_PAD = 10;
const POPOVER_WIDTH = 320;
/** Preferred popover height; actual height is capped by available viewport space. */
const POPOVER_MAX_HEIGHT = 360;
const GAP_FROM_ANCHOR = 8;

/**
 * Filter curated emoji by a free-text query (emoji char or keyword).
 * Empty query returns the full grouped catalog.
 */
export function filterEmojiGroups(query, groups = EMOJI_GROUPS) {
  const normalized = (query ?? "").trim().toLowerCase();
  if (!normalized) return groups;

  return groups
    .map((group) => ({
      ...group,
      emojis: group.emojis.filter((entry) => {
        if (entry.emoji.includes(normalized)) return true;
        return entry.keywords.some((keyword) => keyword.includes(normalized));
      })
    }))
    .filter((group) => group.emojis.length > 0);
}

/**
 * Prefer a single extended grapheme (emoji) from free-form input.
 * Returns null when empty or clearly multi-character text.
 */
export function extractSingleEmoji(value) {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return null;

  const chars =
    typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
      ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(trimmed)].map(
          (part) => part.segment
        )
      : Array.from(trimmed);

  if (chars.length !== 1) return null;
  const candidate = chars[0];
  // Reject plain ASCII letters/digits/punctuation so "abc" never sneaks in.
  if (/^[a-zA-Z0-9\s.,;:!?'"()\-_/\\]+$/.test(candidate)) return null;
  return candidate;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Place the popover below the anchor when there is enough room; otherwise above.
 * Never clamps over the trigger — height shrinks to available space instead.
 * `maxHeight` is derived from viewport room only (not measured content height),
 * so clearing a search filter can grow the popover again.
 */
export function computePopoverPosition(
  anchorRect,
  metrics,
  {
    width = POPOVER_WIDTH,
    preferredMaxHeight = POPOVER_MAX_HEIGHT
  } = {}
) {
  const viewportWidth = metrics.width || window.innerWidth;
  const viewportHeight = metrics.height || window.innerHeight;
  const offsetLeft = metrics.offsetLeft || 0;
  const offsetTop = metrics.offsetTop || 0;

  const popoverWidth = Math.min(width, viewportWidth - VIEWPORT_PAD * 2);
  const spaceBelow =
    offsetTop + viewportHeight - anchorRect.bottom - VIEWPORT_PAD - GAP_FROM_ANCHOR;
  const spaceAbove =
    anchorRect.top - offsetTop - VIEWPORT_PAD - GAP_FROM_ANCHOR;

  // Prefer the side that can fit the full preferred height. When both (or
  // neither) can, pick the side with more room so mid-page anchors do not get
  // a squeezed "below" popover while ample space sits above.
  const fitsBelow = spaceBelow >= preferredMaxHeight;
  const fitsAbove = spaceAbove >= preferredMaxHeight;
  const placeBelow =
    fitsBelow === fitsAbove ? spaceBelow >= spaceAbove : fitsBelow;

  let top;
  let maxHeight;

  if (placeBelow) {
    top = anchorRect.bottom + GAP_FROM_ANCHOR;
    maxHeight = Math.min(preferredMaxHeight, Math.max(160, spaceBelow));
  } else {
    maxHeight = Math.min(preferredMaxHeight, Math.max(160, spaceAbove));
    top = anchorRect.top - GAP_FROM_ANCHOR - maxHeight;
    // Keep within the top safe edge without sliding over the anchor.
    if (top < offsetTop + VIEWPORT_PAD) {
      top = offsetTop + VIEWPORT_PAD;
      maxHeight = Math.max(160, anchorRect.top - GAP_FROM_ANCHOR - top);
    }
  }

  let left = anchorRect.left + anchorRect.width / 2 - popoverWidth / 2;
  left = clamp(
    left,
    offsetLeft + VIEWPORT_PAD,
    offsetLeft + viewportWidth - popoverWidth - VIEWPORT_PAD
  );

  return {
    top,
    left,
    width: popoverWidth,
    maxHeight,
    placement: placeBelow ? "below" : "above"
  };
}

const TriggerButton = styled.button({
  flexShrink: 0,
  width: 28,
  height: 28,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  margin: 0,
  padding: 0,
  borderRadius: "var(--nb-radius-sm)",
  border: "1px solid transparent",
  background: "transparent",
  color: "var(--nb-text)",
  fontSize: 18,
  lineHeight: 1,
  cursor: "pointer",
  touchAction: "manipulation",
  transition:
    "background 120ms ease, border-color 120ms ease, transform 120ms ease",
  ":hover": {
    background: "var(--nb-accent-soft)",
    borderColor: "var(--nb-border)"
  },
  ":focus-visible": {
    outline: "none",
    boxShadow: "var(--nb-focus)"
  },
  '[aria-expanded="true"]': {
    background: "var(--nb-accent-soft)",
    borderColor: "var(--nb-border-strong)"
  },
  ...coarseMinTapTarget(44)
});

const Backdrop = styled.div({
  position: "fixed",
  inset: 0,
  zIndex: 45,
  background: "transparent"
});

const Popover = styled.div({
  position: "fixed",
  zIndex: 46,
  display: "flex",
  flexDirection: "column",
  gap: 10,
  padding: "12px 12px 10px",
  background: "var(--nb-surface)",
  color: "var(--nb-text)",
  border: "1px solid var(--nb-border)",
  borderRadius: 12,
  boxShadow: "var(--nb-shadow)",
  fontFamily: "var(--nb-font)",
  overflow: "hidden",
  boxSizing: "border-box"
});

const SearchRow = styled.div({
  display: "flex",
  flexDirection: "column",
  gap: 8
});

const SearchInput = styled.input({
  width: "100%",
  boxSizing: "border-box",
  minHeight: 40,
  padding: "8px 10px",
  borderRadius: "var(--nb-radius-sm)",
  border: "1px solid var(--nb-border)",
  background: "var(--nb-input)",
  color: "var(--nb-text)",
  fontSize: MIN_IOS_INPUT_FONT_PX,
  outline: "none",
  "::placeholder": {
    color: "var(--nb-text-faint)"
  },
  ":focus-visible": {
    boxShadow: "var(--nb-focus)",
    borderColor: "var(--nb-border-strong)"
  },
  [COARSE_POINTER]: {
    minHeight: 44
  }
});

const CustomRow = styled.div({
  display: "flex",
  gap: 8,
  alignItems: "stretch"
});

const CustomInput = styled(SearchInput)({
  flex: 1,
  minWidth: 0,
  textAlign: "center",
  fontSize: 20
});

const UseCustomButton = styled.button({
  flexShrink: 0,
  minHeight: 40,
  padding: "0 12px",
  borderRadius: "var(--nb-radius-sm)",
  border: "1px solid var(--nb-border)",
  background: "var(--nb-accent-soft)",
  color: "var(--nb-text)",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
  touchAction: "manipulation",
  ":disabled": {
    opacity: 0.45,
    cursor: "not-allowed"
  },
  ":focus-visible": {
    outline: "none",
    boxShadow: "var(--nb-focus)"
  },
  [COARSE_POINTER]: {
    minHeight: 44,
    minWidth: 44
  }
});

const GroupsScroller = styled.div({
  overflowY: "auto",
  WebkitOverflowScrolling: "touch",
  display: "flex",
  flexDirection: "column",
  gap: 12,
  paddingRight: 2,
  minHeight: 0
});

const GroupBlock = styled.section({
  display: "flex",
  flexDirection: "column",
  gap: 6
});

const GroupLabel = styled.h4({
  margin: 0,
  fontSize: 12,
  fontWeight: 650,
  letterSpacing: "0.02em",
  textTransform: "uppercase",
  color: "var(--nb-text-muted)"
});

const EmojiGrid = styled.div({
  display: "grid",
  gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
  gap: 4,
  [COARSE_POINTER]: {
    gap: 6
  }
});

const EmojiOption = styled.button({
  width: "100%",
  aspectRatio: "1 / 1",
  minHeight: 36,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  margin: 0,
  padding: 0,
  border: "1px solid transparent",
  borderRadius: "var(--nb-radius-sm)",
  background: "transparent",
  fontSize: 22,
  lineHeight: 1,
  cursor: "pointer",
  touchAction: "manipulation",
  transition: "background 120ms ease, border-color 120ms ease",
  ":hover": {
    background: "var(--nb-surface-hover)",
    borderColor: "var(--nb-border)"
  },
  ':focus-visible, &[data-selected="true"]': {
    outline: "none",
    background: "var(--nb-accent-soft)",
    borderColor: "var(--nb-border-strong)",
    boxShadow: "var(--nb-focus)"
  },
  ...coarseMinTapTarget(44)
});

const EmptyState = styled.p({
  margin: "4px 0 0",
  fontSize: 14,
  color: "var(--nb-text-muted)",
  textAlign: "center"
});

/**
 * Accessible emoji trigger + viewport-aware popover for section icons.
 */
export function EmojiPicker({
  value,
  onChange,
  label = "Change section emoji",
  "aria-label": ariaLabel
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [custom, setCustom] = useState("");
  const [position, setPosition] = useState(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const searchRef = useRef(null);
  const titleId = useId();
  const filteredGroups = useMemo(() => filterEmojiGroups(query), [query]);
  const customEmoji = extractSingleEmoji(custom);

  function close() {
    setOpen(false);
    setQuery("");
    setCustom("");
  }

  function selectEmoji(emoji) {
    if (!emoji || emoji === value) {
      close();
      return;
    }
    onChange?.(emoji);
    close();
  }

  function handleTriggerPointerDown(event) {
    // Keep section drag / markdown focus from stealing the gesture.
    if (event.button != null && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function handleTriggerClick(event) {
    event.preventDefault();
    event.stopPropagation();
    setOpen((current) => !current);
  }

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return undefined;

    function updatePosition() {
      const anchor = triggerRef.current?.getBoundingClientRect();
      if (!anchor) return;
      const metrics = getVisualViewportMetrics(window);
      setPosition(computePopoverPosition(anchor, metrics));
    }

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.visualViewport?.addEventListener("resize", updatePosition);
    window.visualViewport?.addEventListener("scroll", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.visualViewport?.removeEventListener("resize", updatePosition);
      window.visualViewport?.removeEventListener("scroll", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    function onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => {
      searchRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  return (
    <>
      <TriggerButton
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel || label}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={label}
        onPointerDown={handleTriggerPointerDown}
        onMouseDown={handleTriggerPointerDown}
        onClick={handleTriggerClick}
      >
        <span aria-hidden="true">{value || "💡"}</span>
      </TriggerButton>

      {open ? (
        <GenericPortal>
          <Backdrop
            data-testid="emoji-picker-backdrop"
            onPointerDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
              close();
            }}
          />
          <Popover
            ref={popoverRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            data-testid="emoji-picker-popover"
            style={
              position
                ? {
                    top: position.top,
                    left: position.left,
                    width: position.width,
                    maxHeight: position.maxHeight
                  }
                : {
                    top: 0,
                    left: 0,
                    width: Math.min(POPOVER_WIDTH, window.innerWidth - 20),
                    visibility: "hidden"
                  }
            }
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
            <span id={titleId} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
              Choose a section emoji
            </span>

            <SearchRow>
              <SearchInput
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search emoji…"
                aria-label="Search emoji"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
              <CustomRow>
                <CustomInput
                  type="text"
                  value={custom}
                  onChange={(event) => setCustom(event.target.value)}
                  placeholder="Custom"
                  aria-label="Custom emoji"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && customEmoji) {
                      event.preventDefault();
                      selectEmoji(customEmoji);
                    }
                  }}
                />
                <UseCustomButton
                  type="button"
                  disabled={!customEmoji}
                  onClick={() => selectEmoji(customEmoji)}
                >
                  Use
                </UseCustomButton>
              </CustomRow>
            </SearchRow>

            <GroupsScroller>
              {filteredGroups.length === 0 ? (
                <EmptyState>No matches. Try a keyword or paste a custom emoji.</EmptyState>
              ) : (
                filteredGroups.map((group) => (
                  <GroupBlock key={group.id} aria-label={group.label}>
                    <GroupLabel>{group.label}</GroupLabel>
                    <EmojiGrid>
                      {group.emojis.map((entry) => (
                        <EmojiOption
                          key={`${group.id}-${entry.emoji}`}
                          type="button"
                          data-selected={entry.emoji === value ? "true" : "false"}
                          aria-label={`Use ${entry.emoji}`}
                          aria-pressed={entry.emoji === value}
                          onClick={() => selectEmoji(entry.emoji)}
                        >
                          {entry.emoji}
                        </EmojiOption>
                      ))}
                    </EmojiGrid>
                  </GroupBlock>
                ))
              )}
            </GroupsScroller>
          </Popover>
        </GenericPortal>
      ) : null}
    </>
  );
}

import styled from "@emotion/styled";
import { useIssues } from "./useIssues";
import { getSectionSuggestionsForIssue } from "./templates";
import { COARSE_POINTER } from "./mobileUi";

const QuickAddListSectionsWrapper = styled.div({
  width: "100%",
  boxSizing: "border-box",
  textAlign: "left",
  padding: "0.25rem 0.15rem 1.25rem",
  marginTop: 4
});

const Label = styled.div({
  color: "var(--nb-text-faint)",
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  margin: "0 0 0.55rem 0.35rem"
});

const Chips = styled.div({
  display: "flex",
  flexWrap: "wrap",
  gap: 8
});

const QuickAddItem = styled.button({
  background: "var(--nb-surface)",
  color: "var(--nb-text)",
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  borderRadius: "var(--nb-radius-sm)",
  padding: "0.4rem 0.7rem",
  userSelect: "none",
  cursor: "pointer",
  border: "1px solid var(--nb-border)",
  fontSize: 13,
  fontWeight: 500,
  touchAction: "manipulation",
  transition: "background 120ms ease, border-color 120ms ease, opacity 120ms ease",
  ":hover": {
    background: "var(--nb-surface-hover)",
    borderColor: "var(--nb-border-strong)"
  },
  ":focus-visible": {
    outline: "none",
    boxShadow: "var(--nb-focus)"
  },
  [COARSE_POINTER]: {
    minHeight: 44,
    padding: "0.55rem 0.85rem",
    fontSize: 14
  }
});

const ALL_CHIP = { title: "All", icon: "➕", isAll: true };

export function QuickAddListSections() {
  const [issuesState, dispatch] = useIssues();

  const activeIssue = issuesState?.issues?.find(
    (issue) => issue.id === issuesState.activeIssueId
  );

  if (!activeIssue) return null;

  const unusedSuggestions = getSectionSuggestionsForIssue(activeIssue).filter(
    (suggestion) =>
      !activeIssue.groups.some((section) => section.title === suggestion.title)
  );

  function addSection(suggestion) {
    dispatch({
      type: "ADD_SECTION",
      payload: {
        title: suggestion.title,
        icon: suggestion.icon,
        issueId: issuesState.activeIssueId
      }
    });
  }

  function addAll() {
    unusedSuggestions.forEach(addSection);
  }

  const chips =
    unusedSuggestions.length > 0
      ? [ALL_CHIP, ...unusedSuggestions]
      : [];

  if (chips.length === 0) {
    return (
      <QuickAddListSectionsWrapper>
        <Label>Quick add sections</Label>
        <div style={{ color: "var(--nb-text-faint)", fontSize: 13, marginLeft: 6 }}>
          All default sections are on this issue.
        </div>
      </QuickAddListSectionsWrapper>
    );
  }

  return (
    <QuickAddListSectionsWrapper>
      <Label>Quick add sections</Label>
      <Chips>
        {chips.map((suggestion) => (
          <QuickAddItem
            type="button"
            key={suggestion.isAll ? "all" : suggestion.title}
            onClick={() => {
              if (suggestion.isAll) {
                addAll();
                return;
              }
              addSection(suggestion);
            }}
          >
            <span aria-hidden="true">{suggestion.icon}</span>
            <span>{suggestion.title}</span>
          </QuickAddItem>
        ))}
      </Chips>
    </QuickAddListSectionsWrapper>
  );
}

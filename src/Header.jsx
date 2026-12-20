import { useEffect, useState } from "react";
import styled from "@emotion/styled";
import { BsTrashFill } from "react-icons/bs";
import { FiCheck, FiCopy, FiDownload, FiMoon, FiSun } from "react-icons/fi";
import { useModals } from "./useModals";
import { useIssues } from "./useIssues";
import { useTheme } from "./themeContext";
import { downloadWorkspaceJson } from "./exportImport";
import { copyTextToClipboard, issueToMarkdown } from "./markdownExport";
import { COARSE_POINTER, coarseMinTapTarget } from "./mobileUi";

const HeaderWrapper = styled.header({
  position: "sticky",
  top: 0,
  zIndex: 20,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  paddingTop: "calc(0.65rem + env(safe-area-inset-top, 0px))",
  paddingBottom: "0.65rem",
  paddingLeft: "calc(1rem + env(safe-area-inset-left, 0px))",
  paddingRight: "calc(1rem + env(safe-area-inset-right, 0px))",
  background: "color-mix(in srgb, var(--nb-header) 88%, transparent)",
  backdropFilter: "blur(10px)",
  borderBottom: "1px solid var(--nb-border)"
});

const Brand = styled.div({
  display: "flex",
  alignItems: "baseline",
  gap: 10,
  minWidth: 0
});

const Title = styled.div({
  color: "var(--nb-text)",
  userSelect: "none",
  fontSize: 22,
  fontWeight: 700,
  letterSpacing: "-0.03em",
  whiteSpace: "nowrap"
});

const Subtitle = styled.div({
  color: "var(--nb-text-muted)",
  userSelect: "none",
  fontSize: 13,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  "@media (max-width: 720px)": {
    display: "none"
  }
});

const Actions = styled.div({
  display: "flex",
  alignItems: "center",
  gap: 6,
  flexShrink: 0,
  [COARSE_POINTER]: {
    gap: 8
  }
});

const IconButton = styled.button({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 36,
  height: 36,
  borderRadius: "var(--nb-radius-sm)",
  border: "1px solid var(--nb-border)",
  background: "var(--nb-surface)",
  color: "var(--nb-text-muted)",
  cursor: "pointer",
  touchAction: "manipulation",
  transition: "background 120ms ease, color 120ms ease, border-color 120ms ease",
  ":hover": {
    color: "var(--nb-text)",
    background: "var(--nb-surface-hover)",
    borderColor: "var(--nb-border-strong)"
  },
  ":focus-visible": {
    outline: "none",
    boxShadow: "var(--nb-focus)"
  },
  ":disabled": {
    opacity: 0.45,
    cursor: "not-allowed"
  },
  ...coarseMinTapTarget(44)
});

export function Header() {
  const [, modalDispatch] = useModals();
  const [issuesState] = useIssues();
  const { isDark, toggleTheme } = useTheme();
  const [copied, setCopied] = useState(false);

  const activeIssue = issuesState?.issues?.find(
    (issue) => issue.id === issuesState.activeIssueId
  );

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  function launchConfirmRemoveDataModal() {
    modalDispatch({ type: "SHOW_REMOVE_DATA_MODAL" });
  }

  function exportJson() {
    try {
      downloadWorkspaceJson(issuesState);
      modalDispatch({
        type: "SHOW_TOAST",
        payload: {
          message: "Downloaded notes.build JSON export.",
          tone: "success"
        }
      });
    } catch (error) {
      modalDispatch({
        type: "SHOW_TOAST",
        payload: {
          message: error?.message || "Could not export JSON.",
          tone: "error"
        }
      });
    }
  }

  async function copyActiveIssueMarkdown() {
    if (!activeIssue) {
      modalDispatch({
        type: "SHOW_TOAST",
        payload: {
          message: "No active issue to copy.",
          tone: "error"
        }
      });
      return;
    }

    const markdown = issueToMarkdown(activeIssue);
    const result = await copyTextToClipboard(markdown);
    if (!result.ok) {
      modalDispatch({
        type: "SHOW_TOAST",
        payload: {
          message: result.error || "Could not copy Markdown.",
          tone: "error"
        }
      });
      return;
    }

    setCopied(true);
  }

  return (
    <HeaderWrapper>
      <Brand>
        <Title>
          <span role="img" aria-label="notepad">
            📝
          </span>{" "}
          Notes.Build
        </Title>
        <Subtitle>markdown build notes for dev issues</Subtitle>
      </Brand>
      <Actions>
        <IconButton
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          title={isDark ? "Light mode" : "Dark mode"}
        >
          {isDark ? <FiSun size={16} /> : <FiMoon size={16} />}
        </IconButton>
        <IconButton
          type="button"
          onClick={copyActiveIssueMarkdown}
          aria-label={copied ? "Copied Markdown" : "Copy as Markdown"}
          title={copied ? "Copied!" : "Copy as Markdown"}
          disabled={!activeIssue}
        >
          {copied ? <FiCheck size={16} aria-hidden="true" /> : <FiCopy size={16} aria-hidden="true" />}
        </IconButton>
        <IconButton
          type="button"
          onClick={exportJson}
          aria-label="Download JSON export"
          title="Download JSON"
        >
          <FiDownload size={16} />
        </IconButton>
        <IconButton
          type="button"
          onClick={launchConfirmRemoveDataModal}
          aria-label="Reset local data"
          title="Reset local data"
        >
          <BsTrashFill size={15} />
        </IconButton>
      </Actions>
    </HeaderWrapper>
  );
}

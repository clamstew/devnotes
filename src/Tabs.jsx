import { useRef, useState } from "react";
import styled from "@emotion/styled";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { IoMdCloseCircleOutline } from "react-icons/io";
import { useIssues } from "./useIssues";
import { useModals } from "./useModals";
import { TemplatePicker } from "./TemplatePicker";
import { COARSE_POINTER, coarseMinTapTarget } from "./mobileUi";

const TabsWrapper = styled.div({
  margin: "0 10px",
  display: "flex",
  alignItems: "stretch",
  gap: 0,
  overflowX: "auto",
  overflowY: "hidden",
  WebkitOverflowScrolling: "touch",
  overscrollBehaviorX: "contain",
  scrollbarWidth: "thin",
  // Keep the add button reachable while tabs scroll horizontally.
  paddingBottom: 2
});

const IssueTabWrapper = styled.div((props) => ({
  border: "1px solid var(--nb-border)",
  borderBottom: props.isActive
    ? "1px solid var(--nb-surface)"
    : "1px solid var(--nb-border)",
  background: props.isActive ? "var(--nb-tab-active)" : "var(--nb-tab)",
  color: "var(--nb-text)",
  fontWeight: 650,
  display: "inline-flex",
  alignItems: "center",
  padding: "0.45rem 0.85rem",
  marginRight: 4,
  borderRadius: "var(--nb-radius-sm) var(--nb-radius-sm) 0 0",
  cursor: props.isActive ? "grab" : "pointer",
  userSelect: "none",
  whiteSpace: "nowrap",
  transition: "background 120ms ease, border-color 120ms ease",
  position: "relative",
  top: 1,
  touchAction: "manipulation",
  ":hover": {
    background: props.isActive
      ? "var(--nb-tab-active)"
      : "var(--nb-surface-hover)"
  },
  "& .nb-tab-close": {
    opacity: 0,
    pointerEvents: "none",
    transition: "opacity 120ms ease"
  },
  ":hover .nb-tab-close, :focus-within .nb-tab-close": {
    opacity: 1,
    pointerEvents: "auto"
  },
  [COARSE_POINTER]: {
    minHeight: 44,
    padding: "0.55rem 0.7rem 0.55rem 0.9rem",
    // Always show close on touch — hover is unreliable.
    "& .nb-tab-close": {
      opacity: 1,
      pointerEvents: "auto"
    }
  }
}));

const AddIssueAnchor = styled.div({
  position: "relative",
  flexShrink: 0,
  top: 1
});

const AddNewIssueButton = styled.button({
  border: "1px solid var(--nb-border)",
  borderBottom: "1px solid var(--nb-border)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  color: "var(--nb-text-muted)",
  background: "var(--nb-tab)",
  minWidth: 40,
  padding: "0.45rem 0.85rem",
  borderRadius: "var(--nb-radius-sm) var(--nb-radius-sm) 0 0",
  cursor: "pointer",
  userSelect: "none",
  fontWeight: 700,
  fontSize: 18,
  lineHeight: 1,
  flexShrink: 0,
  touchAction: "manipulation",
  ":hover": {
    background: "var(--nb-surface-hover)",
    color: "var(--nb-text)"
  },
  ":focus-visible": {
    outline: "none",
    boxShadow: "var(--nb-focus)"
  },
  ...coarseMinTapTarget(44)
});

const CloseTabButton = styled.button({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  marginLeft: 4,
  width: 22,
  height: 22,
  padding: 0,
  border: "none",
  borderRadius: "999px",
  background: "transparent",
  color: "var(--nb-text-faint)",
  cursor: "pointer",
  touchAction: "manipulation",
  flexShrink: 0,
  ":hover": {
    color: "var(--nb-danger)"
  },
  ":focus-visible": {
    outline: "none",
    boxShadow: "var(--nb-focus)"
  },
  // Full 44×44 hit box; negative vertical margin keeps tab chrome compact.
  [COARSE_POINTER]: {
    width: 44,
    height: 44,
    minWidth: 44,
    minHeight: 44,
    marginTop: -10,
    marginBottom: -10,
    marginLeft: 0,
    marginRight: -8
  }
});

function IssueTab({ issueTabData, provided, isDragging }) {
  const [issuesState, dispatch] = useIssues();
  const [, modalDispatch] = useModals();
  const isActive = issueTabData.id === issuesState.activeIssueId;

  const length = 16;
  const title = issueTabData.title || "";
  const truncated = title.substring(0, length);
  const useEllipses = title.length > truncated.length;

  function closeTab(event) {
    event.preventDefault();
    event.stopPropagation();
    modalDispatch({
      type: "SHOW_DELETE_ISSUE_MODAL",
      payload: {
        issueId: issueTabData.id,
        title: issueTabData.title
      }
    });
  }

  return (
    <IssueTabWrapper
      ref={provided.innerRef}
      {...provided.draggableProps}
      {...provided.dragHandleProps}
      isActive={isActive}
      style={{
        ...provided.draggableProps.style,
        opacity: isDragging ? 0.85 : 1
      }}
      onClick={() => {
        dispatch({
          type: "SET_ACTIVE_ISSUE",
          payload: { activeIssueId: issueTabData.id }
        });
      }}
    >
      {truncated === ""
        ? "¯\\_(ツ)_/¯"
        : `${truncated}${useEllipses ? " …" : ""}`}
      <CloseTabButton
        type="button"
        className="nb-tab-close"
        onClick={closeTab}
        aria-label="Close issue tab"
      >
        <IoMdCloseCircleOutline size={15} aria-hidden="true" />
      </CloseTabButton>
    </IssueTabWrapper>
  );
}

export function IssueTabs() {
  const [issuesState, dispatch] = useIssues();
  const [pickerOpen, setPickerOpen] = useState(false);
  const addButtonRef = useRef(null);

  function onDragEnd(result) {
    if (!result.destination) return;
    dispatch({
      type: "REORDER_ISSUES",
      payload: {
        sourceIndex: result.source.index,
        destinationIndex: result.destination.index
      }
    });
  }

  function handleSelectTemplate(templateId) {
    dispatch({
      type: "ADD_ISSUE",
      payload: { templateId }
    });
    setPickerOpen(false);
  }

  return (
    <TabsWrapper>
      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="issue-tabs" direction="horizontal">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              style={{ display: "flex", alignItems: "stretch" }}
            >
              {issuesState.issues.map((issueTabData, index) => (
                <Draggable
                  draggableId={issueTabData.id}
                  index={index}
                  key={issueTabData.id}
                >
                  {(dragProvided, snapshot) => (
                    <IssueTab
                      issueTabData={issueTabData}
                      provided={dragProvided}
                      isDragging={snapshot.isDragging}
                    />
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      <AddIssueAnchor>
        <AddNewIssueButton
          ref={addButtonRef}
          type="button"
          aria-label="Add issue tab"
          aria-haspopup="menu"
          aria-expanded={pickerOpen}
          onClick={() => setPickerOpen((open) => !open)}
        >
          +
        </AddNewIssueButton>
        <TemplatePicker
          open={pickerOpen}
          anchorRef={addButtonRef}
          onClose={() => setPickerOpen(false)}
          onSelect={handleSelectTemplate}
        />
      </AddIssueAnchor>
    </TabsWrapper>
  );
}

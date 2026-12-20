import { useCallback, useRef } from "react";
import styled from "@emotion/styled";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import TextareaAutosize from "react-textarea-autosize";
import { useIssues } from "./useIssues";
import { EditableMarkdownArea } from "./EditableMarkdownArea";
import { ChecklistDragProvider } from "./checklistDragContext";
import {
  appendChecklistItem,
  moveChecklistItem,
  reorderChecklistItems
} from "./markdownUtils";

const MainWrapper = styled.div({
  textAlign: "left",
  background: "var(--nb-surface)",
  color: "var(--nb-text)",
  border: "1px solid var(--nb-border)",
  borderRadius: "0 var(--nb-radius) var(--nb-radius) var(--nb-radius)",
  margin: "0 10px",
  padding: "1.1rem 1.25rem 1.4rem",
  boxShadow: "var(--nb-shadow)"
});

const TitleInput = styled.input({
  background: "transparent",
  resize: "none",
  color: "var(--nb-text)",
  border: "none",
  width: "100%",
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: "-0.02em",
  outline: "none",
  padding: 0,
  "::placeholder": {
    color: "var(--nb-text-faint)"
  }
});

const DescriptionInput = styled(TextareaAutosize)({
  background: "transparent",
  resize: "none",
  color: "var(--nb-text-muted)",
  border: "none",
  width: "100%",
  fontFamily: "var(--nb-font)",
  fontSize: 17,
  lineHeight: 1.45,
  outline: "none",
  marginTop: 4,
  "::placeholder": {
    color: "var(--nb-text-faint)"
  }
});

const Divider = styled.hr({
  border: "none",
  borderTop: "1px solid var(--nb-border)",
  margin: "1rem 0"
});

const SectionBlock = styled.div({
  borderRadius: "var(--nb-radius-sm)",
  padding: "0.15rem 0.35rem",
  margin: "0 -0.35rem",
  transition: "background 120ms ease",
  background: (props) =>
    props.$isDragging ? "var(--nb-accent-soft)" : "transparent"
});

const SectionHeading = styled.h3({
  userSelect: "none",
  display: "flex",
  alignItems: "center",
  gap: 8,
  margin: "0 0 0.55rem",
  fontSize: 17,
  fontWeight: 650
});

const SectionDragRegion = styled.span({
  display: "inline-flex",
  alignItems: "center",
  gap: 10,
  minWidth: 0,
  flex: 1,
  cursor: "grab"
});

const DragHandle = styled.span({
  color: "var(--nb-text-faint)",
  fontSize: 14,
  letterSpacing: 1,
  cursor: "grab"
});

const QuickAddChecklistButton = styled.button({
  flexShrink: 0,
  width: 28,
  height: 28,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  marginLeft: 2,
  padding: 0,
  borderRadius: "var(--nb-radius-sm)",
  border: "1px solid transparent",
  background: "transparent",
  color: "var(--nb-text-muted)",
  fontSize: 18,
  fontWeight: 600,
  lineHeight: 1,
  cursor: "pointer",
  transition:
    "background 120ms ease, border-color 120ms ease, color 120ms ease",
  ":hover": {
    background: "var(--nb-accent-soft)",
    borderColor: "var(--nb-border)",
    color: "var(--nb-text)"
  },
  ":focus-visible": {
    outline: "none",
    boxShadow: "var(--nb-focus)"
  }
});

export function ListOfLists() {
  const [issuesState, dispatch] = useIssues();
  const editorRefs = useRef({});
  const activeIssueId = issuesState?.activeIssueId;
  const activeIssue = issuesState?.issues?.find(
    (issue) => issue.id === activeIssueId
  );

  const updateSectionMarkdown = useCallback(
    (sectionId, description) => {
      dispatch({
        type: "UPDATE_SECTION_MARKDOWN",
        payload: {
          issueId: activeIssueId,
          sectionId,
          description
        }
      });
    },
    [activeIssueId, dispatch]
  );

  const handleChecklistReorder = useCallback(
    (sectionId, fromIndex, toIndex) => {
      const section = activeIssue?.groups?.find(
        (group) => group.id === sectionId
      );
      if (!section) return;
      const next = reorderChecklistItems(
        section.description ?? "",
        fromIndex,
        toIndex
      );
      if (next !== (section.description ?? "")) {
        updateSectionMarkdown(sectionId, next);
      }
    },
    [activeIssue, updateSectionMarkdown]
  );

  const handleChecklistMove = useCallback(
    (fromSectionId, toSectionId, fromIndex, toIndex) => {
      const groups = activeIssue?.groups;
      if (!groups) return;
      const source = groups.find((group) => group.id === fromSectionId);
      const dest = groups.find((group) => group.id === toSectionId);
      if (!source || !dest) return;

      const { source: nextSource, dest: nextDest } = moveChecklistItem(
        source.description ?? "",
        dest.description ?? "",
        fromIndex,
        toIndex
      );

      dispatch({
        type: "UPDATE_SECTIONS_MARKDOWN",
        payload: {
          issueId: activeIssueId,
          updates: [
            { sectionId: fromSectionId, description: nextSource },
            { sectionId: toSectionId, description: nextDest }
          ]
        }
      });
    },
    [activeIssue, activeIssueId, dispatch]
  );

  if (!activeIssue) return null;

  function onChangeDescription(event) {
    dispatch({
      type: "UPDATE_ISSUE_DESCRIPTION",
      payload: {
        description: event.currentTarget.value,
        issueId: activeIssueId
      }
    });
  }

  function onChangeTitle(event) {
    dispatch({
      type: "UPDATE_ISSUE_TITLE",
      payload: {
        title: event.currentTarget.value,
        issueId: activeIssueId
      }
    });
  }

  function onDragEnd(result) {
    if (!result.destination) return;
    dispatch({
      type: "REORDER_SECTIONS",
      payload: {
        issueId: activeIssueId,
        sourceIndex: result.source.index,
        destinationIndex: result.destination.index
      }
    });
  }

  function handleQuickAddChecklist(event, section) {
    event.preventDefault();
    event.stopPropagation();

    const next = appendChecklistItem(section.description ?? "");
    updateSectionMarkdown(section.id, next);
    editorRefs.current[section.id]?.enterEditMode(next);
  }

  return (
    <MainWrapper>
      <h2 style={{ margin: "0 0 0.35rem" }}>
        <TitleInput
          type="text"
          placeholder="Add a title ..."
          value={activeIssue.title}
          onChange={onChangeTitle}
          aria-label="Issue title"
        />
      </h2>

      <DescriptionInput
        placeholder="Add a description ..."
        value={activeIssue.summary}
        onChange={onChangeDescription}
        aria-label="Issue description"
      />

      {activeIssue.groups.length > 0 ? <Divider /> : null}

      <ChecklistDragProvider
        onReorder={handleChecklistReorder}
        onMove={handleChecklistMove}
      >
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId={`sections-${activeIssueId}`}>
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps}>
                {activeIssue.groups.map((group, idx) => (
                  <Draggable
                    draggableId={group.id}
                    index={idx}
                    key={group.id}
                  >
                    {(dragProvided, snapshot) => (
                      <SectionBlock
                        ref={dragProvided.innerRef}
                        {...dragProvided.draggableProps}
                        $isDragging={snapshot.isDragging}
                      >
                        <SectionHeading>
                          <SectionDragRegion
                            {...dragProvided.dragHandleProps}
                          >
                            <DragHandle aria-hidden="true">⠿</DragHandle>
                            <span aria-hidden="true">{group.icon}</span>
                            <span>{group.title}</span>
                          </SectionDragRegion>
                          <QuickAddChecklistButton
                            type="button"
                            aria-label={`Add checklist item to ${group.title}`}
                            title="Add checklist item"
                            onMouseDown={(event) => {
                              // Keep section drag / title interactions from
                              // stealing the click.
                              event.preventDefault();
                              event.stopPropagation();
                            }}
                            onClick={(event) =>
                              handleQuickAddChecklist(event, group)
                            }
                          >
                            +
                          </QuickAddChecklistButton>
                        </SectionHeading>
                        <EditableMarkdownArea
                          ref={(node) => {
                            if (node) {
                              editorRefs.current[group.id] = node;
                            } else {
                              delete editorRefs.current[group.id];
                            }
                          }}
                          sectionId={group.id}
                          markdown={group.description}
                          onChange={(description) => {
                            updateSectionMarkdown(group.id, description);
                          }}
                        />
                        {idx < activeIssue.groups.length - 1 ? (
                          <Divider />
                        ) : null}
                      </SectionBlock>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </ChecklistDragProvider>
    </MainWrapper>
  );
}

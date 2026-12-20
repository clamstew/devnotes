import styled from "@emotion/styled";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import TextareaAutosize from "react-textarea-autosize";
import { useIssues } from "./useIssues";
import { EditableMarkdownArea } from "./EditableMarkdownArea";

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
  gap: 10,
  margin: "0 0 0.55rem",
  fontSize: 17,
  fontWeight: 650,
  cursor: "grab"
});

const DragHandle = styled.span({
  color: "var(--nb-text-faint)",
  fontSize: 14,
  letterSpacing: 1,
  cursor: "grab"
});

export function ListOfLists() {
  const [issuesState, dispatch] = useIssues();
  const activeIssueId = issuesState?.activeIssueId;
  const activeIssue = issuesState?.issues?.find(
    (issue) => issue.id === activeIssueId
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
                      <SectionHeading {...dragProvided.dragHandleProps}>
                        <DragHandle aria-hidden="true">⠿</DragHandle>
                        <span aria-hidden="true">{group.icon}</span>
                        <span>{group.title}</span>
                      </SectionHeading>
                      <EditableMarkdownArea
                        markdown={group.description}
                        onChange={(description) => {
                          dispatch({
                            type: "UPDATE_SECTION_MARKDOWN",
                            payload: {
                              issueId: activeIssueId,
                              sectionId: group.id,
                              description
                            }
                          });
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
    </MainWrapper>
  );
}

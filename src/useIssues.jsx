import React, {
  useReducer,
  useContext,
  useEffect,
  useRef,
  useMemo
} from "react";
import { v4 as uuidv4 } from "uuid";
import {
  createIssue,
  createIssueFromTemplate,
  createSampleWorkspace,
  createSection
} from "./sample-data";
import { DEFAULT_TEMPLATE_ID } from "./templates";
import { loadWorkspace, saveWorkspace } from "./storage";

function sortByOrder(issues) {
  return [...issues].sort((a, b) => a.order - b.order);
}

function cloneIssue(issue) {
  return {
    ...issue,
    groups: issue.groups.map((group) => ({ ...group }))
  };
}

function updateIssueInState(state, issueId, updater) {
  const issues = state.issues.map((issue) => {
    if (issue.id !== issueId) return issue;
    return updater(cloneIssue(issue));
  });
  return {
    ...state,
    issues: sortByOrder(issues)
  };
}

export function createInitialState(loader = loadWorkspace) {
  const stored = loader();
  if (stored?.issues?.length) {
    return {
      issues: sortByOrder(stored.issues),
      activeIssueId:
        stored.activeIssueId &&
        stored.issues.some((issue) => issue.id === stored.activeIssueId)
          ? stored.activeIssueId
          : stored.issues[0].id
    };
  }
  return createSampleWorkspace();
}

export const initialState = createSampleWorkspace();

export function reducer(state, action) {
  switch (action.type) {
    case "SET_ACTIVE_ISSUE": {
      const activeIssueId = action.payload.activeIssueId;
      if (!state.issues.some((issue) => issue.id === activeIssueId)) {
        return state;
      }
      return { ...state, activeIssueId };
    }

    case "ADD_ISSUE": {
      const lastOrder =
        state.issues.length > 0
          ? Math.max(...state.issues.map((issue) => issue.order))
          : -1;
      const templateId = action.payload?.templateId || DEFAULT_TEMPLATE_ID;
      const newIssue = createIssueFromTemplate(templateId, {
        order: lastOrder + 1
      });
      return {
        ...state,
        activeIssueId: newIssue.id,
        issues: sortByOrder([...state.issues, newIssue])
      };
    }

    case "ADD_SECTION": {
      const { issueId, title, icon } = action.payload;
      return updateIssueInState(state, issueId, (issue) => {
        const alreadyHas = issue.groups.some(
          (section) => section.title === title
        );
        if (alreadyHas) return issue;

        return {
          ...issue,
          groups: [
            ...issue.groups,
            createSection({
              id: action.payload.id || uuidv4(),
              title,
              icon: icon || "💡",
              description: action.payload.description
            })
          ]
        };
      });
    }

    case "UPDATE_SECTION_MARKDOWN": {
      const { issueId, sectionId, description } = action.payload;
      return updateIssueInState(state, issueId, (issue) => ({
        ...issue,
        groups: issue.groups.map((section) =>
          section.id === sectionId
            ? { ...section, description }
            : section
        )
      }));
    }

    case "UPDATE_SECTION_ICON": {
      const { issueId, sectionId, icon } = action.payload;
      if (typeof icon !== "string" || icon.length === 0) return state;
      return updateIssueInState(state, issueId, (issue) => ({
        ...issue,
        groups: issue.groups.map((section) =>
          section.id === sectionId ? { ...section, icon } : section
        )
      }));
    }

    case "UPDATE_SECTIONS_MARKDOWN": {
      const { issueId, updates } = action.payload;
      if (!Array.isArray(updates) || updates.length === 0) return state;
      const byId = new Map(
        updates.map((entry) => [entry.sectionId, entry.description])
      );
      return updateIssueInState(state, issueId, (issue) => ({
        ...issue,
        groups: issue.groups.map((section) =>
          byId.has(section.id)
            ? { ...section, description: byId.get(section.id) }
            : section
        )
      }));
    }

    case "REORDER_SECTIONS": {
      const { issueId, sourceIndex, destinationIndex } = action.payload;
      if (
        sourceIndex === destinationIndex ||
        sourceIndex == null ||
        destinationIndex == null
      ) {
        return state;
      }

      return updateIssueInState(state, issueId, (issue) => {
        const groups = [...issue.groups];
        const [moved] = groups.splice(sourceIndex, 1);
        if (!moved) return issue;
        groups.splice(destinationIndex, 0, moved);
        return { ...issue, groups };
      });
    }

    case "REORDER_ISSUES": {
      const { sourceIndex, destinationIndex } = action.payload;
      if (
        sourceIndex === destinationIndex ||
        sourceIndex == null ||
        destinationIndex == null
      ) {
        return state;
      }

      const ordered = sortByOrder(state.issues);
      const [moved] = ordered.splice(sourceIndex, 1);
      if (!moved) return state;
      ordered.splice(destinationIndex, 0, moved);

      return {
        ...state,
        issues: ordered.map((issue, index) => ({
          ...issue,
          order: index
        }))
      };
    }

    case "UPDATE_ISSUE_TITLE": {
      const { issueId, title } = action.payload;
      return updateIssueInState(state, issueId, (issue) => ({
        ...issue,
        title
      }));
    }

    case "UPDATE_ISSUE_DESCRIPTION": {
      const { issueId, description } = action.payload;
      return updateIssueInState(state, issueId, (issue) => ({
        ...issue,
        summary: description
      }));
    }

    case "REMOVE_ISSUE": {
      const issueId = action.payload.issueId || action.payload.activeIssueId;
      const remaining = state.issues.filter((issue) => issue.id !== issueId);
      if (remaining.length === state.issues.length) return state;

      const reordered = remaining.map((issue, index) => ({
        ...issue,
        order: index
      }));

      let activeIssueId = state.activeIssueId;
      if (activeIssueId === issueId) {
        activeIssueId = reordered[0]?.id ?? null;
      }

      return {
        ...state,
        issues: reordered,
        activeIssueId
      };
    }

    case "RESET_WORKSPACE": {
      if (action.payload?.withSampleData === false) {
        const blank = createIssue({
          title: "New Issue",
          order: 0,
          groups: []
        });
        return {
          issues: [blank],
          activeIssueId: blank.id
        };
      }
      return createSampleWorkspace();
    }

    case "HYDRATE_WORKSPACE": {
      const workspace = action.payload.workspace;
      if (!workspace?.issues?.length) return state;
      return {
        issues: sortByOrder(workspace.issues),
        activeIssueId:
          workspace.activeIssueId &&
          workspace.issues.some((issue) => issue.id === workspace.activeIssueId)
            ? workspace.activeIssueId
            : workspace.issues[0].id
      };
    }

    default:
      throw new Error(`Unknown action type: ${action.type}`);
  }
}

export const IssueDataContext = React.createContext(null);

export function IssueDataProvider({ children, initialState: initial }) {
  const bootstrapped = useMemo(
    () => initial || createInitialState(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [state, dispatch] = useReducer(reducer, bootstrapped);
  const skipFirstPersist = useRef(true);

  useEffect(() => {
    if (skipFirstPersist.current) {
      skipFirstPersist.current = false;
      // Ensure sample data is written on first visit so reload keeps it.
      saveWorkspace(state);
      return;
    }
    saveWorkspace(state);
  }, [state]);

  return (
    <IssueDataContext.Provider value={[state, dispatch]}>
      {children}
    </IssueDataContext.Provider>
  );
}

export function useIssues() {
  const context = useContext(IssueDataContext);
  if (!context) {
    throw new Error("useIssues must be used within IssueDataProvider");
  }
  return context;
}

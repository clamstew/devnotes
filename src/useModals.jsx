import React, { useReducer, useContext } from "react";

export const initialState = {
  showRemoveDataModal: false,
  deleteIssueModal: null,
  toast: null
};

export function reducer(state, action) {
  switch (action.type) {
    case "SHOW_REMOVE_DATA_MODAL":
      return { ...state, showRemoveDataModal: true };

    case "HIDE_REMOVE_DATA_MODAL":
      return { ...state, showRemoveDataModal: false };

    case "SHOW_DELETE_ISSUE_MODAL":
      return {
        ...state,
        deleteIssueModal: {
          issueId: action.payload.issueId,
          title: action.payload.title ?? ""
        }
      };

    case "HIDE_DELETE_ISSUE_MODAL":
      return { ...state, deleteIssueModal: null };

    case "SHOW_TOAST":
      return {
        ...state,
        toast: {
          id: Date.now(),
          message: action.payload.message,
          tone: action.payload.tone || "info"
        }
      };

    case "CLEAR_TOAST":
      return { ...state, toast: null };

    default:
      throw new Error(
        `No actions hit in modal reducer: ${action.type}`
      );
  }
}

export const ModalContext = React.createContext(null);

export function ModalProvider({ children }) {
  const contextValue = useReducer(reducer, initialState);

  return (
    <ModalContext.Provider value={contextValue}>
      {children}
    </ModalContext.Provider>
  );
}

export function useModals() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error("useModals must be used within ModalProvider");
  }
  return context;
}

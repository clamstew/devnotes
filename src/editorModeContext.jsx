import { createContext, useContext, useMemo, useState } from "react";
import {
  DEFAULT_EDITOR_MODE,
  isEditorMode,
  loadEditorMode,
  saveEditorMode
} from "./editorMode";

const EditorModeContext = createContext({
  mode: DEFAULT_EDITOR_MODE,
  setMode: () => {}
});

export function EditorModeProvider({ children }) {
  const [mode, setModeState] = useState(() => loadEditorMode());

  const value = useMemo(
    () => ({
      mode,
      setMode(nextMode) {
        if (!isEditorMode(nextMode)) return;
        setModeState(nextMode);
        saveEditorMode(nextMode);
      }
    }),
    [mode]
  );

  return (
    <EditorModeContext.Provider value={value}>
      {children}
    </EditorModeContext.Provider>
  );
}

export function useEditorMode() {
  return useContext(EditorModeContext);
}

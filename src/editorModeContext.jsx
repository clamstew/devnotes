import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState
} from "react";
import {
  DEFAULT_EDITOR_MODE,
  isEditorMode,
  loadEditorMode,
  saveEditorMode
} from "./editorMode";

const EditorModeContext = createContext({
  mode: DEFAULT_EDITOR_MODE,
  setMode: () => {},
  registerCommitter: () => () => {}
});

export function EditorModeProvider({ children }) {
  const [mode, setModeState] = useState(() => loadEditorMode());
  const committersRef = useRef(new Set());

  const registerCommitter = useCallback((fn) => {
    committersRef.current.add(fn);
    return () => {
      committersRef.current.delete(fn);
    };
  }, []);

  const setMode = useCallback((nextMode) => {
    if (!isEditorMode(nextMode)) return;
    // Flush open editors before remounting a different mode so drafts are not
    // lost and Classic does not fight a mid-edit unmount.
    committersRef.current.forEach((commit) => {
      try {
        commit();
      } catch {
        // ignore individual committer failures
      }
    });
    setModeState(nextMode);
    saveEditorMode(nextMode);
  }, []);

  const value = useMemo(
    () => ({
      mode,
      setMode,
      registerCommitter
    }),
    [mode, setMode, registerCommitter]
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

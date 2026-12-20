import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Global, css } from "@emotion/react";
import { IssueDataProvider } from "./useIssues";
import { ModalProvider } from "./useModals";
import { ThemeProvider } from "./themeContext";
import { EditorModeProvider } from "./editorModeContext";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Global
      styles={css`
        #root {
          min-height: 100vh;
        }
      `}
    />
    <ThemeProvider>
      <EditorModeProvider>
        <IssueDataProvider>
          <ModalProvider>
            <App />
          </ModalProvider>
        </IssueDataProvider>
      </EditorModeProvider>
    </ThemeProvider>
  </StrictMode>
);

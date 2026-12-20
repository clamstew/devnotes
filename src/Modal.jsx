import { useEffect } from "react";
import styled from "@emotion/styled";
import { GenericPortal } from "./portal";
import { useModals } from "./useModals";
import { useIssues } from "./useIssues";
import { clearWorkspace } from "./storage";
import { DangerButton, Button } from "./Button";

const Backdrop = styled.div({
  position: "fixed",
  inset: 0,
  zIndex: 40,
  background: "var(--nb-overlay)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  paddingTop: "max(16px, env(safe-area-inset-top, 0px))",
  paddingRight: "max(16px, env(safe-area-inset-right, 0px))",
  paddingBottom: "max(16px, env(safe-area-inset-bottom, 0px))",
  paddingLeft: "max(16px, env(safe-area-inset-left, 0px))",
  // Stay within the dynamic viewport when the keyboard is up.
  maxHeight: "100dvh",
  overflowY: "auto",
  WebkitOverflowScrolling: "touch"
});

const ModalWrapper = styled.div({
  background: "var(--nb-surface)",
  color: "var(--nb-text)",
  width: "min(420px, 100%)",
  maxHeight: "min(100%, 100dvh)",
  overflowY: "auto",
  padding: "1.35rem 1.4rem 1.25rem",
  fontFamily: "var(--nb-font)",
  borderRadius: 12,
  border: "1px solid var(--nb-border)",
  boxShadow: "var(--nb-shadow)"
});

const Actions = styled.div({
  display: "flex",
  gap: 8,
  justifyContent: "flex-end",
  marginTop: "1.25rem",
  flexWrap: "wrap"
});

export function Modal() {
  const [modals, dispatch] = useModals();
  const [, issuesDispatch] = useIssues();

  if (!modals.showRemoveDataModal) return null;

  function close() {
    dispatch({ type: "HIDE_REMOVE_DATA_MODAL" });
  }

  function reset(withSampleData) {
    // Clear persisted data first; the provider will re-save the new workspace.
    clearWorkspace();
    issuesDispatch({
      type: "RESET_WORKSPACE",
      payload: { withSampleData }
    });
    dispatch({ type: "HIDE_REMOVE_DATA_MODAL" });
    dispatch({
      type: "SHOW_TOAST",
      payload: {
        message: withSampleData
          ? "Local data cleared. Sample notes restored."
          : "Local data cleared. Started a blank issue.",
        tone: "success"
      }
    });
  }

  return (
    <GenericPortal>
      <Backdrop onClick={close} role="presentation">
        <ModalWrapper
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-data-title"
          onClick={(event) => event.stopPropagation()}
        >
          <h1 id="reset-data-title" style={{ marginTop: 0, fontSize: 22 }}>
            <span role="img" aria-label="fire">
              🔥
            </span>{" "}
            Reset local data
          </h1>

          <p style={{ color: "var(--nb-text-muted)", lineHeight: 1.5 }}>
            Your notes live in this browser (localStorage). Resetting wipes the
            saved workspace on this device. Export a JSON backup first if you
            might want it later.
          </p>

          <Actions>
            <Button text="Cancel" onClick={close} />
            <Button
              text="Blank slate"
              variant="secondary"
              onClick={() => reset(false)}
            />
            <DangerButton
              text="Reset + sample data"
              onClick={() => reset(true)}
            />
          </Actions>
        </ModalWrapper>
      </Backdrop>
    </GenericPortal>
  );
}

export function Toast() {
  const [modals, dispatch] = useModals();

  useEffect(() => {
    if (!modals.toast) return undefined;
    const timer = setTimeout(() => {
      dispatch({ type: "CLEAR_TOAST" });
    }, 3200);
    return () => clearTimeout(timer);
  }, [modals.toast, dispatch]);

  if (!modals.toast) return null;

  return (
    <div className="nb-toast" data-tone={modals.toast.tone} role="status">
      {modals.toast.message}
    </div>
  );
}

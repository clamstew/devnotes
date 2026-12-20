import styled from "@emotion/styled";
import { COARSE_POINTER } from "./mobileUi";

const StyledButton = styled.button((props) => {
  const styles = {
    color: "var(--nb-text)",
    background: "var(--nb-surface-hover)",
    fontSize: 15,
    fontWeight: 600,
    borderRadius: "var(--nb-radius-sm)",
    cursor: "pointer",
    padding: "0.55rem 0.9rem",
    border: "1px solid var(--nb-border)",
    touchAction: "manipulation",
    transition: "background 120ms ease, border-color 120ms ease, transform 80ms ease",
    ":hover": {
      background: "var(--nb-border)"
    },
    ":active": {
      transform: "translateY(1px)"
    },
    ":focus-visible": {
      outline: "none",
      boxShadow: "var(--nb-focus)"
    },
    [COARSE_POINTER]: {
      minHeight: 44,
      padding: "0.7rem 1rem"
    }
  };

  if (props.$variant === "primary") {
    styles.background = "var(--nb-accent)";
    styles.borderColor = "transparent";
    styles.color = "#fff";
    styles[":hover"] = { background: "color-mix(in srgb, var(--nb-accent) 88%, black)" };
  }

  if (props.$variant === "secondary") {
    styles.background = "var(--nb-accent-soft)";
    styles.borderColor = "transparent";
    styles.color = "var(--nb-accent)";
  }

  if (props.$variant === "danger") {
    styles.background = "var(--nb-danger)";
    styles.borderColor = "transparent";
    styles.color = "#fff";
    styles[":hover"] = { background: "color-mix(in srgb, var(--nb-danger) 88%, black)" };
  }

  if (props.$variant === "ghost") {
    styles.background = "transparent";
  }

  return styles;
});

export function Button({
  type = "button",
  variant = "default",
  onClick,
  text,
  children,
  ...rest
}) {
  return (
    <StyledButton
      type={type}
      $variant={variant}
      onClick={onClick}
      {...rest}
    >
      {text || children}
    </StyledButton>
  );
}

export const PrimaryButton = (props) => (
  <Button {...props} variant="primary" />
);
export const SecondaryButton = (props) => (
  <Button {...props} variant="secondary" />
);
export const DangerButton = (props) => (
  <Button {...props} variant="danger" />
);
export const SuccessButton = (props) => (
  <Button {...props} variant="primary" />
);

import {
  loadThemePreference,
  saveThemePreference
} from "./storage";

export const THEMES = {
  light: "light",
  dark: "dark"
};

export function getSystemTheme() {
  if (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: light)").matches
  ) {
    return THEMES.light;
  }
  return THEMES.dark;
}

export function resolveInitialTheme() {
  return loadThemePreference() || getSystemTheme();
}

export function applyThemeToDocument(theme) {
  if (typeof document === "undefined") return;
  const next = theme === THEMES.light ? THEMES.light : THEMES.dark;
  document.documentElement.setAttribute("data-theme", next);
  document.documentElement.style.colorScheme = next;
  saveThemePreference(next);
}

export function toggleTheme(current) {
  return current === THEMES.light ? THEMES.dark : THEMES.light;
}

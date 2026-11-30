export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "accountable-theme";

export function parseStoredTheme(
  storedValue: string | null | undefined,
): Theme {
  return storedValue === "dark" ? "dark" : "light";
}

export function nextTheme(currentTheme: Theme): Theme {
  return currentTheme === "dark" ? "light" : "dark";
}

export function themeToggleLabel(currentTheme: Theme): string {
  return nextTheme(currentTheme) === "dark"
    ? "Switch to dark mode"
    : "Switch to light mode";
}

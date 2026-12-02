export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "accountable-theme";

export function parseStoredTheme(
  storedValue: string | null | undefined,
): Theme {
  if (storedValue === "light" || storedValue === "dark") {
    return storedValue;
  }
  return "system";
}

export function resolveTheme(
  theme: Theme,
  prefersDark: boolean,
): ResolvedTheme {
  if (theme === "light" || theme === "dark") {
    return theme;
  }
  return prefersDark ? "dark" : "light";
}

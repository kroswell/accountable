import { useEffect, useState } from "react";
import { nextTheme, parseStoredTheme, Theme, THEME_STORAGE_KEY } from "./theme";

function readStoredTheme(): Theme {
  try {
    return parseStoredTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch (error) {
    console.warn("Saved theme could not be read; using light mode.", error);
    return "light";
  }
}

function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    console.warn(
      "Theme choice could not be saved; it lasts only until reload.",
      error,
    );
  }
}

export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  const [theme, setTheme] = useState<Theme>(readStoredTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggleTheme() {
    const next = nextTheme(theme);
    setTheme(next);
    saveTheme(next);
  }

  return { theme, toggleTheme };
}

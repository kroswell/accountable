import { describe, expect, it } from "vitest";
import { nextTheme, parseStoredTheme, themeToggleLabel } from "./theme";

describe("parseStoredTheme", () => {
  it("resolves a stored dark choice to dark", () => {
    expect(parseStoredTheme("dark")).toBe("dark");
  });

  it.each([
    ["missing", null],
    ["undefined", undefined],
    ["empty", ""],
    ["unknown", "sepia"],
    ["light", "light"],
    ["wrong case", "DARK"],
  ])("resolves a %s stored value to light", (_label, storedValue) => {
    expect(parseStoredTheme(storedValue)).toBe("light");
  });
});

describe("nextTheme", () => {
  it("flips light to dark and dark back to light", () => {
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });

  it("returns to the starting mode after two toggles", () => {
    expect(nextTheme(nextTheme("light"))).toBe("light");
    expect(nextTheme(nextTheme("dark"))).toBe("dark");
  });
});

describe("themeToggleLabel", () => {
  it("names the mode the toggle switches to", () => {
    expect(themeToggleLabel("light")).toBe("Switch to dark mode");
    expect(themeToggleLabel("dark")).toBe("Switch to light mode");
  });
});

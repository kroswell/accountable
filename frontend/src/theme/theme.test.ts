import { describe, expect, it } from "vitest";
import { parseStoredTheme, resolveTheme } from "./theme";

describe("parseStoredTheme", () => {
  it("resolves stored light and dark choices", () => {
    expect(parseStoredTheme("light")).toBe("light");
    expect(parseStoredTheme("dark")).toBe("dark");
  });

  it.each([
    ["missing", null],
    ["undefined", undefined],
    ["empty", ""],
    ["unknown", "sepia"],
    ["system", "system"],
    ["wrong case", "DARK"],
  ])("resolves a %s stored value to system", (_label, storedValue) => {
    expect(parseStoredTheme(storedValue)).toBe("system");
  });
});

describe("resolveTheme", () => {
  it("honors explicit light and dark preferences", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("follows system preference when set to system", () => {
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("system", true)).toBe("dark");
  });
});

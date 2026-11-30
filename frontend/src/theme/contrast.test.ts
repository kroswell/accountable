import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const tokensCss = readFileSync(
  resolve(import.meta.dirname, "../styles/tokens.css"),
  "utf8",
);

type TokenMap = Record<string, string>;
type Pair = [foreground: string, background: string];

const TEXT_MIN_RATIO = 4.5;
const UI_MIN_RATIO = 3;

// Sea Green (text-accent) and Marigold (badge-yellow-text) are the two text
// colors most likely to fail on dark surfaces, so they are covered explicitly.
const TEXT_PAIRS: Pair[] = [
  ["text", "surface"],
  ["text", "page"],
  ["text", "surface-muted"],
  ["text", "surface-subtle"],
  ["text", "surface-column"],
  ["text", "mint"],
  ["text", "stage-new-tint"],
  ["text", "stage-qualified-tint"],
  ["text", "stage-proposal-tint"],
  ["text", "stage-negotiation-tint"],
  ["text", "stage-lost-tint"],
  ["text-secondary", "surface"],
  ["text-muted", "surface"],
  ["text-muted", "page"],
  ["text-muted", "surface-column"],
  ["text-muted", "surface-subtle"],
  ["text-faint", "surface"],
  ["text-accent", "surface"],
  ["text-accent", "mint"],
  ["text-link", "surface"],
  ["text-link", "mint"],
  ["text-link", "badge-green-tint"],
  ["text-success", "surface"],
  ["text-danger", "surface"],
  ["text-danger-strong", "surface"],
  ["text-danger-small", "surface"],
  ["text-danger", "surface-error"],
  ["text-error", "surface-error"],
  ["text-inverse", "hero"],
  ["text-inverse", "won"],
  ["text-hero-muted", "hero"],
  ["text-hero-soft", "hero"],
  ["text-on-accent", "accent"],
  ["badge-yellow-text", "badge-yellow-tint"],
  ["badge-orange-text", "badge-orange-tint"],
  ["badge-blue-text", "badge-blue-tint"],
];

const UI_PAIRS: Pair[] = [
  ["focus", "surface"],
  ["focus", "page"],
  ["border-strong", "surface"],
  ["chart-line", "surface"],
];

// Light values are frozen by the intent (light mode looks exactly as it does
// today), so these existing light-mode misses are documented rather than fixed.
const KNOWN_LIGHT_MISSES = [
  "text-muted on surface",
  "text-muted on page",
  "text-muted on surface-column",
  "text-muted on surface-subtle",
  "text-faint on surface",
  "text-accent on mint",
  "border-strong on surface",
];

function readTokenBlock(selector: string): TokenMap {
  const blockPattern = new RegExp(`${selector}\\s*\\{([^}]*)\\}`);
  const match = tokensCss.match(blockPattern);
  if (!match) {
    throw new Error(`No token block found for ${selector}`);
  }
  const tokens: TokenMap = {};
  for (const line of match[1].split("\n")) {
    const declaration = line.match(/^\s*--([\w-]+):\s*(#[0-9a-fA-F]{3,8});/);
    if (declaration) {
      tokens[declaration[1]] = declaration[2];
    }
  }
  return tokens;
}

const lightTokens = readTokenBlock(":root");
const darkTokens = readTokenBlock('\\[data-theme="dark"\\]');

function channelsOf(hex: string): number[] {
  const digits = hex.slice(1);
  const expanded =
    digits.length === 3
      ? [...digits].map((digit) => digit + digit).join("")
      : digits;
  return [0, 2, 4].map((offset) =>
    parseInt(expanded.slice(offset, offset + 2), 16),
  );
}

function relativeLuminance(hex: string): number {
  const [red, green, blue] = channelsOf(hex).map((channel) => {
    const scaled = channel / 255;
    return scaled <= 0.03928
      ? scaled / 12.92
      : ((scaled + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(firstHex: string, secondHex: string): number {
  const luminances = [
    relativeLuminance(firstHex),
    relativeLuminance(secondHex),
  ].sort((a, b) => b - a);
  return (luminances[0] + 0.05) / (luminances[1] + 0.05);
}

function colorOf(tokens: TokenMap, name: string): string {
  const value = tokens[`color-${name}`];
  if (!value) {
    throw new Error(`Token --color-${name} is missing`);
  }
  return value;
}

function failingPairs(
  tokens: TokenMap,
  pairs: Pair[],
  minRatio: number,
): string[] {
  return pairs
    .filter(
      ([foreground, background]) =>
        contrastRatio(
          colorOf(tokens, foreground),
          colorOf(tokens, background),
        ) < minRatio,
    )
    .map(([foreground, background]) => `${foreground} on ${background}`);
}

function allFailures(tokens: TokenMap): string[] {
  return [
    ...failingPairs(tokens, TEXT_PAIRS, TEXT_MIN_RATIO),
    ...failingPairs(tokens, UI_PAIRS, UI_MIN_RATIO),
  ];
}

describe("theme tokens", () => {
  it("gives every light token a dark value", () => {
    const missingInDark = Object.keys(lightTokens).filter(
      (name) => !(name in darkTokens),
    );
    expect(missingInDark).toEqual([]);
  });
});

describe("contrast", () => {
  it("meets WCAG AA in dark mode for text and UI", () => {
    expect(allFailures(darkTokens)).toEqual([]);
  });

  it("fails in light mode only for the documented existing exceptions", () => {
    expect(allFailures(lightTokens).sort()).toEqual(
      [...KNOWN_LIGHT_MISSES].sort(),
    );
  });
});

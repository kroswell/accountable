import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

function findGitleaks() {
  if (process.platform === "win32") {
    const wingetPackages = join(
      homedir(),
      "AppData",
      "Local",
      "Microsoft",
      "WinGet",
      "Packages",
    );
    const candidate = join(
      wingetPackages,
      "Gitleaks.Gitleaks_Microsoft.Winget.Source_8wekyb3d8bbwe",
      "gitleaks.exe",
    );
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  return "gitleaks";
}

const gitleaks = findGitleaks();
const result = spawnSync(
  gitleaks,
  ["git", ".", "--redact", "--no-banner"],
  { stdio: "inherit" },
);

if (result.error) {
  console.error("gitleaks could not be started:", result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);

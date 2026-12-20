#!/usr/bin/env node
import * as p from "@clack/prompts";
import { downloadTemplate } from "giget";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(
  fs.readFileSync(path.join(__dirname, "package.json"), "utf8"),
);
const VERSION = pkg.version;

const MANIFEST_URL =
  "https://raw.githubusercontent.com/josiahdev1/create-josiah-templates/main/templates.json";

// Truecolor ANSI helpers
const rgb = (r, g, b, text) => `\x1b[38;2;${r};${g};${b}m${text}\x1b[0m`;
const c = {
  cyan: (s) => `\x1b[36m${s}\x1b[0m`,
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
};

function gradient(
  text,
  from = [45, 212, 191],
  mid = [168, 85, 247],
  to = [244, 114, 114],
) {
  const chars = [...text];
  const len = Math.max(chars.length - 1, 1);
  return chars
    .map((ch, i) => {
      if (ch === " ") return " ";
      const t = i / len;
      const [a, b, localT] =
        t < 0.5 ? [from, mid, t * 2] : [mid, to, (t - 0.5) * 2];
      return rgb(
        Math.round(a[0] + (b[0] - a[0]) * localT),
        Math.round(a[1] + (b[1] - a[1]) * localT),
        Math.round(a[2] + (b[2] - a[2]) * localT),
        ch,
      );
    })
    .join("");
}

const BANNER = [
  "     ██╗ ██████╗ ███████╗██╗ █████╗ ██╗  ██╗    ████████╗███████╗███╗   ███╗██████╗ ██╗      █████╗ ████████╗███████╗███████╗",
  "     ██║██╔═══██╗██╔════╝██║██╔══██╗██║  ██║    ╚══██╔══╝██╔════╝████╗ ████║██╔══██╗██║     ██╔══██╗╚══██╔══╝██╔════╝██╔════╝",
  "     ██║██║   ██║███████╗██║███████║███████║       ██║   █████╗  ██╔████╔██║██████╔╝██║     ███████║   ██║   █████╗  ███████╗",
  "██   ██║██║   ██║╚════██║██║██╔══██║██╔══██║       ██║   ██╔══╝  ██║╚██╔╝██║██╔═══╝ ██║     ██╔══██║   ██║   ██╔══╝  ╚════██║",
  "╚█████╔╝╚██████╔╝███████║██║██║  ██║██║  ██║       ██║   ███████╗██║ ╚═╝ ██║██║     ███████╗██║  ██║   ██║   ███████╗███████║",
  " ╚════╝  ╚═════╝ ╚══════╝╚═╝╚═╝  ╚═╝╚═╝  ╚═╝       ╚═╝   ╚══════╝╚═╝     ╚═╝╚═╝     ╚══════╝╚═╝  ╚═╝   ╚═╝   ╚══════╝╚══════╝",
];

function printHeader() {
  console.log();
  if ((process.stdout.columns || 120) >= 126) {
    for (const line of BANNER) console.log(gradient(line));
  } else {
    console.log("  " + c.bold(gradient("JOSIAH TEMPLATES")));
  }
  console.log(
    "  " +
      c.dim(
        `JOSIAH TEMPLATES v${VERSION} • The modern full-stack starter kit installer`,
      ),
  );
  console.log();
  console.log(
    `  ${c.yellow("⚡")} ${c.bold("JOSIAH TEMPLATES")}  ${gradient("████████████████████████████")}  ${c.dim(`[v${VERSION}]`)}`,
  );
  console.log();
}

async function loadTemplates() {
  // 1. Live fetch from GitHub (always up to date without republishing npm)
  try {
    const res = await fetch(MANIFEST_URL, {
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch {
    // Fall through to bundled copy
  }

  // 2. Local fallback (templates.json bundled in the npm package)
  const localPath = path.join(__dirname, "templates.json");
  if (fs.existsSync(localPath)) {
    return JSON.parse(fs.readFileSync(localPath, "utf8"));
  }

  throw new Error(
    "Could not load templates manifest from GitHub or local fallback.",
  );
}

function detectStackVersion(targetDir) {
  const pkgPath = path.join(targetDir, "package.json");
  if (fs.existsSync(pkgPath)) {
    const pJson = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    const deps = { ...pJson.dependencies, ...pJson.devDependencies };
    if (deps.next) return `Next.js ${deps.next}`;
    if (deps["@tauri-apps/api"]) return `Tauri ${deps["@tauri-apps/api"]}`;
  }

  const composerPath = path.join(targetDir, "composer.json");
  if (fs.existsSync(composerPath)) {
    const cJson = JSON.parse(fs.readFileSync(composerPath, "utf8"));
    const req = cJson.require || {};
    if (req["laravel/framework"]) return `Laravel ${req["laravel/framework"]}`;
  }

  const cargoPath = path.join(targetDir, "Cargo.toml");
  if (fs.existsSync(cargoPath)) {
    const cargo = fs.readFileSync(cargoPath, "utf8");
    const match = cargo.match(/^version\s*=\s*"([^"]+)"/m);
    if (match) return `Rust v${match[1]}`;
  }

  return null;
}

function runQuiet(cmd, cwd) {
  execSync(cmd, { cwd, stdio: "ignore" });
}

async function main() {
  printHeader();
  p.intro(c.cyan(c.bold("INITIALIZING PROJECT")));

  const fetchSpin = p.spinner();
  fetchSpin.start("Syncing available templates...");
  const templates = await loadTemplates();
  fetchSpin.stop(`Loaded ${templates.length} starter templates.`);

  const argName = process.argv[2]?.trim();
  const projectName =
    argName ||
    (await p.text({
      message: "Target directory:",
      placeholder: "my-client-app",
      validate: (v) => (!v?.trim() ? "Please enter a folder name." : undefined),
    }));

  if (p.isCancel(projectName)) return p.cancel("Cancelled.");

  const targetDir = path.resolve(process.cwd(), projectName);
  p.log.success(`Target directory: ${c.bold(projectName)}`);

  let chosen;
  while (true) {
    const selectedId = await p.select({
      message: "Choose your starter template:",
      options: templates.map((t) =>
        t.available
          ? {
              value: t.id,
              label: `${c.bold(t.badge)}  ${t.desc}`,
              hint: t.recommended ? "Available · Recommended" : "Available",
            }
          : {
              value: t.id,
              label: c.dim(`${t.badge}  ${t.desc}`),
              hint: "Coming soon",
            },
      ),
    });

    if (p.isCancel(selectedId)) return p.cancel("Cancelled.");

    const match = templates.find((t) => t.id === selectedId);
    if (!match?.available) {
      p.log.warn(
        `${c.bold(match.label)} is coming soon! Pick an available starter for now.`,
      );
      continue;
    }

    chosen = match;
    break;
  }

  const s = p.spinner();
  const start = Date.now();
  s.start(`Downloading ${chosen.label} template...`);

  await downloadTemplate(chosen.repo, {
    dir: targetDir,
    force: false,
  });

  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  s.stop(`Completed! ${c.dim(`(${elapsed}s)`)}`);

  const detected = detectStackVersion(targetDir);
  p.log.info(
    c.dim(
      `Cloned from ${chosen.repo}${detected ? ` · Detected ${detected}` : ""}`,
    ),
  );

  // Post-install setup
  const setup = p.spinner();
  setup.start("Running post-install setup...");
  const stepsDone = [];

  const ticketsDir = path.join(targetDir, "tickets");
  if (!fs.existsSync(ticketsDir)) {
    fs.mkdirSync(ticketsDir, { recursive: true });
    stepsDone.push("Created tickets/ directory");
  } else {
    stepsDone.push("Found tickets/ directory & AGENTS.md");
  }

  try {
    if (!fs.existsSync(path.join(targetDir, ".git"))) {
      runQuiet("git init", targetDir);
      runQuiet("git checkout -b dev", targetDir);
      stepsDone.push("Initialized Git repository on branch 'dev'");
    }
  } catch {
    // Git not installed
  }

  setup.stop("Post-install setup finished!");
  for (const line of stepsDone) p.log.success(line);

  if (chosen.installCmd) {
    const shouldInstall = await p.confirm({
      message: `Run ${c.cyan(chosen.installCmd)} now?`,
      initialValue: true,
    });

    if (!p.isCancel(shouldInstall) && shouldInstall) {
      const depSpin = p.spinner();
      depSpin.start(`Running ${chosen.installCmd}...`);
      try {
        runQuiet(chosen.installCmd, targetDir);
        depSpin.stop("Dependencies installed!");
      } catch {
        depSpin.stop(
          c.yellow(
            `Skipped (${chosen.installCmd} failed — run it manually inside ${projectName})`,
          ),
        );
      }
    }
  }

  p.log.success(
    `${c.green(c.bold("SUCCESS!"))} Project created in ${c.bold(projectName + "/")}`,
  );
  p.note(`cd ${projectName}\ngit checkout dev\n${chosen.devCmd}`, "Next steps");
  p.outro(gradient("Happy hacking!") + " 🚀");
}

main().catch((err) => {
  p.log.error(err.message || String(err));
  process.exit(1);
});

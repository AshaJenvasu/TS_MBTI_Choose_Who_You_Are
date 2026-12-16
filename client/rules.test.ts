import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

// Rules of CLAUDE.md that a machine can hold. Each scanner takes the folder as an argument,
// so the "does it catch a bad case" tests run on a fixture in the temp dir, never on src.
const CLIENT_DIR = fileURLToPath(new URL(".", import.meta.url));

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

/** Folders of the app router whose route path starts with /api (route groups in () do not count). */
function apiRouteDirs(appDir: string): string[] {
  const found: string[] = [];
  const visit = (dir: string, isRoot: boolean) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const isGroup = entry.name.startsWith("(") && entry.name.endsWith(")");
      if (isRoot && entry.name === "api") found.push(join(dir, entry.name));
      visit(join(dir, entry.name), isRoot && isGroup);
    }
  };
  visit(appDir, true);
  return found;
}

const COLOUR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\(/;

/** App source (not tests) that writes a colour value. Colours live in app/globals.css only. */
function colourLiterals(dir: string): string[] {
  return walk(dir)
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .filter((file) => COLOUR_LITERAL.test(readFileSync(file, "utf8")))
    .map((file) => relative(dir, file).replaceAll("\\", "/"));
}

const scratch: string[] = [];
function fixture(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "client-rules-"));
  scratch.push(dir);
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(dir, name, ".."), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}
afterAll(() => {
  for (const dir of scratch) rmSync(dir, { recursive: true, force: true });
});

describe("rule: no page or route starts with /api (ADR-007)", () => {
  it("the scanner finds app/api and (group)/api, not apiary or nested api", () => {
    const dir = fixture({
      "api/route.ts": "",
      "(site)/api/route.ts": "",
      "apiary/page.tsx": "",
      "quiz/api/page.tsx": "",
    });
    expect(apiRouteDirs(dir).map((d) => relative(dir, d).replaceAll("\\", "/")).sort()).toEqual([
      "(site)/api",
      "api",
    ]);
  });

  it("client/app has none", () => {
    expect(apiRouteDirs(join(CLIENT_DIR, "app"))).toEqual([]);
  });
});

describe("rule: components use tokens, never a colour value", () => {
  it("the scanner finds hex, rgb(), hsl() and oklch(), not a plain id", () => {
    const dir = fixture({
      "a.tsx": 'const x = "#241719";',
      "b.tsx": 'const y = "text-[#f6ecdd]";',
      "c.ts": "const z = `rgb(0 0 0)`;",
      "d.tsx": "const w = 'oklch(50% 0 0)';",
      "ok.tsx": 'const link = "#main-content"; const c = "bg-base-100 text-muted";',
      "skipped.test.tsx": 'const t = "#ffffff";',
    });
    expect(colourLiterals(dir).sort()).toEqual(["a.tsx", "b.tsx", "c.ts", "d.tsx"]);
  });

  it.each(["app", "features", "shared"])("client/%s has none", (folder) => {
    expect(colourLiterals(join(CLIENT_DIR, folder))).toEqual([]);
  });
});

describe("rule: nothing in the app logs (a guest token must never reach a log)", () => {
  const CONSOLE_CALL = /\bconsole\s*\./;

  function appSourceWithConsole(dir: string): string[] {
    return walk(dir)
      .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
      .filter((file) => CONSOLE_CALL.test(readFileSync(file, "utf8")))
      .map((file) => relative(dir, file).replaceAll("\\", "/"));
  }

  it("the scanner finds console.log/error, not a word that only contains it", () => {
    const dir = fixture({
      "a.ts": 'console.log("x");',
      "b.tsx": "console.error(e);",
      "ok.ts": 'const consoleLike = "x"; // the console is not used',
      "skipped.test.ts": "console.log(1);",
    });
    expect(appSourceWithConsole(dir).sort()).toEqual(["a.ts", "b.tsx"]);
  });

  it.each(["app", "features", "shared"])("client/%s has none", (folder) => {
    expect(appSourceWithConsole(join(CLIENT_DIR, folder))).toEqual([]);
  });
});

describe("rule: the verify script runs test, then typecheck, and stops at the first failure", () => {
  it("package.json has it, joined with && in that order", () => {
    const pkg = JSON.parse(readFileSync(join(CLIENT_DIR, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts.verify).toBe("bun run test && bun run typecheck");
  });
});

describe("rule: Button is a client component", () => {
  // It wraps onClick in a function. A server screen (design-screen) renders it, and React then
  // fails at request time with "Event handlers cannot be passed to Client Component props".
  it("shared/ui/button.tsx starts with 'use client'", () => {
    const source = readFileSync(join(CLIENT_DIR, "shared/ui/button.tsx"), "utf8");
    expect(source.trimStart().startsWith('"use client"')).toBe(true);
  });
});

describe("rule: the FE-0 smoke page is gone", () => {
  it("no questions-smoke file is left in the client", () => {
    const left = ["app", "features", "shared"].flatMap((folder) =>
      walk(join(CLIENT_DIR, folder)).filter((file) => file.includes("questions-smoke")),
    );
    expect(left.map((file) => relative(CLIENT_DIR, file))).toEqual([]);
  });
});

describe("rule: text stays readable on every house colour (DESIGN.md, contrast >= 4.5:1)", () => {
  const css = readFileSync(join(CLIENT_DIR, "app/globals.css"), "utf8");
  const token = (pattern: RegExp): string => {
    const found = css.match(pattern)?.[1];
    if (!found) throw new Error(`globals.css has no ${pattern}`);
    return found;
  };
  const hex = (name: string) => token(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  const rgb = (value: string) => [1, 3, 5].map((i) => Number.parseInt(value.slice(i, i + 2), 16));
  const luminance = (channels: number[]) => {
    const [r, g, b] = channels.map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
  };
  const contrast = (a: number[], b: number[]) => {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
  };

  const share = Number(token(/color-mix\(\s*in srgb,\s*var\(--color-house\)\s*(\d+)%,\s*var\(--color-base-100\)\s*\)/));
  const night = rgb(hex("base-100"));

  it.each(["Foxwit", "Moonmoth", "Wolfward", "Swiftwing"])("%s", (house) => {
    const colour = rgb(token(new RegExp(`\\[data-house="${house}"\\]\\s*\\{[^}]*--color-house:\\s*(#[0-9a-fA-F]{6})`)));
    const page = colour.map((c, i) => Math.round((c * share) / 100 + (night[i] ?? 0) * (1 - share / 100)));
    expect(share).toBe(28);
    expect(contrast(rgb(hex("base-content")), page)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(rgb(hex("muted")), page)).toBeGreaterThanOrEqual(4.5);
  });
});


import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

const rootDir = path.resolve(import.meta.dirname, "..");

describe("local dev scripts", () => {
  test("start script clears frontend and backend ports before starting dev server", () => {
    const script = fs.readFileSync(path.join(rootDir, "scripts/start-dev.sh"), "utf8");

    expect(script).toContain("5173");
    expect(script).toContain("8787");
    expect(script).toContain("lsof -ti tcp:");
    expect(script).toContain("kill");
    expect(script).toContain("npm run dev");
  });

  test("stop script clears frontend and backend ports", () => {
    const script = fs.readFileSync(path.join(rootDir, "scripts/stop-dev.sh"), "utf8");

    expect(script).toContain("5173");
    expect(script).toContain("8787");
    expect(script).toContain("lsof -ti tcp:");
    expect(script).toContain("kill");
  });
});

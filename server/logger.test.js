import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { createFileLogger } from "./logger.js";

let tempDir;

describe("file logger", () => {
  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-topic-logs-"));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  test("writes JSON lines into a date based log file", () => {
    const logger = createFileLogger({
      logRoot: tempDir,
      now: () => new Date("2026-06-28T10:11:12.000Z"),
    });

    logger.info("frontend_request", { input: { topic: "选题" } });

    const logFile = path.join(tempDir, "2026-06-28", "app.log");
    const lines = fs.readFileSync(logFile, "utf8").trim().split("\n");

    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({
      level: "info",
      event: "frontend_request",
      data: { input: { topic: "选题" } },
    });
  });

  test("redacts api keys from log payloads", () => {
    const logger = createFileLogger({
      logRoot: tempDir,
      now: () => new Date("2026-06-28T10:11:12.000Z"),
    });

    logger.info("model_input", {
      headers: { Authorization: "Bearer secret-key" },
      DEEPSEEK_API_KEY: "secret-key",
    });

    const content = fs.readFileSync(path.join(tempDir, "2026-06-28", "app.log"), "utf8");

    expect(content).not.toContain("secret-key");
    expect(content).toContain("[REDACTED]");
  });
});

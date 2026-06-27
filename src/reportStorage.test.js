import { beforeEach, describe, expect, test } from "vitest";
import { loadReportHistory, saveReportToHistory } from "./reportStorage.js";

const historyItem = {
  id: "report-1",
  savedAt: "2026-06-28 02:30",
  input: { topic: "小红书博主如何接到第一单？" },
  report: { score: 88, verdict: "值得优先做" },
};

describe("reportStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("saves and loads report history from localStorage", () => {
    saveReportToHistory(historyItem);

    expect(loadReportHistory()).toEqual([historyItem]);
  });

  test("does not duplicate an already saved report id", () => {
    saveReportToHistory(historyItem);
    saveReportToHistory({ ...historyItem, savedAt: "2026-06-28 02:31" });

    expect(loadReportHistory()).toHaveLength(1);
    expect(loadReportHistory()[0].savedAt).toBe("2026-06-28 02:31");
  });

  test("returns empty history when localStorage content is corrupted", () => {
    localStorage.setItem("ai-topic-report-history", "not-json");

    expect(loadReportHistory()).toEqual([]);
  });
});

import { beforeEach, describe, expect, test } from "vitest";
import { deleteReportFromHistory, loadReportHistory, MAX_REPORT_HISTORY, saveReportToHistory } from "./reportStorage.js";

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

  test("does not save a new report when history reaches the limit", () => {
    for (let index = 0; index < MAX_REPORT_HISTORY; index += 1) {
      saveReportToHistory({ ...historyItem, id: `report-${index}` });
    }

    const result = saveReportToHistory({ ...historyItem, id: "report-over-limit" });

    expect(result.ok).toBe(false);
    expect(result.reason).toBe("REPORT_HISTORY_LIMIT_EXCEEDED");
    expect(loadReportHistory()).toHaveLength(MAX_REPORT_HISTORY);
  });

  test("updates an existing report even when history reaches the limit", () => {
    for (let index = 0; index < MAX_REPORT_HISTORY; index += 1) {
      saveReportToHistory({ ...historyItem, id: `report-${index}` });
    }

    const result = saveReportToHistory({ ...historyItem, id: "report-0", savedAt: "2026-06-28 03:30" });

    expect(result.ok).toBe(true);
    expect(loadReportHistory()).toHaveLength(MAX_REPORT_HISTORY);
    expect(loadReportHistory().find((item) => item.id === "report-0").savedAt).toBe("2026-06-28 03:30");
  });

  test("deletes a report from history", () => {
    saveReportToHistory(historyItem);

    expect(deleteReportFromHistory(historyItem.id)).toEqual([]);
    expect(loadReportHistory()).toEqual([]);
  });

  test("backfills missing input for legacy history records", () => {
    localStorage.setItem(
      "ai-topic-report-history",
      JSON.stringify([{ id: "legacy", savedAt: "2026-06-28 03:40", report: { score: 70 } }]),
    );

    expect(loadReportHistory({ fallbackInput: { topic: "默认选题" } })[0].input).toEqual({ topic: "默认选题" });
  });
});

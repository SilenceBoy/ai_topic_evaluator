export const REPORT_HISTORY_KEY = "ai-topic-report-history";
export const MAX_REPORT_HISTORY = 10;

function normalizeHistoryItem(item, fallbackInput) {
  return {
    ...item,
    input: item.input ?? fallbackInput ?? {},
  };
}

export function loadReportHistory({ fallbackInput } = {}) {
  try {
    const value = localStorage.getItem(REPORT_HISTORY_KEY);
    const history = JSON.parse(value || "[]");
    if (!Array.isArray(history)) return [];

    const hasMissingInput = history.some((item) => !item.input);
    const normalizedHistory = history.map((item) => normalizeHistoryItem(item, fallbackInput));

    if (hasMissingInput) {
      localStorage.setItem(REPORT_HISTORY_KEY, JSON.stringify(normalizedHistory));
    }

    return normalizedHistory;
  } catch {
    return [];
  }
}

export function saveReportToHistory(item) {
  const history = loadReportHistory({ fallbackInput: item.input });
  const existingIndex = history.findIndex((entry) => entry.id === item.id);

  if (existingIndex < 0 && history.length >= MAX_REPORT_HISTORY) {
    return {
      ok: false,
      reason: "REPORT_HISTORY_LIMIT_EXCEEDED",
      history,
    };
  }

  const nextItem = normalizeHistoryItem(item, item.input);
  const nextHistory = existingIndex >= 0 ? history.map((entry, index) => (index === existingIndex ? nextItem : entry)) : [nextItem, ...history];

  localStorage.setItem(REPORT_HISTORY_KEY, JSON.stringify(nextHistory));
  return {
    ok: true,
    history: nextHistory,
  };
}

export function deleteReportFromHistory(id) {
  const nextHistory = loadReportHistory().filter((entry) => entry.id !== id);
  localStorage.setItem(REPORT_HISTORY_KEY, JSON.stringify(nextHistory));
  return nextHistory;
}

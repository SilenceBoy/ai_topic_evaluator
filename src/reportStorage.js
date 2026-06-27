export const REPORT_HISTORY_KEY = "ai-topic-report-history";

export function loadReportHistory() {
  try {
    const value = localStorage.getItem(REPORT_HISTORY_KEY);
    const history = JSON.parse(value || "[]");
    return Array.isArray(history) ? history : [];
  } catch {
    return [];
  }
}

export function saveReportToHistory(item) {
  const history = loadReportHistory();
  const existingIndex = history.findIndex((entry) => entry.id === item.id);
  const nextHistory = existingIndex >= 0 ? history.map((entry, index) => (index === existingIndex ? item : entry)) : [item, ...history];

  localStorage.setItem(REPORT_HISTORY_KEY, JSON.stringify(nextHistory));
  return nextHistory;
}

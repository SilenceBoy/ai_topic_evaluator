export async function requestTopicEvaluation(input) {
  const response = await fetch("/api/topic-evaluation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.error?.message || "评估报告生成失败");
  }

  if (!data?.report) {
    throw new Error("后端未返回评估报告");
  }

  return data.report;
}

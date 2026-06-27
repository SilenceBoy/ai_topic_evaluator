export class TopicEvaluationError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "TopicEvaluationError";
    this.code = code;
    this.details = details;
  }
}

const requiredInputFields = ["topic", "audience", "platform", "format", "monetization"];

const requiredReportFields = [
  "score",
  "verdict",
  "level",
  "tags",
  "summary",
  "metrics",
  "titles",
  "hook",
  "checks",
  "paths",
  "risks",
  "finalSummary",
];

export function validateTopicInput(input = {}) {
  const normalized = {
    topic: String(input.topic ?? "").trim(),
    audience: String(input.audience ?? "").trim(),
    platform: String(input.platform ?? "").trim(),
    format: String(input.format ?? "").trim(),
    monetization: String(input.monetization ?? "").trim(),
    notes: String(input.notes ?? "").trim(),
  };

  if (!normalized.topic) {
    throw new TopicEvaluationError("INVALID_INPUT", "内容选题标题不能为空", { field: "topic" });
  }

  for (const field of requiredInputFields.slice(1)) {
    if (!normalized[field]) {
      throw new TopicEvaluationError("INVALID_INPUT", `${field} 不能为空`, { field });
    }
  }

  return normalized;
}

export function buildEvaluationPrompt(input) {
  const topic = validateTopicInput(input);

  return [
    "你是一名资深内容商业化策略顾问，请评估用户给出的内容选题是否值得做、如何优化、如何变现。",
    "",
    "用户输入：",
    `- 内容选题标题：${topic.topic}`,
    `- 目标人群：${topic.audience}`,
    `- 平台：${topic.platform}`,
    `- 内容形式：${topic.format}`,
    `- 变现方式：${topic.monetization}`,
    `- 补充说明：${topic.notes || "无"}`,
    "",
    "请只返回 JSON，不要使用 Markdown，不要输出解释文字。JSON 必须符合下面结构：",
    JSON.stringify(
      {
        score: "0-100 的整数",
        verdict: "一句话结论，例如：值得优先做 / 可优化后做 / 谨慎验证后做",
        level: "潜力等级，例如：高潜力 / 中等偏上 / 需要打磨",
        tags: ["平台", "变现方式", "见效周期"],
        summary: "评估摘要，80-140 字",
        metrics: ["6 个 0-100 整数，对应受众明确度、痛点强度、传播潜力、转化潜力、差异化空间、执行难度"],
        titles: ["3 个标题建议"],
        hook: "一个内容开头钩子",
        checks: ["3 个钩子有效性检查点"],
        paths: [
          ["路径标题 1", "路径说明"],
          ["路径标题 2", "路径说明"],
          ["路径标题 3", "路径说明"],
        ],
        risks: ["至少 2 条风险提醒"],
        finalSummary: "最终总结，80-140 字",
      },
      null,
      2,
    ),
  ].join("\n");
}

export function parseEvaluationResponse(raw) {
  const text = typeof raw === "string" ? raw : JSON.stringify(raw);
  let parsed;

  try {
    parsed = JSON.parse(stripJsonFence(text));
  } catch (error) {
    throw new TopicEvaluationError("MODEL_JSON_INVALID", "模型返回不是合法 JSON", { cause: error.message });
  }

  return validateReportShape(parsed);
}

export function validateReportShape(report) {
  const missing = requiredReportFields.filter((field) => !isValidReportField(field, report?.[field]));

  if (missing.length > 0) {
    throw new TopicEvaluationError("MODEL_REPORT_INVALID", `模型返回结构缺少有效字段: ${missing.join(", ")}`, { missing });
  }

  return {
    score: clampInteger(report.score, 0, 100),
    verdict: report.verdict.trim(),
    level: report.level.trim(),
    tags: report.tags.map((item) => String(item).trim()).filter(Boolean),
    summary: report.summary.trim(),
    metrics: report.metrics.map((item) => clampInteger(item, 0, 100)),
    titles: report.titles.map((item) => String(item).trim()).filter(Boolean),
    hook: report.hook.trim(),
    checks: report.checks.map((item) => String(item).trim()).filter(Boolean),
    paths: report.paths.map(([title, body]) => [String(title).trim(), String(body).trim()]),
    risks: report.risks.map((item) => String(item).trim()).filter(Boolean),
    finalSummary: report.finalSummary.trim(),
  };
}

function stripJsonFence(text) {
  return text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function isValidReportField(field, value) {
  if (field === "score") return Number.isFinite(Number(value));
  if (["tags", "metrics", "titles", "checks", "risks"].includes(field)) return Array.isArray(value) && value.length > 0;
  if (field === "paths") {
    return Array.isArray(value) && value.length > 0 && value.every((item) => Array.isArray(item) && item.length === 2 && item.every((part) => String(part).trim()));
  }
  return typeof value === "string" && value.trim().length > 0;
}

function clampInteger(value, min, max) {
  const number = Math.round(Number(value));
  return Math.max(min, Math.min(max, number));
}

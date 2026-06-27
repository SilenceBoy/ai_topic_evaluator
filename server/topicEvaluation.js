import { topicEvaluationPromptConfig } from "./prompts/topicEvaluationPrompt.js";
import { topicSuggestionPromptConfig } from "./prompts/topicSuggestionPrompt.js";

export class TopicEvaluationError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "TopicEvaluationError";
    this.code = code;
    this.details = details;
  }
}

const requiredInputFields = ["topic", "audience", "platform", "format", "monetization"];
const suggestionFields = ["topic", "audience", "platform", "format", "monetization", "notes"];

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

export function validateSuggestionInput(input = {}) {
  return {
    topic: String(input.topic ?? "").trim(),
    audience: String(input.audience ?? "").trim(),
    platform: String(input.platform ?? "").trim(),
    format: String(input.format ?? "").trim(),
    monetization: String(input.monetization ?? "").trim(),
    notes: String(input.notes ?? "").trim(),
  };
}

export function buildEvaluationPrompt(input) {
  const topic = validateTopicInput(input);
  const config = topicEvaluationPromptConfig;

  return [
    config.roleInstruction,
    "",
    "评估偏好：",
    ...config.editingGuidance.map((item) => `- ${item}`),
    "",
    "用户输入：",
    `- 内容选题标题：${topic.topic}`,
    `- 目标人群：${topic.audience}`,
    `- 平台：${topic.platform}`,
    `- 内容形式：${topic.format}`,
    `- 变现方式：${topic.monetization}`,
    `- 补充说明：${topic.notes || "无"}`,
    "",
    config.outputInstruction,
    JSON.stringify(config.outputSchema, null, 2),
  ].join("\n");
}

export function buildSuggestionPrompt(input = {}) {
  const normalized = validateSuggestionInput(input);
  const config = topicSuggestionPromptConfig;

  return [
    config.roleInstruction,
    "",
    "补全规则：",
    ...config.fallbackGuidance.map((item) => `- ${item}`),
    "",
    "用户已填写的信息：",
    `- 内容选题标题：${normalized.topic || "未填写"}`,
    `- 目标人群：${normalized.audience || "未填写"}`,
    `- 平台：${normalized.platform || "未填写"}`,
    `- 内容形式：${normalized.format || "未填写"}`,
    `- 变现方式：${normalized.monetization || "未填写"}`,
    `- 补充说明：${normalized.notes || "未填写"}`,
    "",
    config.outputInstruction,
    JSON.stringify(config.outputSchema, null, 2),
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

export function parseSuggestionResponse(raw) {
  const text = typeof raw === "string" ? raw : JSON.stringify(raw);
  let parsed;

  try {
    parsed = JSON.parse(stripJsonFence(text));
  } catch (error) {
    throw new TopicEvaluationError("MODEL_JSON_INVALID", "模型返回不是合法 JSON", { cause: error.message });
  }

  const missing = suggestionFields.filter((field) => typeof parsed?.[field] !== "string" || parsed[field].trim().length === 0);
  if (missing.length > 0) {
    throw new TopicEvaluationError("MODEL_SUGGESTION_INVALID", `模型返回结构缺少有效补全字段: ${missing.join(", ")}`, { missing });
  }

  return {
    topic: parsed.topic.trim(),
    audience: parsed.audience.trim(),
    platform: parsed.platform.trim(),
    format: parsed.format.trim(),
    monetization: parsed.monetization.trim(),
    notes: parsed.notes.trim(),
  };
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

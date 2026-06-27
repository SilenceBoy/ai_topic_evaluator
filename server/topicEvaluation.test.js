import { describe, expect, test } from "vitest";
import {
  buildEvaluationPrompt,
  buildSuggestionPrompt,
  parseEvaluationResponse,
  parseSuggestionResponse,
  validateSuggestionInput,
  validateTopicInput,
} from "./topicEvaluation.js";
import { topicEvaluationPromptConfig } from "./prompts/topicEvaluationPrompt.js";

const validInput = {
  topic: "小红书博主如何从 0 到 1 接到第一单？",
  audience: "小红书新手博主、内容创作者",
  platform: "小红书",
  format: "图文教程",
  monetization: "品牌合作",
  notes: "希望输出标题建议、钩子和变现路径。",
};

const validReport = {
  score: 88,
  verdict: "值得优先做",
  level: "高潜力",
  tags: ["小红书", "品牌合作", "中期见效"],
  summary: "受众明确，痛点强，适合用案例和步骤切入。",
  metrics: [90, 89, 86, 84, 78, 72],
  titles: ["新手接第一单完整流程", "从 0 到第一单实操清单", "小红书接单避坑指南"],
  hook: "第一单不是靠粉丝多，而是靠信任路径。",
  checks: ["制造结果反差", "明确执行步骤", "承接商业转化"],
  paths: [
    ["建立信任", "发布案例复盘和避坑清单。"],
    ["小单切入", "用模板或诊断降低决策门槛。"],
    ["放大收益", "沉淀课程或咨询流程。"],
  ],
  risks: ["同质化高，需要强化个人案例。"],
  finalSummary: "该选题值得优先验证，重点优化标题和转化承接。",
};

describe("topic evaluation domain", () => {
  test("rejects an empty topic", () => {
    expect(() => validateTopicInput({ ...validInput, topic: "   " })).toThrow("内容选题标题不能为空");
  });

  test("normalizes valid input fields", () => {
    expect(validateTopicInput({ ...validInput, topic: "  选题标题  " })).toMatchObject({
      topic: "选题标题",
      audience: validInput.audience,
      platform: validInput.platform,
      format: validInput.format,
      monetization: validInput.monetization,
      notes: validInput.notes,
    });
  });

  test("builds a prompt containing every user field and strict JSON contract", () => {
    const prompt = buildEvaluationPrompt(validInput);

    expect(prompt).toContain(validInput.topic);
    expect(prompt).toContain(validInput.audience);
    expect(prompt).toContain(validInput.platform);
    expect(prompt).toContain(validInput.format);
    expect(prompt).toContain(validInput.monetization);
    expect(prompt).toContain(validInput.notes);
    expect(prompt).toContain("只返回 JSON");
    expect(prompt).toContain("score");
    expect(prompt).toContain("finalSummary");
  });

  test("builds the prompt from the editable prompt config", () => {
    const prompt = buildEvaluationPrompt(validInput);

    expect(prompt).toContain(topicEvaluationPromptConfig.roleInstruction);
    expect(prompt).toContain(topicEvaluationPromptConfig.outputInstruction);
    expect(prompt).toContain(topicEvaluationPromptConfig.editingGuidance[0]);
  });

  test("parses a valid model JSON report", () => {
    const parsed = parseEvaluationResponse(JSON.stringify(validReport));

    expect(parsed).toEqual(validReport);
  });

  test("returns a diagnostic error for non JSON model output", () => {
    expect(() => parseEvaluationResponse("这不是 JSON")).toThrow("模型返回不是合法 JSON");
  });

  test("returns a diagnostic error when model report misses required fields", () => {
    expect(() => parseEvaluationResponse(JSON.stringify({ ...validReport, titles: [] }))).toThrow("模型返回结构缺少有效字段: titles");
  });

  test("normalizes partial suggestion input without requiring fields", () => {
    expect(validateSuggestionInput({ topic: "  小红书定位  " })).toEqual({
      topic: "小红书定位",
      audience: "",
      platform: "",
      format: "",
      monetization: "",
      notes: "",
    });
  });

  test("builds a suggestion prompt that accepts empty input and asks for complete fields", () => {
    const prompt = buildSuggestionPrompt({ topic: "小红书定位" });

    expect(prompt).toContain("小红书定位");
    expect(prompt).toContain("目标人群");
    expect(prompt).toContain("内容形式");
    expect(prompt).toContain("只返回 JSON");
    expect(prompt).toContain("topic");
    expect(prompt).toContain("monetization");
  });

  test("parses a valid model JSON suggestion", () => {
    const suggestion = {
      topic: "小红书新人如何用 7 天完成账号定位？",
      audience: "小红书新手博主、内容创作者、自由职业者",
      platform: "小红书",
      format: "图文教程（步骤拆解 + 案例）",
      monetization: "知识付费",
      notes: "适合用定位模板承接转化。",
    };

    expect(parseSuggestionResponse(JSON.stringify(suggestion))).toEqual(suggestion);
  });

  test("returns a diagnostic error when model suggestion misses required fields", () => {
    expect(() => parseSuggestionResponse(JSON.stringify({ topic: "只有标题" }))).toThrow("模型返回结构缺少有效补全字段");
  });
});

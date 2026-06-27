import request from "supertest";
import { describe, expect, test, vi } from "vitest";
import { createApp } from "./app.js";
import { TopicEvaluationError } from "./topicEvaluation.js";

const validInput = {
  topic: "小红书博主如何从 0 到 1 接到第一单？",
  audience: "小红书新手博主、内容创作者",
  platform: "小红书",
  format: "图文教程",
  monetization: "品牌合作",
  notes: "希望输出标题建议、钩子和变现路径。",
};

const report = {
  score: 88,
  verdict: "值得优先做",
  level: "高潜力",
  tags: ["小红书", "品牌合作", "中期见效"],
  summary: "受众明确，痛点强，适合用案例和步骤切入。",
  metrics: [90, 89, 86, 84, 78, 72],
  titles: ["新手接第一单完整流程"],
  hook: "第一单不是靠粉丝多，而是靠信任路径。",
  checks: ["制造结果反差"],
  paths: [["建立信任", "发布案例复盘和避坑清单。"]],
  risks: ["同质化高，需要强化个人案例。"],
  finalSummary: "该选题值得优先验证，重点优化标题和转化承接。",
};

const suggestion = {
  topic: "小红书新人如何用 7 天完成账号定位？",
  audience: "小红书新手博主、内容创作者、自由职业者",
  platform: "小红书",
  format: "图文教程（步骤拆解 + 案例）",
  monetization: "知识付费",
  notes: "适合用定位模板承接转化。",
};

describe("topic evaluation API", () => {
  test("returns a generated report", async () => {
    const deepSeekClient = { evaluateTopic: vi.fn().mockResolvedValue(report) };
    const logger = { info: vi.fn(), error: vi.fn() };
    const app = createApp({ deepSeekClient, logger });

    const response = await request(app).post("/api/topic-evaluation").send({ ...validInput, topic: `  ${validInput.topic}  ` });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ report });
    expect(deepSeekClient.evaluateTopic).toHaveBeenCalledWith({ ...validInput, topic: validInput.topic });
    expect(logger.info).toHaveBeenCalledWith("frontend_request", expect.objectContaining({ input: expect.objectContaining({ topic: validInput.topic }) }));
    expect(logger.info).toHaveBeenCalledWith("frontend_response", expect.objectContaining({ report }));
  });

  test("returns 400 for empty topic", async () => {
    const deepSeekClient = { evaluateTopic: vi.fn() };
    const app = createApp({ deepSeekClient });

    const response = await request(app).post("/api/topic-evaluation").send({ ...validInput, topic: "" });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: "INVALID_INPUT",
      message: "内容选题标题不能为空",
    });
    expect(deepSeekClient.evaluateTopic).not.toHaveBeenCalled();
  });

  test("returns a clear setup error when DeepSeek API key is missing", async () => {
    const app = createApp({ env: {} });

    const response = await request(app).post("/api/topic-evaluation").send(validInput);

    expect(response.status).toBe(500);
    expect(response.body.error).toMatchObject({
      code: "DEEPSEEK_API_KEY_MISSING",
      message: "请在 .env 中设置 DEEPSEEK_API_KEY",
    });
  });

  test("returns 502 when DeepSeek request fails", async () => {
    const deepSeekClient = {
      evaluateTopic: vi.fn().mockRejectedValue(new TopicEvaluationError("DEEPSEEK_REQUEST_FAILED", "DeepSeek 请求失败")),
    };
    const logger = { info: vi.fn(), error: vi.fn() };
    const app = createApp({ deepSeekClient, logger });

    const response = await request(app).post("/api/topic-evaluation").send(validInput);

    expect(response.status).toBe(502);
    expect(response.body.error).toMatchObject({
      code: "DEEPSEEK_REQUEST_FAILED",
      message: "DeepSeek 请求失败",
    });
    expect(logger.error).toHaveBeenCalledWith("frontend_error", expect.objectContaining({ error: expect.objectContaining({ code: "DEEPSEEK_REQUEST_FAILED" }) }));
  });

  test("returns 502 when model report format is invalid", async () => {
    const deepSeekClient = {
      evaluateTopic: vi.fn().mockRejectedValue(new TopicEvaluationError("MODEL_REPORT_INVALID", "模型返回结构缺少有效字段: titles")),
    };
    const app = createApp({ deepSeekClient });

    const response = await request(app).post("/api/topic-evaluation").send(validInput);

    expect(response.status).toBe(502);
    expect(response.body.error).toMatchObject({
      code: "MODEL_REPORT_INVALID",
      message: "模型返回结构缺少有效字段: titles",
    });
  });
});

describe("topic suggestion API", () => {
  test("returns an AI generated input suggestion from partial input", async () => {
    const deepSeekClient = {
      suggestTopicInput: vi.fn().mockResolvedValue(suggestion),
    };
    const logger = { info: vi.fn(), error: vi.fn() };
    const app = createApp({ deepSeekClient, logger });

    const response = await request(app).post("/api/topic-suggestion").send({ topic: "  小红书定位  " });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ suggestion });
    expect(deepSeekClient.suggestTopicInput).toHaveBeenCalledWith({
      topic: "小红书定位",
      audience: "",
      platform: "",
      format: "",
      monetization: "",
      notes: "",
    });
    expect(logger.info).toHaveBeenCalledWith("frontend_suggestion_request", expect.objectContaining({ input: expect.objectContaining({ topic: "小红书定位" }) }));
    expect(logger.info).toHaveBeenCalledWith("frontend_suggestion_response", expect.objectContaining({ suggestion }));
  });

  test("returns an AI generated input suggestion when input is empty", async () => {
    const deepSeekClient = {
      suggestTopicInput: vi.fn().mockResolvedValue(suggestion),
    };
    const app = createApp({ deepSeekClient });

    const response = await request(app).post("/api/topic-suggestion").send({});

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ suggestion });
    expect(deepSeekClient.suggestTopicInput).toHaveBeenCalledWith({
      topic: "",
      audience: "",
      platform: "",
      format: "",
      monetization: "",
      notes: "",
    });
  });

  test("returns 502 when suggestion model output is invalid", async () => {
    const deepSeekClient = {
      suggestTopicInput: vi.fn().mockRejectedValue(new TopicEvaluationError("MODEL_SUGGESTION_INVALID", "模型返回结构缺少有效补全字段: audience")),
    };
    const app = createApp({ deepSeekClient });

    const response = await request(app).post("/api/topic-suggestion").send({});

    expect(response.status).toBe(502);
    expect(response.body.error).toMatchObject({
      code: "MODEL_SUGGESTION_INVALID",
      message: "模型返回结构缺少有效补全字段: audience",
    });
  });
});

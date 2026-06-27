import { describe, expect, test, vi } from "vitest";
import { createDeepSeekClient } from "./deepseekClient.js";

const input = {
  topic: "小红书博主如何从 0 到 1 接到第一单？",
  audience: "小红书新手博主",
  platform: "小红书",
  format: "图文教程",
  monetization: "品牌合作",
  notes: "",
};

const modelReport = {
  score: 88,
  verdict: "值得优先做",
  level: "高潜力",
  tags: ["小红书"],
  summary: "摘要",
  metrics: [90, 88, 86, 84, 80, 72],
  titles: ["标题"],
  hook: "钩子",
  checks: ["检查"],
  paths: [["路径", "说明"]],
  risks: ["风险"],
  finalSummary: "总结",
};

const modelSuggestion = {
  topic: "小红书新人如何用 7 天完成账号定位？",
  audience: "小红书新手博主、内容创作者、自由职业者",
  platform: "小红书",
  format: "图文教程（步骤拆解 + 案例）",
  monetization: "知识付费",
  notes: "适合用定位模板承接转化。",
};

describe("DeepSeek client logging", () => {
  test("logs model input and output without exposing the api key", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ choices: [{ message: { content: JSON.stringify(modelReport) } }] }),
    });
    const logger = { info: vi.fn(), error: vi.fn() };
    const client = createDeepSeekClient({
      env: {
        DEEPSEEK_API_KEY: "secret-key",
        DEEPSEEK_BASE_URL: "https://api.deepseek.com",
        DEEPSEEK_MODEL: "deepseek-chat",
      },
      fetchImpl,
      logger,
    });

    await client.evaluateTopic(input);

    expect(logger.info).toHaveBeenCalledWith("model_input", expect.objectContaining({ model: "deepseek-chat", prompt: expect.stringContaining(input.topic) }));
    expect(logger.info).toHaveBeenCalledWith("model_output", expect.objectContaining({ content: JSON.stringify(modelReport) }));
    expect(JSON.stringify(logger.info.mock.calls)).not.toContain("secret-key");
  });

  test("generates topic input suggestions through the model", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ choices: [{ message: { content: JSON.stringify(modelSuggestion) } }] }),
    });
    const logger = { info: vi.fn(), error: vi.fn() };
    const client = createDeepSeekClient({
      env: {
        DEEPSEEK_API_KEY: "secret-key",
        DEEPSEEK_BASE_URL: "https://api.deepseek.com",
        DEEPSEEK_MODEL: "deepseek-chat",
      },
      fetchImpl,
      logger,
    });

    await expect(client.suggestTopicInput({ topic: "小红书定位" })).resolves.toEqual(modelSuggestion);

    expect(logger.info).toHaveBeenCalledWith("model_input", expect.objectContaining({ prompt: expect.stringContaining("小红书定位") }));
    expect(logger.info).toHaveBeenCalledWith("model_output", expect.objectContaining({ content: JSON.stringify(modelSuggestion) }));
    expect(JSON.stringify(logger.info.mock.calls)).not.toContain("secret-key");
  });
});

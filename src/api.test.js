import { afterEach, describe, expect, test, vi } from "vitest";
import { requestTopicEvaluation, requestTopicSuggestion } from "./api.js";

const input = {
  topic: "小红书博主如何从 0 到 1 接到第一单？",
  audience: "小红书新手博主",
  platform: "小红书",
  format: "图文教程",
  monetization: "品牌合作",
  notes: "",
};

const report = {
  score: 90,
  verdict: "值得优先做",
};

describe("requestTopicEvaluation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("posts topic input to the backend API and returns the report", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ report }),
    });

    await expect(requestTopicEvaluation(input)).resolves.toEqual(report);
    expect(fetch).toHaveBeenCalledWith(
      "/api/topic-evaluation",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }),
    );
  });

  test("throws the backend error message when the API fails", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: { message: "请在 .env 中设置 DEEPSEEK_API_KEY" } }),
    });

    await expect(requestTopicEvaluation(input)).rejects.toThrow("请在 .env 中设置 DEEPSEEK_API_KEY");
  });
});

describe("requestTopicSuggestion", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("posts partial input to the backend API and returns the suggestion", async () => {
    const suggestion = {
      topic: "小红书新人如何用 7 天完成账号定位？",
      audience: "小红书新手博主、内容创作者、自由职业者",
      platform: "小红书",
      format: "图文教程（步骤拆解 + 案例）",
      monetization: "知识付费",
      notes: "适合用定位模板承接转化。",
    };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ suggestion }),
    });

    await expect(requestTopicSuggestion({ topic: "小红书定位" })).resolves.toEqual(suggestion);
    expect(fetch).toHaveBeenCalledWith(
      "/api/topic-suggestion",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: "小红书定位" }),
      }),
    );
  });

  test("throws the backend error message when suggestion API fails", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: { message: "DeepSeek 请求失败" } }),
    });

    await expect(requestTopicSuggestion({})).rejects.toThrow("DeepSeek 请求失败");
  });
});

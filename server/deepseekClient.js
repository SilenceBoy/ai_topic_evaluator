import { buildEvaluationPrompt, buildSuggestionPrompt, parseEvaluationResponse, parseSuggestionResponse, TopicEvaluationError } from "./topicEvaluation.js";
import { noopLogger } from "./logger.js";

export function createDeepSeekClient({ env = process.env, fetchImpl = globalThis.fetch, logger = noopLogger } = {}) {
  if (!env.DEEPSEEK_API_KEY) {
    throw new TopicEvaluationError("DEEPSEEK_API_KEY_MISSING", "请在 .env 中设置 DEEPSEEK_API_KEY");
  }

  if (!fetchImpl) {
    throw new TopicEvaluationError("DEEPSEEK_FETCH_MISSING", "当前 Node 环境不支持 fetch");
  }

  const baseUrl = env.DEEPSEEK_BASE_URL || "https://api.deepseek.com";
  const model = env.DEEPSEEK_MODEL || "deepseek-chat";

  async function requestJsonCompletion({ prompt, input, temperature = 0.3 }) {
    logger.info("model_input", {
      baseUrl,
      model,
      prompt,
      input,
    });

    const response = await fetchImpl(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.DEEPSEEK_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: "你只输出符合用户要求的 JSON，不输出 Markdown 或额外解释。",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        response_format: { type: "json_object" },
        temperature,
      }),
    }).catch((error) => {
      throw new TopicEvaluationError("DEEPSEEK_REQUEST_FAILED", "DeepSeek 请求失败", { cause: error.message });
    });

    if (!response.ok) {
      logger.error("model_error", { status: response.status });
      throw new TopicEvaluationError("DEEPSEEK_REQUEST_FAILED", "DeepSeek 请求失败", { status: response.status });
    }

    const data = await response.json().catch((error) => {
      throw new TopicEvaluationError("DEEPSEEK_RESPONSE_INVALID", "DeepSeek 响应不是合法 JSON", { cause: error.message });
    });
    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
      logger.error("model_error", { reason: "choices[0].message.content 为空" });
      throw new TopicEvaluationError("MODEL_JSON_INVALID", "模型返回不是合法 JSON", { reason: "choices[0].message.content 为空" });
    }

    logger.info("model_output", { content });
    return content;
  }

  return {
    async evaluateTopic(input) {
      const prompt = buildEvaluationPrompt(input);
      const content = await requestJsonCompletion({ prompt, input, temperature: 0.3 });
      return parseEvaluationResponse(content);
    },

    async suggestTopicInput(input) {
      const prompt = buildSuggestionPrompt(input);
      const content = await requestJsonCompletion({ prompt, input, temperature: 0.7 });
      return parseSuggestionResponse(content);
    },
  };
}

import express from "express";
import { createDeepSeekClient } from "./deepseekClient.js";
import { noopLogger } from "./logger.js";
import { TopicEvaluationError, validateSuggestionInput, validateTopicInput } from "./topicEvaluation.js";

export function createApp({ deepSeekClient, env = process.env, staticDir, logger = noopLogger } = {}) {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.post("/api/topic-evaluation", async (request, response) => {
    try {
      const input = validateTopicInput(request.body);
      logger.info("frontend_request", { input });

      const client = deepSeekClient ?? getConfiguredClient(env, logger);
      const report = await client.evaluateTopic(input);

      logger.info("frontend_response", { report });
      response.json({ report });
    } catch (error) {
      const { status, body } = toHttpError(error);
      logger.error("frontend_error", { status, error: body.error });
      response.status(status).json(body);
    }
  });

  app.post("/api/topic-suggestion", async (request, response) => {
    try {
      const input = validateSuggestionInput(request.body);
      logger.info("frontend_suggestion_request", { input });

      const client = deepSeekClient ?? getConfiguredClient(env, logger);
      const suggestion = await client.suggestTopicInput(input);

      logger.info("frontend_suggestion_response", { suggestion });
      response.json({ suggestion });
    } catch (error) {
      const { status, body } = toHttpError(error);
      logger.error("frontend_suggestion_error", { status, error: body.error });
      response.status(status).json(body);
    }
  });

  if (staticDir) {
    app.use(express.static(staticDir));
  }

  return app;
}

function getConfiguredClient(env, logger) {
  if (!env.DEEPSEEK_API_KEY) {
    throw new TopicEvaluationError("DEEPSEEK_API_KEY_MISSING", "请在 .env 中设置 DEEPSEEK_API_KEY");
  }

  return createDeepSeekClient({ env, logger });
}

function toHttpError(error) {
  if (error instanceof TopicEvaluationError) {
    if (error.code === "INVALID_INPUT") {
      return {
        status: 400,
        body: { error: { code: error.code, message: error.message, details: error.details } },
      };
    }

    if (error.code === "DEEPSEEK_API_KEY_MISSING") {
      return {
        status: 500,
        body: { error: { code: error.code, message: error.message } },
      };
    }

    return {
      status: 502,
      body: { error: { code: error.code, message: error.message, details: error.details } },
    };
  }

  return {
    status: 500,
    body: { error: { code: "INTERNAL_ERROR", message: "服务端处理失败" } },
  };
}

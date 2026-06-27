# 补充需求：AI猜一猜接入真实模型生成

## 背景

当前「AI猜一猜」使用前端本地案例池补全输入项，不符合真实 AI MVP 的产品定位。用户期望即使什么都不填，或只填写标题，也能由 AI 根据现有信息或随机案例生成完整输入内容。

## 目标

- 「AI猜一猜」改为调用后端 AI 接口生成表单补全建议。
- 支持空输入、只填标题、部分填写三种情况。
- 前端不暴露 DeepSeek API Key。
- 继续保持已有选项/自定义映射逻辑。

## 功能描述

1. 后端接口
   - 新增 `POST /api/topic-suggestion`。
   - 输入为当前表单的部分字段，可全部为空。
   - 后端调用 DeepSeek 生成完整建议。
   - 输出字段：`topic`、`audience`、`platform`、`format`、`monetization`、`notes`。

2. Prompt 配置
   - 新增独立提示词配置文件 `server/prompts/topicSuggestionPrompt.js`。
   - 文件内保留注释，方便后续调整补全策略。

3. 前端交互
   - 点击「AI猜一猜」时调用 `/api/topic-suggestion`。
   - 请求期间按钮显示「AI思考中」。
   - AI 返回后只补全空字段，不覆盖用户已填写字段。
   - 返回值命中已有选项时使用选项；未命中时切换为自定义输入。
   - API 失败时显示错误提示，不清空当前输入。

4. 日志
   - 复用现有日志能力，记录前后端交互输入/输出，以及模型输入/输出。

## 技术方案

- 扩展 `server/topicEvaluation.js`，新增补全输入规范化、prompt 构造和模型响应解析。
- 扩展 `server/deepseekClient.js`，新增 `suggestTopicInput`。
- 扩展 `server/app.js`，新增 `/api/topic-suggestion`。
- 扩展 `src/api.js`，新增 `requestTopicSuggestion`。
- 修改 `src/App.jsx` 的 `guessInput`，从本地案例池改为异步调用后端。
- 使用 Vitest + Testing Library 补齐领域、API、后端和 UI 回归测试。

## 验收标准

- [x] 空输入点击「AI猜一猜」会请求 AI 补全接口。
- [x] 只填标题点击「AI猜一猜」会把标题作为上下文传给后端。
- [x] 后端 `POST /api/topic-suggestion` 支持空输入并返回完整建议。
- [x] DeepSeek client 支持 `suggestTopicInput` 并记录模型输入输出。
- [x] 模型返回缺字段时返回可诊断错误。
- [x] 前端继续保留已有字段，不覆盖用户已填写内容。
- [x] 前端继续按已有选项/自定义规则映射 AI 返回值。
- [x] `npm test` 和 `npm run build` 通过。

## 备注

本需求不新增数据库、不引入账号体系，也不单独存储 AI 猜测结果。

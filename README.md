# AI 选题变现评估器 / AI Topic Monetization Evaluator

一个面向内容创作者的 AI 选题评估工具。用户输入内容选题、目标人群、平台、内容形式和变现方式后，系统会调用 DeepSeek API 生成结构化评估报告，帮助判断选题是否值得做、如何优化、如何变现。

An AI-powered topic evaluation tool for content creators. Users provide a content topic, audience, platform, content format, and monetization method. The app calls the DeepSeek API to generate a structured report that helps evaluate whether the topic is worth pursuing, how to improve it, and how to monetize it.

![AI 选题变现评估器截图 / AI Topic Monetization Evaluator Screenshot](doc/design-qa/ai-topic-final-desktop.png)

## 功能特性 / Features

- AI 生成选题评估报告：评分、结论、摘要、维度分、标题建议、内容钩子、变现路径、风险提醒。
- AI 猜一猜：使用 AI 自动补全未填写的输入项，支持空表单或部分输入。
- 本地历史报告：使用 localStorage 保存、恢复、删除报告，最多保存 10 条。
- 临时报告保护：打开历史报告前自动保留当前未保存报告，降低误操作丢失风险。
- Markdown 导出：导出文件包含输入内容和评估结果，文件名使用选题标题。
- 后端代理 AI 调用：DeepSeek API Key 只保存在服务端 `.env`，不会暴露给前端。
- 日志与测试：记录前后端关键交互、模型输入输出，并提供 Vitest 测试覆盖。

- AI-generated topic evaluation report: score, verdict, summary, metrics, title ideas, content hooks, monetization paths, risks, and final advice.
- AI Guess: uses AI to complete missing input fields, including empty or partially filled forms.
- Local report history: saves, restores, and deletes reports through localStorage, up to 10 saved reports.
- Temporary report protection: preserves the current unsaved report before opening saved history.
- Markdown export: includes both input fields and evaluation results, using the topic title as the file name.
- Backend-proxied AI calls: the DeepSeek API Key stays in the server-side `.env` and is never exposed to the frontend.
- Logging and tests: logs key frontend/backend/model interactions and includes Vitest coverage.

## 技术栈 / Tech Stack

- React 19
- Vite 6
- Node.js + Express
- DeepSeek OpenAI-compatible API
- Vitest + Testing Library
- localStorage

## 快速启动 / Quick Start

安装依赖 / Install dependencies:

```bash
npm install
```

创建本地环境变量 / Create local environment variables:

```bash
cp .env.example .env
```

填写 DeepSeek 配置 / Fill in DeepSeek configuration:

```env
DEEPSEEK_API_KEY=your_api_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

启动本地开发服务 / Start local development services:

```bash
npm run start:local
```

默认地址 / Default URLs:

- Frontend: `http://127.0.0.1:5173`
- Backend API: `http://127.0.0.1:8787`

停止服务 / Stop local services:

```bash
npm run stop:local
```

## 常用命令 / Common Commands

```bash
npm run start:local
npm run stop:local
npm test
npm run build
```

## 文档 / Documentation

- v1.0 Wiki: [doc/wiki/v1.0-document-index.md](doc/wiki/v1.0-document-index.md)
- v1.0 PRD: [doc/prd/v1.0-ai-topic-monetization-evaluator-prd.md](doc/prd/v1.0-ai-topic-monetization-evaluator-prd.md)
- v1.0 Retrospective: [doc/review/v1.0-retrospective.md](doc/review/v1.0-retrospective.md)
- Reusable Code Templates: [doc/tech/v1.0-reusable-code-templates.md](doc/tech/v1.0-reusable-code-templates.md)
- Development Guide: [doc/development.md](doc/development.md)

## 说明 / Notes

- 本项目是本地可运行的 MVP，不包含账号体系、云端历史记录、支付、数据库和部署配置。
- `.env` 不应提交到 Git 仓库。
- `logs/` 保存本地调试日志，包含脱敏后的模型输入输出和接口交互记录。

- This project is a locally runnable MVP. It does not include accounts, cloud history, payments, databases, or deployment configuration.
- Do not commit `.env` to Git.
- `logs/` stores local debug logs, including redacted model inputs/outputs and API interactions.

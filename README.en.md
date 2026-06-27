# AI Topic Monetization Evaluator

An AI-powered topic evaluation tool for content creators. Users provide a content topic, audience, platform, content format, and monetization method. The app calls the DeepSeek API to generate a structured report that helps evaluate whether the topic is worth pursuing, how to improve it, and how to monetize it.

中文 README: [README.md](README.md)

![AI Topic Monetization Evaluator Screenshot](doc/design-qa/ai-topic-final-desktop.png)

## Features

- AI-generated topic evaluation report: score, verdict, summary, metrics, title ideas, content hooks, monetization paths, risks, and final advice.
- AI Guess: uses AI to complete missing input fields, including empty or partially filled forms.
- Local report history: saves, restores, and deletes reports through localStorage, up to 10 saved reports.
- Temporary report protection: preserves the current unsaved report before opening saved history.
- Markdown export: includes both input fields and evaluation results, using the topic title as the file name.
- Backend-proxied AI calls: the DeepSeek API Key stays in the server-side `.env` and is never exposed to the frontend.
- Logging and tests: logs key frontend/backend/model interactions and includes Vitest coverage.

## Tech Stack

- React 19
- Vite 6
- Node.js + Express
- DeepSeek OpenAI-compatible API
- Vitest + Testing Library
- localStorage

## Quick Start

Install dependencies:

```bash
npm install
```

Create local environment variables:

```bash
cp .env.example .env
```

Fill in DeepSeek configuration:

```env
DEEPSEEK_API_KEY=your_api_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

Start local development services:

```bash
npm run start:local
```

Default URLs:

- Frontend: `http://127.0.0.1:5173`
- Backend API: `http://127.0.0.1:8787`

Stop local services:

```bash
npm run stop:local
```

## Common Commands

```bash
npm run start:local
npm run stop:local
npm test
npm run build
```

## Documentation

- v1.0 Wiki: [doc/wiki/v1.0-document-index.md](doc/wiki/v1.0-document-index.md)
- v1.0 PRD: [doc/prd/v1.0-ai-topic-monetization-evaluator-prd.md](doc/prd/v1.0-ai-topic-monetization-evaluator-prd.md)
- v1.0 Retrospective: [doc/review/v1.0-retrospective.md](doc/review/v1.0-retrospective.md)
- Reusable Code Templates: [doc/tech/v1.0-reusable-code-templates.md](doc/tech/v1.0-reusable-code-templates.md)
- Development Guide: [doc/development.md](doc/development.md)

## Notes

- This project is a locally runnable MVP. It does not include accounts, cloud history, payments, databases, or deployment configuration.
- Do not commit `.env` to Git.
- `logs/` stores local debug logs, including redacted model inputs/outputs and API interactions.

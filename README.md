# AI 选题变现评估器

一个面向内容创作者的 AI 选题评估工具。用户输入内容选题、目标人群、平台、内容形式和变现方式后，系统会调用 DeepSeek API 生成结构化评估报告，帮助判断选题是否值得做、如何优化、如何变现。

English README: [README.en.md](README.en.md)

![AI 选题变现评估器截图](doc/design-qa/ai-topic-final-desktop.png)

## 功能特性

- AI 生成选题评估报告：评分、结论、摘要、维度分、标题建议、内容钩子、变现路径、风险提醒。
- AI 猜一猜：使用 AI 自动补全未填写的输入项，支持空表单或部分输入。
- 本地历史报告：使用 localStorage 保存、恢复、删除报告，最多保存 10 条。
- 临时报告保护：打开历史报告前自动保留当前未保存报告，降低误操作丢失风险。
- Markdown 导出：导出文件包含输入内容和评估结果，文件名使用选题标题。
- 后端代理 AI 调用：DeepSeek API Key 只保存在服务端 `.env`，不会暴露给前端。
- 日志与测试：记录前后端关键交互、模型输入输出，并提供 Vitest 测试覆盖。

## 技术栈

- React 19
- Vite 6
- Node.js + Express
- DeepSeek OpenAI-compatible API
- Vitest + Testing Library
- localStorage

## 快速启动

安装依赖：

```bash
npm install
```

创建本地环境变量：

```bash
cp .env.example .env
```

填写 DeepSeek 配置：

```env
DEEPSEEK_API_KEY=your_api_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

启动本地开发服务：

```bash
npm run start:local
```

默认地址：

- 前端：`http://127.0.0.1:5173`
- 后端 API：`http://127.0.0.1:8787`

停止服务：

```bash
npm run stop:local
```

## 常用命令

```bash
npm run start:local
npm run stop:local
npm test
npm run build
```

## 文档

- v1.0 Wiki：[doc/wiki/v1.0-document-index.md](doc/wiki/v1.0-document-index.md)
- v1.0 PRD：[doc/prd/v1.0-ai-topic-monetization-evaluator-prd.md](doc/prd/v1.0-ai-topic-monetization-evaluator-prd.md)
- v1.0 复盘：[doc/review/v1.0-retrospective.md](doc/review/v1.0-retrospective.md)
- 可复用代码模板：[doc/tech/v1.0-reusable-code-templates.md](doc/tech/v1.0-reusable-code-templates.md)
- 开发说明：[doc/development.md](doc/development.md)

## 说明

- 本项目是本地可运行的 MVP，不包含账号体系、云端历史记录、支付、数据库和部署配置。
- `.env` 不应提交到 Git 仓库。
- `logs/` 保存本地调试日志，包含脱敏后的模型输入输出和接口交互记录。

# 开发说明：AI 选题变现评估器 MVP

## 环境要求

- Node.js 18+，建议使用当前本机 npm 环境。
- DeepSeek API Key：只放在本地 `.env`，不要提交到 git。

## DeepSeek 配置

复制 `.env.example` 为 `.env`，并填入真实 Key：

```bash
cp .env.example .env
```

```env
DEEPSEEK_API_KEY=你的 key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

缺少 `DEEPSEEK_API_KEY` 时，后端接口会返回明确错误：`请在 .env 中设置 DEEPSEEK_API_KEY`。

## 启动命令

安装依赖：

```bash
npm install
```

本地开发：

```bash
npm run dev
```

该命令会同时启动：

- 前端 Vite：`http://127.0.0.1:5173`
- 后端 API：`http://127.0.0.1:8787`

前端开发服务器已配置 `/api` 代理到后端服务。

带端口清理的本地启动：

```bash
npm run start:local
```

该脚本会先检查 `5173` 和 `8787` 是否被占用；如果被占用，会结束占用进程后重新启动前后端。

停止本地服务：

```bash
npm run stop:local
```

如需临时调整端口清理范围：

```bash
PORTS="5173 8787 3000" npm run start:local
```

## API

`POST /api/topic-evaluation`

请求字段：

- `topic`：内容选题标题，必填
- `audience`：目标人群，必填
- `platform`：平台，必填
- `format`：内容形式，必填
- `monetization`：变现方式，必填
- `notes`：补充说明，选填

成功响应：

```json
{
  "report": {
    "score": 88,
    "verdict": "值得优先做",
    "level": "高潜力",
    "tags": ["小红书", "知识付费", "中期见效"],
    "summary": "评估摘要",
    "metrics": [90, 88, 86, 84, 80, 72],
    "titles": ["标题建议"],
    "hook": "内容钩子",
    "checks": ["检查点"],
    "paths": [["路径标题", "路径说明"]],
    "risks": ["风险提醒"],
    "finalSummary": "最终总结"
  }
}
```

## 本地历史

报告保存到浏览器 localStorage，key 为：

```text
ai-topic-report-history
```

本轮 MVP 不包含账号体系、云端历史、数据库、支付和部署。

## 本地日志

日志目录：

```text
logs/{YYYY-MM-DD}/app.log
```

当前记录的关键事件：

- `server_started`：后端服务启动。
- `frontend_request`：前端提交给后端的表单输入。
- `frontend_response`：后端返回给前端的评估报告。
- `frontend_error`：后端返回给前端的错误。
- `model_input`：发给 DeepSeek 的模型、Prompt 和业务输入。
- `model_output`：DeepSeek 返回的原始文本内容。
- `model_error`：DeepSeek 请求或返回异常。

日志为 JSON Lines 格式，便于后续用脚本筛选。`Authorization`、`apiKey`、`token`、`secret` 等敏感字段会被脱敏为 `[REDACTED]`。

## Prompt 配置

选题评估 Prompt 已提取到：

```text
server/prompts/topicEvaluationPrompt.js
```

文件中包含注释，常用修改点：

- `roleInstruction`：调整模型角色和整体判断口径。
- `editingGuidance`：调整评估偏好和业务策略。
- `outputInstruction`：调整模型输出要求。
- `outputSchema`：调整结构化 JSON 字段。修改字段名时，需要同步后端解析、测试和前端展示。

## 验证命令

运行测试：

```bash
npm test
```

生产构建：

```bash
npm run build
```

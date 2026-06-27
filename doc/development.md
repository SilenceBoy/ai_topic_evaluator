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

## 验证命令

运行测试：

```bash
npm test
```

生产构建：

```bash
npm run build
```

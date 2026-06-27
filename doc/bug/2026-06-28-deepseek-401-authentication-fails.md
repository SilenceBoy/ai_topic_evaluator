# Bug 记录：DeepSeek 401 鉴权失败

## 问题现象

用户在本地配置 `.env` 后点击生成评估报告，前端提示请求失败。后端日志出现 `model_error`，DeepSeek 返回 HTTP 401。

## 排查证据

日志文件：

```text
logs/2026-06-28/app.log
```

关键事件：

- `frontend_request`：前端请求已进入后端。
- `model_input`：后端已发起 DeepSeek 请求。
- `model_error`：DeepSeek 返回 `status: 401`。
- `frontend_error`：后端向前端返回 `502 DeepSeek 请求失败`，details 中包含 `status: 401`。

直接用当前 `.env` 发起最小请求后，DeepSeek 返回：

```json
{
  "status": 401,
  "body": "Authentication Fails, Your api key ... is invalid"
}
```

## 根因判断

当前 `DEEPSEEK_API_KEY` 无效或无法通过 DeepSeek 鉴权。配置检查显示 Key 存在，且前缀为 `sk-`，因此不是后端未读取环境变量的问题。

另发现当前模型配置为 `deepseek-v4-flash`，与开发文档默认值 `deepseek-chat` 不一致。该项更可能导致模型不可用或请求失败，但本次直接错误是 401 鉴权失败。

## 处理建议

1. 在 DeepSeek 控制台重新生成有效 API Key。
2. 更新本地 `.env`：

```env
DEEPSEEK_API_KEY=新的有效 key
DEEPSEEK_MODEL=deepseek-chat
```

3. 重启本地服务：

```bash
npm run stop:local
npm run start:local
```

## 状态

待用户更换有效 DeepSeek API Key 后复测。

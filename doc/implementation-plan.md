# AI 选题变现评估器真实 MVP 实施计划

## 概述

基于现有 React/Vite 高保真原型，接入服务端 DeepSeek API，生成真实结构化评估报告，并用 localStorage 保存报告历史。前端继续保留当前视觉方向、交互结构、加载态、错误提示、保存与导出能力。

## TODO List

- [x] Stage 1：测试基础设施与现有行为保护
- [x] Stage 2：评估报告领域模型与 Prompt 构造
- [x] Stage 3：DeepSeek 后端 API
- [x] Stage 4：前端接入真实 API 与本地保存
- [x] Stage 5：验收、文档与提交

---

## Stage 1：测试基础设施与现有行为保护

**目标**：引入 Vitest、React Testing Library、jsdom，并用 characterization tests 锁住当前原型关键行为。

**成功标准**：

- [ ] 默认页面可渲染评估器与报告区域
- [ ] 空标题提交显示校验提示
- [ ] 保存报告按钮状态可切换
- [ ] 导出 Markdown 可触发下载逻辑
- [ ] `npm test` 可运行

**涉及文件**：

- `package.json`
- `vite.config.mjs`
- `src/App.characterization.test.jsx`
- `src/test/setup.js`

**状态**：Complete

---

## Stage 2：评估报告领域模型与 Prompt 构造

**目标**：抽出输入校验、Prompt 构造、模型输出解析、报告结构校验等纯函数，让后端和测试共享稳定 report shape。

**成功标准**：

- [ ] 空标题被拒绝并返回可读错误
- [ ] Prompt 包含标题、目标人群、平台、内容形式、变现方式、补充说明
- [ ] 合法模型 JSON 可解析成稳定报告结构
- [ ] 非 JSON 或字段缺失返回可诊断错误

**涉及文件**：

- `server/topicEvaluation.js`
- `server/topicEvaluation.test.js`

**状态**：Complete

---

## Stage 3：DeepSeek 后端 API

**目标**：新增 Express API 服务，后端调用 DeepSeek OpenAI-compatible API，前端不直接暴露 API Key。

**成功标准**：

- [ ] `POST /api/topic-evaluation` 正常返回 `{ report }`
- [ ] 空标题返回 400
- [ ] 未配置 `DEEPSEEK_API_KEY` 返回明确错误
- [ ] DeepSeek 请求失败返回 502
- [ ] 模型返回格式错误返回可读错误

**涉及文件**：

- `server/app.js`
- `server/deepseekClient.js`
- `server/index.js`
- `server/app.test.js`
- `.env.example`

**状态**：Complete

---

## Stage 4：前端接入真实 API 与本地保存

**目标**：表单提交调用后端 API，失败时展示明确错误且不清空已有报告；保存报告历史到 localStorage。

**成功标准**：

- [ ] 生成报告调用 `/api/topic-evaluation`
- [ ] API 成功后 UI 展示真实返回的报告
- [ ] API 失败时保留上一份报告并展示错误
- [ ] 保存报告写入 localStorage，刷新后可读取历史
- [ ] 导出 Markdown 仍可触发下载

**涉及文件**：

- `src/App.jsx`
- `src/api.js`
- `src/reportStorage.js`
- `src/sampleReport.js`
- `src/App.test.jsx`
- `src/reportStorage.test.js`

**状态**：Complete

---

## Stage 5：验收、文档与提交

**目标**：完成自动化验证、开发说明、DeepSeek Key 设置说明，并提交代码。

**成功标准**：

- [x] `npm test` 通过
- [x] `npm run build` 通过
- [x] `doc/development.md` 说明环境变量、启动命令、测试命令
- [x] 未提交 `.env`
- [x] git commit 完成

**涉及文件**：

- `doc/development.md`
- `doc/implementation-plan.md`
- `package.json`
- `package-lock.json`

**状态**：Complete

## 人工设置项

需要在本地创建 `.env`，不要提交到 git：

```env
DEEPSEEK_API_KEY=你的 key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

---

## 测试支持增强 TODO

- [x] Stage A：启动/停止脚本，启动前自动清理占用端口
- [x] Stage B：本地 `logs/` 目录与日期日志，记录前后端交互和三方模型输入输出
- [x] Stage C：Prompt 提取为带注释的配置文件
- [x] Stage D：更新开发说明、运行测试构建并提交

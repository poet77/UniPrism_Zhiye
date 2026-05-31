# PR 队列与 TODO List

## 当前原则

- 每个 PR 只解决一个清晰问题。
- 每个 PR 都必须包含验收标准。
- 先让游戏状态可抽离、可测试，再接后端；先让后端可持久化、可回放，再接真实 LLM/ASR。
- `main` 保持可构建；功能开发走 `pr/*` 分支。

## PR 队列

### PR-001 需求与推进基线

状态：已推送

目标：

- 提交架构研究文档。
- 新增游戏框架与后端需求文档。
- 新增 PR 队列和 TODO List。
- 新增 PR 模板。

验收：

- 文档明确 MVP 范围、非范围、API 合同、前端拆分顺序和后端技术栈。
- 后续 PR 可以按本文档逐项执行。

### PR-002 抽离前端领域类型与静态内容

状态：已推送

目标：

- 从 `src/App.tsx` 抽离领域类型到 `src/domain/types.ts`。
- 从 `src/App.tsx` 抽离 goals、notifications、mails、activeEvents、passiveEvents 到 `src/content`。
- 保持 UI 行为和视觉不变。

验收：

- `App.tsx` 不再定义大型内容数组。
- `npm run typecheck` 通过。
- `npm run build` 通过。

### PR-003 抽离游戏规则与本地 session reducer

状态：已推送

目标：

- 新增 `src/domain/gameRules.ts` 保存时段推进、事件触发、精力和压力结算规则。
- 新增 `src/domain/sessionReducer.ts` 或 `src/hooks/useGameSession.ts` 集中状态变更。
- 为纯规则补单元测试骨架。

验收：

- UI 组件不直接承载主要规则分支。
- 规则函数可脱离 React 调用。
- typecheck/build 通过。

### PR-004 后端工作区与 Fastify 骨架

状态：已推送

目标：

- 将仓库升级为 npm workspaces。
- 保留现有前端入口。
- 新增 `apps/server` 或 `server` TypeScript Fastify 服务。
- 提供 `/health`。

验收：

- 前端仍可 `npm run dev`。
- 后端可独立启动。
- 根目录提供统一脚本，如 `npm run dev:server` 和 `npm run typecheck`。

### PR-005 Prisma 与最小持久化模型

状态：已推送

目标：

- 引入 Prisma 和 PostgreSQL 连接配置。
- 建立 `playthroughs`、`world_snapshots`、`world_events`、`tasks` 四张最小表。
- 提供 seed 或初始化 world snapshot 工具。

验收：

- Prisma schema 可生成 client。
- migration 可运行。
- 不依赖真实 LLM/ASR。

### PR-006 Playthrough API 与世界读取

状态：已推送

目标：

- 实现 `POST /v1/playthroughs`。
- 实现 `GET /v1/playthroughs/:id/world`。
- 实现 `GET /v1/playthroughs/:id/events`。

验收：

- 新建存档后能读取同一个 world snapshot。
- worldVersion 从 1 开始并可追踪。

### PR-007 文本动作提交与 Fake LLM 裁决

状态：已推送

目标：

- 实现 `POST /v1/playthroughs/:id/actions/text`。
- 引入 `WorldPatch` 合同、validator、clamp 和 whitelist。
- 引入 Fake LLM Provider。
- 写入 `player.action.submitted`、`llm.patch.validated`、`world.updated` 事件。

验收：

- 文本动作能改变 mental/pressure 或关系等受控字段。
- 重复 `clientActionId` 不重复写入。
- 世界版本冲突返回明确错误。

### PR-008 前端接入后端世界状态

状态：已推送

目标：

- 增加 API client。
- 前端启动时创建或恢复 playthrough。
- 主动事件提交改为调用后端文本动作接口。
- 后端不可用时保留 mock/local adapter 以便原型演示。

验收：

- 刷新页面后状态从后端恢复。
- UI 展示与后端 world snapshot 一致。

### PR-009 SSE 状态同步与任务查询

状态：已推送

目标：

- 实现 `GET /v1/playthroughs/:id/stream`。
- 实现 `GET /v1/playthroughs/:id/tasks/:taskId`。
- 前端监听 `world.updated` 和 `task.updated`。

验收：

- 提交动作后前端能收到状态更新。
- 断线重连后可重新拉取当前 world。

### PR-010 音频上传与 Fake ASR

状态：已推送

目标：

- 前端新增 `useVoiceCapture`。
- 后端实现 `POST /v1/playthroughs/:id/actions/audio`。
- Fake ASR 返回 transcript。
- transcript 可由玩家确认后走文本动作接口。

验收：

- 本地 HTTPS 或开发环境下可以录音。
- 上传音频后能得到 transcript stub。
- 不保存长期原始音频作为默认策略。

### PR-011 Provider Adapter 骨架

状态：已推送

目标：

- 定义 LLM Provider 和 ASR Provider interface。
- 新增 OpenAI 与百炼 Provider shell。
- 保留 Fake Provider 供测试。
- Provider 名称和 API key 缺失必须产生明确配置错误。

验收：

- 业务层不包含供应商私有字段。
- API key 只从服务端环境变量读取。
- Provider 失败时返回可重试错误类型。

### PR-012 同步需求文档到实现栈

状态：已推送

目标：

- 将 PR-001 的研究报告、需求文档、PR 模板恢复到当前实现链。
- 更新 PR 队列状态，确保后续 PR 从带规格上下文的分支继续。

验收：

- 当前实现链包含 `deep-research-report——职业.md`。
- 当前实现链包含 `docs/requirements/*` 与 `.github/PULL_REQUEST_TEMPLATE.md`。
- typecheck/build/test 不受文档恢复影响。

### PR-013 剧情节点图与角色记忆

状态：已推送

目标：

- 新增 story nodes/edges 内容定义。
- 新增分支条件求值器。
- 新增角色 profile 和 memory 的最小模型。

验收：

- 长期分支不依赖自由文本猜测。
- LLM 只能建议白名单节点解锁。

### PR-014 回合推进 API 与规则结算

状态：已推送

目标：

- 实现 `POST /v1/playthroughs/:id/turns/advance`。
- 后端负责时段推进、精力刷新、被动/突发事件入队和事件日志写入。
- 前端结束回合改为调用后端接口，后端不可用时仍保留本地 fallback。

验收：

- 写请求携带 `expectedWorldVersion` 和幂等 key。
- 世界版本冲突返回明确错误。
- 回合推进后生成 `turn.advance.requested`、规则事件和 `world.updated`。
- 前端刷新后显示后端推进后的状态。

### PR-015 事件日志 Replay 校验

状态：已推送

目标：

- 实现 `POST /v1/playthroughs/:id/replay`。
- 从 `world_events` 重建 `WorldState`。
- 对比 replay 结果与最新 snapshot，输出一致性结果。

验收：

- 文本动作和回合推进混合日志可以 replay。
- replay 版本等于当前世界版本。
- replay 世界与最新 snapshot 稳定 JSON 对比一致。

## 立即执行 TODO

- [x] 建立 PR-001 分支。
- [x] 新增需求文档。
- [x] 新增 PR 队列与 TODO List。
- [x] 新增 PR 模板。
- [x] 提交 PR-001。
- [x] 推送 PR-001 分支。
- [ ] 在 GitHub 创建 PR-001。
- [x] 提交并推送 PR-002 到 PR-011 实现分支。
- [x] 提交并推送 PR-012 文档同步分支。

## 后端 MVP TODO

- [x] 确认 PostgreSQL 本地启动方式。
- [x] 确认 `.env.example` 字段。
- [x] 设计初始 `WorldState` JSON。
- [x] 设计 `WorldPatch` JSON Schema。
- [x] 实现 world snapshot merge。
- [x] 实现事件日志 replay。
- [x] 实现版本冲突和幂等写入。
- [x] 实现 Fake LLM 和 Fake ASR。
- [x] 接入前端 API client。
- [x] 补最小集成测试。
- [x] 建立剧情节点图、分支条件和角色记忆模型。
- [x] 实现后端回合推进 API。
- [x] 实现事件日志 replay 校验。

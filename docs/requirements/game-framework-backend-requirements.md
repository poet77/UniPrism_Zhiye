# 职业模拟游戏框架与后端需求

## 1. 来源与目标

本文档根据仓库根目录的 `deep-research-report——职业.md` 和 `docs/specs/06_new_ui_logic_prototype_spec.md` 整理，用作后续 PR 的需求基线。

当前项目已经具备可玩的前端回合壳，但核心状态、事件、内容和结算逻辑仍集中在 `src/App.tsx`。后续目标不是重做 UI，而是把原型升级为可持久化、可回放、可测试、可被 LLM 安全裁决的职业模拟游戏框架。

## 2. 产品范围

MVP 要支持：

- 玩家创建一次匿名游玩存档。
- 后端持久化世界状态、世界版本和事件日志。
- 前端刷新后能从后端恢复当前世界状态。
- 玩家提交主动事件文本、选择或精力投入。
- 后端用规则引擎和可替换的 LLM stub 完成世界补丁裁决。
- 所有 LLM 输出必须通过白名单、数值限幅和版本冲突校验。
- 简单 SSE 推送 `world.updated` 和 `task.updated`。
- 录音上传链路可用 stub ASR 先跑通，真实 ASR 后续替换。

MVP 暂不做：

- 正式账号体系。
- 运营后台和内容编辑器。
- 实时语音 WebRTC。
- 多区部署、复杂队列和 Redis 强依赖。
- 多供应商模型路由的完整 UI。

## 3. 架构决策

### 3.1 技术栈

- 前端继续使用 React + Vite + TypeScript。
- 后端新增 TypeScript + Fastify。
- 数据库使用 PostgreSQL。
- ORM 使用 Prisma。
- 实时同步 MVP 使用 SSE。
- Redis、对象存储、Worker 独立进程作为后续扩展，不作为第一个可运行后端的前置条件。

### 3.2 状态权威性

- 数据库是唯一事实来源。
- 客户端只保存展示态和临时输入态。
- `worldVersion` 是所有写请求的冲突边界。
- 所有玩家写请求必须携带 `expectedWorldVersion` 和 `clientActionId`。
- 重复 `clientActionId` 不能产生重复世界事件。

### 3.3 LLM 与 ASR

- LLM 只能返回受限 `WorldPatch`，不能直接写数据库。
- `WorldPatch` 通过 JSON Schema、字段白名单、数值限幅、剧情白名单后才能提交。
- Provider 通过 adapter 隔离，业务层不感知 OpenAI、百炼、DeepSeek 或自托管模型字段。
- MVP 先接 Fake LLM Provider，真实供应商在合同测试稳定后接入。
- ASR MVP 先使用上传式音频 + Fake ASR Provider，真实语音供应商后续接入。

## 4. 领域模型

### 4.1 内容定义层

内容定义层保存长期稳定的游戏内容：

- `goals`
- `notifications`
- `mails`
- `activeEvents`
- `passiveEvents`
- `storyNodes`
- `storyEdges`
- `characterProfiles`

第一阶段先从 `App.tsx` 抽离到 `src/domain` 和 `src/content`，不急于入库。后端骨架稳定后再迁移为 seed 或版本化内容包。

### 4.2 运行态层

运行态层保存一次游玩存档的权威状态：

- 当前天数和时段。
- 当前目标。
- 精力、精神、压力、debuff。
- 已触发、已解决、已延迟的事件。
- 当前世界版本。
- 最近事件日志。

最小后端表：

- `playthroughs`
- `world_snapshots`
- `world_events`
- `tasks`

### 4.3 生成层

生成层保存模型和异步任务产物：

- LLM 裁决任务。
- LLM 原始输出。
- 校验后的 `WorldPatch`。
- NPC 回复。
- ASR transcript。
- 错误与重试信息。

## 5. 后端 API 合同

MVP 接口：

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| `GET` | `/health` | 服务健康检查 |
| `POST` | `/v1/playthroughs` | 创建新存档 |
| `GET` | `/v1/playthroughs/:id/world` | 读取当前世界状态 |
| `GET` | `/v1/playthroughs/:id/events` | 读取事件日志 |
| `POST` | `/v1/playthroughs/:id/actions/text` | 提交文本、选择或精力动作 |
| `POST` | `/v1/playthroughs/:id/actions/audio` | 上传音频并创建 ASR 任务 |
| `POST` | `/v1/playthroughs/:id/turns/advance` | 结束当前时段并结算 |
| `GET` | `/v1/playthroughs/:id/tasks/:taskId` | 查询异步任务 |
| `GET` | `/v1/playthroughs/:id/stream` | SSE 状态流 |

## 6. 前端框架演进

前端应按以下顺序拆分：

1. 把领域类型从 `App.tsx` 抽到 `src/domain/types.ts`。
2. 把内容数组抽到 `src/content/*.ts`。
3. 把纯规则抽到 `src/domain/gameRules.ts`。
4. 把本地状态更新集中到 `useGameSession` 或 reducer。
5. 增加 API client，并保留本地 mock adapter。
6. 将确认主动事件、结束回合、恢复世界状态改为走后端接口。
7. 增加录音 hook，但先不强依赖真实 ASR。

拆分期间 UI 视觉与交互行为不应回退。

## 7. 验收标准

MVP 完成时必须满足：

- `npm run typecheck` 通过。
- `npm run build` 通过。
- 后端 `/health` 可访问。
- 创建存档后能读取 world snapshot。
- 同一个 `clientActionId` 重复提交不会生成重复事件。
- `expectedWorldVersion` 冲突时返回明确错误。
- 一次文本动作能生成 `world.updated` 事件并更新 snapshot。
- 前端刷新后显示的天数、时段、精力、精神、压力与后端一致。
- Fake LLM/ASR 能被真实 Provider Adapter 替换，业务接口不变。

## 8. 风险与约束

- 不允许把 API key 暴露到浏览器。
- 不允许 LLM 自由生成数据库 schema 或任意顶级状态字段。
- 不允许把巨型 prompt、音频签名 URL 或密钥写入普通日志。
- 不允许为了接模型跳过事件日志和回放能力。
- 内容和规则必须可测试，不能继续只靠组件内部状态驱动。

## 9. 后续扩展方向

v1 继续推进：

- 显式剧情节点图和分支条件。
- 角色短期和长期记忆。
- 多角色对话编排。
- 任务队列和失败重试。
- 回放测试和 E2E 测试。
- 真实 LLM Provider 和真实 ASR Provider。

长期推进：

- 实时语音。
- WebRTC。
- 多模型路由。
- 私有化部署。
- 内容编辑器。
- 模型评测和运营观测。

# UniPrism_Zhiye 扩展架构文档

## 执行摘要

`UniPrism_Zhiye` 当前仍是一个前端 UI/逻辑原型仓库：公开根目录主要是 `src`、设计与参考资源目录，以及 `vite`/`typescript` 配置文件；`package.json` 只有 `dev`、`build`、`typecheck` 三个脚本，依赖也集中在 `react`、`react-dom`、`vite`、`@vitejs/plugin-react`、`lucide-react` 与 `playwright`，尚未看到后端、数据库、任务队列或对象存储相关依赖。现有 UI 规范明确了桌面优先、一天四时段、主动/被动/突发主动事件、阻塞优先级与组件拆分；现有 `App.tsx` 则把时间、精力、精神、压力、事件队列与结算结果直接放在组件内状态里，本地完成更新与文案汇总。换言之，这个仓库已经有了**可玩的回合壳**，但还没有**可持久化、可回放、可被 LLM 安全裁决的后端内核**。citeturn37view0turn38view0turn39view0turn32view1turn33view0turn6view3turn7view0turn7view3turn34view2

这份文档给出的建议是：**保留现有 React/Vite/TypeScript 前端与 UI 结构，新增一个 TypeScript 全栈后端**，把“世界状态、事件日志、剧情节点、角色资料、角色记忆、任务队列、音频输入、LLM/ASR 适配层”抽离到服务端；在玩法设计上采用“**显式剧情图 + 受约束的 LLM 微对话/世界补丁**”的混合构架，而不是把长期分支完全交给概率文本生成。MVP 先做文本输入、录音上传式语音输入、结构化世界更新、SSE 状态同步与存档；v1 再做多角色对话、角色短期/长期记忆、任务队列与可重放日志；长期再扩展实时语音、WebRTC、多模型路由与更复杂的剧情编排。OpenAI 的 Responses API/Structured Outputs、阿里云百炼的 OpenAI 兼容接口与 Responses/Function Calling/JSON Mode、DeepSeek 的 OpenAI/Anthropic 兼容与 strict tool calls、自托管的 Qwen + vLLM，以及 FunASR/Whisper ASR 组合，都适合纳入统一适配层。citeturn23search2turn14search4turn15search4turn15search10turn15search2turn15search7turn17search5turn17search9turn27search1turn27search0turn18search0turn18search3turn16search2

## 现状与假设

当前仓库的关键事实很清楚。第一，仓库只有一次提交，语言构成以 TypeScript 和 CSS 为主，说明它仍处在可视化原型阶段。第二，`src/main.tsx` 只是把 `App` 与 `styles.css` 挂载到页面上，而 `App.tsx` 内同时承担了领域状态、时段推进、事件触发、结果汇总和大量 UI 组件定义。第三，现有原型已经有“回合推进 → 队列弹窗 → 主动事件 → 结果结算”的闭环：`day/dayPart`、`remainingEnergy/dailyMax`、`mental/pressure`、`passiveQueue/suddenQueue`、`currentPassiveId/currentSuddenId/activeEventId` 等都在单组件内维护；`confirmActiveEvent()` 直接依据事件类型、本次投入精力与文本/选项输入去修改精神、压力并生成结果摘要。第四，规范文档要求桌面基准为 1920×1080、16:9，移动端不是第一优先级，并且已经定义了 `GameShell`、`TopHud`、`LeftNav`、`PlayerStatusPanel`、`ActiveEventBar`、`ActiveEventModal`、`TurnResolver` 等组件责任与 UI 状态机。也就是说，这不是从零开始的重做问题，而是一次**“把原型内联状态升级为服务端权威状态”**的问题。citeturn37view0turn12view0turn38view0turn6view3turn7view0turn7view3turn8view0turn8view1turn34view2turn39view0turn33view0turn35view0

现有事件模型也已经给扩展留下了入口。规范中定义了 `ActiveEvent` 的三类交互：`energy_only`、`choice` 与 `text`；仓库实现里也已经出现了带文本输入的旁听组会/卷大作业、带选项的室友邀约，以及只分配精力的恢复事件。这意味着“语音输入”不需要引入第三种完全独立的 UI 交互范式；更可行的做法是把语音先转写为文本，再走现有 `text` 或“文本归一化为 choice”的管道。citeturn9view2turn34view1turn7view3turn34view2

下面的假设全部以“能落地”为优先；凡用户没有给出的条件，都明确标成未指定，或给出可替换方案。

| 项目 | 当前已知 | 本文默认采用 |
|---|---|---|
| 前端栈 | 已存在 React 18 + Vite 6 + TypeScript | 保持不变，优先做模块拆分与数据源替换 |
| 目标终端 | 桌面优先，16:9，移动端非第一优先级 | MVP 先做桌面 Web；移动端仅保证基础响应式 |
| 后端栈 | 未指定 | 推荐 TypeScript：Fastify + Prisma + PostgreSQL；Redis 可选 |
| 部署环境 | 未指定 | 先按容器化单区部署设计，后续可拆 App/Worker |
| 认证方式 | 未指定 | MVP 允许匿名游玩会话；v1 可接邮箱/第三方登录 |
| 预算 | 未指定 | 给出低/中/高三档方案 |
| 并发量 | 未指定 | MVP 按“低并发”设计；v1 保留横向扩展接口 |
| 合规/区域 | 未指定 | 通过 Provider Adapter 同时支持国际与中文云服务 |

设计原则应当非常明确。**世界状态必须由后端持久化并权威裁决；LLM 只能提出受限补丁，不能直接写数据库。** **长期分支必须显式建模为节点/边/条件；LLM 负责节点内对话、反馈与局部变量变化。** **客户端只保存展示态和临时输入态，不保存真实世界态。** **服务商 API 的会话状态只作为上下文管理优化，而不是存档格式。** OpenAI 的 Responses/Conversation/`previous_response_id`、阿里云百炼的 Responses/`previous_response_id`/session cache、DeepSeek 的 context caching 都适合做上下文优化，但不能替代游戏自己的世界状态表和事件日志。citeturn31search0turn15search10turn15search6turn17search3

## 推荐架构与技术选型

从官方文档看，Fastify 强调低开销、插件架构和基于 JSON Schema 的高性能校验；NestJS 强调可扩展的 TypeScript 服务端框架；FastAPI 强调高性能与自动 OpenAPI 文档。PostgreSQL 原生支持 `json`/`jsonb`，其中 `jsonb` 查询效率更高并支持索引，但官方也提醒大型 JSON 文档更新会锁整行；PostgreSQL 默认隔离级别是 Read Committed，而更复杂的并发读改写更适合提高到 Serializable。Prisma 提供迁移历史、交互式事务，以及每次事务指定隔离级别的能力。对于状态推送，SSE 的 `EventSource` 是浏览器广泛可用的单向持久连接，而 WebSocket 提供双向会话；因此“世界状态/任务结果推送”优先用 SSE，“低延迟语音流”再用 WebSocket 或 WebRTC。citeturn19search5turn36search0turn28search0turn28search1turn20view0turn30view0turn30view1turn30view3turn30view4turn30view5turn21search4turn21search1

```mermaid
flowchart LR
    U[浏览器前端<br/>React + Vite] -->|文本/选择/上传音频| API[HTTP API<br/>Fastify]
    API --> DB[(PostgreSQL)]
    API --> RS[(Redis Streams 可选)]
    API --> OBJ[(对象存储 可选)]
    API --> W[Worker<br/>LLM/ASR 编排]
    W --> DB
    W --> RS
    W --> LLM[LLM Provider Adapter]
    W --> ASR[ASR Provider Adapter]
    API -->|SSE: world.updated<br/>task.updated| U
    U -->|必要时 WebSocket / WebRTC| ASR
```

候选技术栈比较如下。结合当前仓库已是 React/Vite/TS、且回合逻辑和 UI 命名已经成型，**推荐首选 A**。

| 方案 | 组成 | 适合阶段 | 优点 | 代价与注意事项 |
|---|---|---|---|---|
| A 推荐 | React/Vite + Fastify + Prisma + PostgreSQL + SSE，Redis 作为可选 worker/广播层 | MVP、v1 | 与现仓库语言一致；JSON Schema 路由校验清晰；Prisma 迁移和事务对 junior 友好；最适合 codex 大批量生成模板代码 | 需要自己组织模块边界，不像 NestJS 那样强约束 |
| B 企业规整 | React/Vite + NestJS + Prisma/PostgreSQL + Gateway + Queue | v1、长期 | 模块、依赖注入、WebSocket/Microservice 组织更强，后续多人协作更顺手 | 初学者上手成本更高，样板代码更多 |
| C AI 优先 | React/Vite + FastAPI + SQLModel/SQLAlchemy + PostgreSQL + Celery/Redis | 已有 Python AI 基础设施团队 | Python 生态里做 Prompt/评测/模型实验很顺；自动 OpenAPI 文档成熟 | 与当前 TS 前端仓库语言割裂，codex/junior 协作会跨语言加重沟通成本 |

就供应商与模型适配层而言，建议不要把任何一家云服务写死在业务层。OpenAI 官方文档已经把 Responses API、Structured Outputs、Speech to Text、Realtime transcription、WebRTC/WebSocket 路径都说明得很完整；阿里云百炼提供 OpenAI 兼容接口、Responses、Function Calling、JSON Mode、Session Cache/显式缓存，以及面向中文业务更友好的文档；DeepSeek 官方也提供 OpenAI/Anthropic 兼容、JSON 输出、context caching 与 strict tool calls beta。对于自托管，Qwen2.5 技术报告给了较完整的模型能力说明，vLLM 提供 OpenAI 兼容服务、结构化输出与前缀缓存，FunASR 和 Whisper 则覆盖中文和多语言 ASR 的两条典型路线。citeturn23search2turn14search4turn24search0turn23search1turn23search4turn15search4turn15search10turn15search2turn15search6turn15search7turn17search5turn17search2turn17search3turn17search9turn18search0turn27search1turn27search0turn27search2turn18search3turn16search2turn16search5

| 供应商或组合 | 适合什么 | 结构化输出能力 | 中文与语音 | 结论 |
|---|---|---|---|---|
| OpenAI Responses + Structured Outputs + Speech to Text / Realtime | 想最快拿到稳定 JSON Schema 输出、工具调用、实时语音实验 | 强；Structured Outputs 对 JSON Schema 约束最直接 | 中文可用；音频能力一体化；浏览器实时语音优先走 WebRTC | **国际通用首选** |
| 阿里云百炼 Qwen + 实时语音识别 | 重视中文资料、国内可达性、OpenAI 兼容迁移 | Function Calling 与 JSON Mode 都可用；JSON Mode 有“提示词必须包含 JSON”约束 | 中文/方言/热词/时间戳友好；TS 侧实时接入通常直接走 WebSocket | **中文资料优先首选** |
| DeepSeek API | 追求成本、OpenAI 兼容与较长上下文缓存 | JSON mode 可用；strict tool calls 在 beta 基地址可用 | 中文生态友好；ASR 需另配 | **低成本候选** |
| Qwen + vLLM + FunASR/Whisper | 必须自托管或离线部署 | vLLM 支持 OpenAI 兼容与结构化输出 | FunASR 更偏中文/工业落地，Whisper 多语言基线稳 | **私有化首选** |

**推荐落地结论：**

1. **MVP 默认栈：** React/Vite + Fastify + Prisma + PostgreSQL + SSE；文本 LLM 用 OpenAI 或百炼二选一；ASR 用“上传式 OpenAI Speech-to-Text”或“百炼非实时/实时 ASR 二选一”。  
2. **中文资料优先方案：** Qwen（百炼）+ 阿里云实时语音识别，Provider Adapter 外观仍然兼容 OpenAI 风格请求。citeturn15search4turn15search10turn16search0turn16search11
3. **长期私有化方案：** Qwen + vLLM，ASR 用 FunASR；必要时保留 Whisper 作为回退模型。citeturn27search1turn27search0turn18search3turn18search15turn16search2

## 数据模型与接口合同

“后端数据合理化”的核心不是把前端所有数组搬进数据库，而是把数据分成三层。**内容定义层**保存长期稳定的剧情内容与角色设定；**运行态层**保存当前 playthrough 的世界状态、事件日志、角色记忆和任务状态；**生成层**保存 LLM 产生但可追溯的反馈、对话和候选补丁。现有原型里的 `goals`、`notifications`、`mails`、`activeEvents`、`passiveEvents` 应分别迁移到“内容表”或版本化 JSON/YAML 内容包，而不是继续留在 `App.tsx` 中。这样可以避免“改剧情 = 改前端代码”的耦合。现有规范已经把事件基础模型、主动/被动事件、触发器、人物状态和组件责任拆得很清楚，正适合做这一步抽象。citeturn32view0turn32view1turn33view0

| 表名 | 作用 | 关键字段 |
|---|---|---|
| `users` | 账号或匿名绑定实体 | `id`, `auth_provider`, `display_name`, `created_at` |
| `playthroughs` | 一次游玩存档/周目 | `id`, `user_id`, `status`, `world_version`, `current_day`, `current_day_part`, `current_node_id` |
| `world_snapshots` | 某版本世界状态快照 | `id`, `playthrough_id`, `version`, `state_json`, `created_at` |
| `world_events` | 事件溯源日志 | `id`, `playthrough_id`, `version`, `event_type`, `event_payload_json`, `causation_id`, `correlation_id`, `created_at` |
| `story_nodes` | 长期剧情节点 | `id`, `chapter`, `title`, `node_type`, `entry_text`, `conditions_json`, `effects_preset_json` |
| `story_edges` | 节点分支边 | `id`, `from_node_id`, `to_node_id`, `priority`, `conditions_json`, `auto_trigger` |
| `content_events` | 内容型事件定义库 | `id`, `kind`, `title`, `interaction_type`, `template_json`, `tags_json`, `available_in_json` |
| `character_profiles` | 角色设定与发言风格 | `id`, `name`, `role`, `persona_json`, `voice_style`, `public_profile`, `private_flags_json` |
| `character_memories` | 角色短中长期记忆 | `id`, `playthrough_id`, `character_id`, `memory_type`, `summary`, `embedding_ref`, `source_event_ids_json` |
| `tasks` | 异步任务和编排状态 | `id`, `playthrough_id`, `task_type`, `status`, `input_json`, `result_json`, `error_json`, `retry_count` |
| `audio_inputs` | 用户上传音频和转写记录 | `id`, `playthrough_id`, `object_key`, `mime_type`, `duration_ms`, `transcript`, `language`, `asr_provider`, `confidence` |

建议把“世界状态字段”控制在一个**可枚举、可验证、可回放**的范围内；不要允许模型自由新增顶级 Key。最实用的做法是：关系型列保存最核心索引字段，`world_snapshots.state_json` 保存结构化主状态，`world_events.event_payload_json` 保存本次变更明细。PostgreSQL 官方建议多数应用优先使用 `jsonb`，因为它处理更快且支持索引；但也提醒大型 JSON 文档的更新会锁整行。因此世界状态 JSON 应该保持“固定骨架 + 中小体积”，而大文本、长日志、音频元数据不要都塞进一个巨型 snapshot。citeturn20view0

| 状态路径 | 类型 | 权威来源 | 是否持久化 | 是否允许 LLM 直接提议 |
|---|---|---|---|---|
| `time.day` | `number` | 后端规则引擎 | 是 | 否 |
| `time.dayPart` | `enum` | 后端规则引擎 | 是 | 否 |
| `player.energy.dailyMax` | `number` | 后端规则引擎 | 是 | 否 |
| `player.energy.remainingToday` | `number` | 后端规则引擎 | 是 | 否 |
| `player.mental` | `0..100` | 后端规则 + 有界 patch | 是 | 是，限幅 |
| `player.pressure` | `0..100` | 后端规则 + 有界 patch | 是 | 是，限幅 |
| `player.debuffs` | `string[]` 或对象数组 | 后端规则引擎 | 是 | 只能建议，不可直写任意值 |
| `goals.currentGoalId` | `string` | 玩家选择/后端规则 | 是 | 否 |
| `relationships.<npcId>` | `-100..100` | 后端规则 + 有界 patch | 是 | 是，限幅 |
| `story.currentNodeId` | `string` | 分支判定器 | 是 | 否 |
| `story.unlockedNodeIds` | `string[]` | 分支判定器 | 是 | 只允许从白名单里建议解锁 |
| `queues.passiveEventIds` | `string[]` | 后端规则引擎 | 否，可由事件重建 | 否 |
| `mail.unreadCount` | `number` | 由邮件表派生 | 否，派生 | 否 |
| `llm.lastFeedback` | 对象 | 生成层 | 是 | 是，但需校验 |

建议定义一个受控的 `WorldPatch` 合同，让所有 LLM 世界更新都落在这个格式里。对于 OpenAI，可以直接使用 Structured Outputs；对于百炼，可优先用 Function Calling 或 JSON Mode + 服务端校验；对于 DeepSeek，则优先 strict tool calls beta，否则自己做 JSON Schema 校验与重试。官方文档都强调了结构化输出/工具调用的可用性，但也都要求你在应用侧做自己的参数解析与校验。citeturn14search4turn15search2turn15search7turn17search9turn17search10

```ts
export type WorldPatch = {
  actionId: string;
  expectedWorldVersion: number;

  statDelta?: {
    mental?: number;      // -10 ~ +10
    pressure?: number;    // -10 ~ +10
  };

  relationshipDelta?: Record<string, number>; // npcId -> -10 ~ +10

  setFlags?: Record<string, boolean>;
  unlockNodeIds?: string[];
  enqueuePassiveEventIds?: string[];
  enqueueSuddenEventIds?: string[];

  npcReplies?: Array<{
    characterId: string;
    tone: "warm" | "neutral" | "cold" | "urgent";
    text: string;
    visibility: "player" | "system";
  }>;

  publicFeedback: string;       // 给玩家看的摘要
  internalReasoning?: string;   // 仅日志，不回显前端

  confidence?: number;          // 0 ~ 1
};
```

接口设计建议如下。这里故意把“文本动作”“音频输入”“回合推进”“任务状态”“状态流”拆开，原因是这样最容易做幂等、重试和被动转同步。

| 方法 | 路径 | 用途 | 幂等策略 | 返回 |
|---|---|---|---|---|
| `POST` | `/v1/playthroughs` | 创建匿名或登录存档 | 客户端可重试；服务端生成新档 | `playthroughId`, `worldVersion`, 初始 snapshot |
| `GET` | `/v1/playthroughs/:id/world` | 拉取当前权威世界状态 | 无 | 当前 snapshot + 最近事件摘要 |
| `GET` | `/v1/playthroughs/:id/events` | 拉取某版本之后的事件 | `afterVersion` | 事件数组 |
| `GET` | `/v1/playthroughs/:id/stream` | SSE 状态流 | 浏览器自动重连 | `world.updated`, `task.updated`, `task.failed` |
| `POST` | `/v1/playthroughs/:id/actions/text` | 提交文本/选项/精力动作 | `clientActionId` 唯一索引 | 同步 `200` 或异步 `202 taskId` |
| `POST` | `/v1/playthroughs/:id/actions/audio` | 上传音频并发起 ASR | `clientAudioId` | `audioInputId`, `taskId` |
| `POST` | `/v1/playthroughs/:id/turns/advance` | 结束当前时段并结算 | `expectedWorldVersion` + `Idempotency-Key` | 新版本或任务 |
| `GET` | `/v1/playthroughs/:id/tasks/:taskId` | 查询异步任务 | 无 | `status`, `result`, `error` |
| `POST` | `/v1/playthroughs/:id/replay` | 管理员/测试环境重放事件 | 限内部 | 生成校验结果 |

如果继续沿用 TypeScript，全栈可以把 Prisma schema、JSON Schema、前端 DTO 和 Codex 提示模板统一放到一个 `packages/contracts` 目录里。Prisma 官方文档明确支持迁移历史与交互式事务，这非常适合“先让 Codex 生成 base schema，再由 junior 按迁移文件逐步确认”的做法。citeturn30view3turn30view4

## 事件流与状态同步

状态同步与持久化的主张只有一句话：**数据库是唯一事实来源，SSE/WebSocket 只是同步通道，LLM 是建议者不是提交者。** PostgreSQL 默认 Read Committed，简单请求足够；但对于“读取当前世界版本 → 验证是否冲突 → 写事件 → 写快照 → 版本 +1”这种流程，建议直接使用 Serializable 事务，并在冲突时重试。Prisma 文档同样建议在可能出现写冲突或死锁的场景中显式提高隔离级别并对冲突做重试处理。citeturn30view0turn30view1turn30view5

| 事件类型 | 触发者 | 典型载荷 | 是否持久化 |
|---|---|---|---|
| `player.action.submitted` | API | 玩家动作、精力、输入方式、文本或 transcript 引用 | 是 |
| `audio.uploaded` | API | `audioInputId`, `mimeType`, `objectKey` | 是 |
| `asr.completed` | Worker | transcript、语言、置信度 | 是 |
| `turn.advance.requested` | API | `expectedWorldVersion`, `fromDayPart` | 是 |
| `rules.passive.enqueued` | Rule Engine | passive ids | 是 |
| `rules.sudden.enqueued` | Rule Engine | sudden ids | 是 |
| `llm.adjudication.requested` | Worker | prompt context refs、schema version | 是 |
| `llm.patch.proposed` | Worker | `WorldPatch` 原始输出 | 是 |
| `llm.patch.validated` | Validator | 标准化 patch | 是 |
| `world.updated` | DB tx / Outbox | `newVersion`, diff summary | 是 |
| `npc.replies.created` | Worker | 多角色回复数组 | 是 |
| `task.updated` | Task system | `queued/running/succeeded/failed` | 是 |
| `client.synced` | Frontend | 最后收到版本号 | 否，可观测性可选 |

最重要的执行链路如下。SSE 负责把 `world.updated` 与 `task.updated` 推到前端；如果后期实例数上来，再用 Redis Streams 做跨实例广播或 worker 消费。Redis 官方把 Streams 定义为类似 append-only log、带 consumer groups 的数据结构，正适合这里的“短期广播 + replay 少量近期事件”用途；但在真正需要之前，它不是 MVP 必选项。citeturn21search4turn19search1turn19search7

```mermaid
sequenceDiagram
    participant P as 玩家
    participant UI as 前端
    participant API as Fastify API
    participant W as Worker
    participant ASR as ASR 服务
    participant LLM as LLM 服务
    participant DB as PostgreSQL

    P->>UI: 输入文本或录音
    alt 语音输入
        UI->>API: POST /actions/audio
        API->>DB: 写 audio_inputs + tasks
        API-->>UI: 202 + taskId + audioInputId
        W->>ASR: 转写音频
        ASR-->>W: transcript
        W->>DB: 写 asr.completed
        UI-->>P: 展示 transcript 候选
    end

    UI->>API: POST /actions/text
    API->>DB: 写 player.action.submitted
    API-->>UI: 202 + adjudication taskId

    W->>DB: 读取当前 snapshot + 最近 events + 角色资料/记忆
    W->>LLM: 请求结构化 WorldPatch + npcReplies
    LLM-->>W: patch + replies
    W->>DB: Serializable 事务提交<br/>append events / update snapshot / version++
    DB-->>UI: SSE world.updated / task.succeeded
    UI-->>P: 展示反馈、对话与新状态
```

现有规范中的 UI 状态机可以保留，但要把“本地结算”换成“本地编辑 + 远端裁决”。下面是建议的新状态机；它与规范中的 `main_idle / info_panel_open / passive_event_blocking / sudden_event_prompt / result_summary` 一致，只是新增了 `llm_adjudicating` 与 `correction_needed` 两个服务端协同状态。citeturn33view0

```mermaid
stateDiagram-v2
    [*] --> main_idle

    main_idle --> info_panel_open: 打开目标/通知/邮件
    main_idle --> action_editing: 打开主动事件
    main_idle --> turn_resolving: 结束时段

    action_editing --> llm_adjudicating: 提交文本/语音
    llm_adjudicating --> result_summary: patch 校验并提交成功
    llm_adjudicating --> correction_needed: transcript/patch 无法通过校验
    correction_needed --> action_editing: 玩家修正后重提

    turn_resolving --> passive_event_blocking: 命中被动事件
    turn_resolving --> sudden_event_prompt: 命中突发主动事件
    turn_resolving --> main_idle: 无新事件

    passive_event_blocking --> main_idle: 队列清空
    sudden_event_prompt --> action_editing: 立刻处理
    sudden_event_prompt --> main_idle: 放一放

    result_summary --> main_idle
```

长期分支剧情建议做成“显式节点图 + 受限补丁”的混合树，而不是把整条剧情写成一个无限自由对话。这样的好处是：可测、可重放、可回滚、可做 A/B 内容替换。示意图如下。

```mermaid
flowchart TD
    A[当前节点: 第一天晚间] --> B{世界条件判定}
    B -->|旁听组会=true 且 师兄关系>=40| C[解锁: 跟师兄复盘组会]
    B -->|作品证据>=50 且 教师信任>=40| D[解锁: 作品展示支线]
    B -->|压力>=70| E[插入: 压力警告/恢复事件]
    B -->|熬夜=true| F[追加: 次日疲劳 debuff]
    C --> G[LLM 生成节点内多角色对话]
    D --> G
    E --> H[后端规则直出反馈]
    F --> H
```

实际同步策略建议如下：

1. 前端提交所有写请求时，都带 `expectedWorldVersion` 与 `clientActionId`。  
2. 后端先写一条 `player.action.submitted` 事件，再异步发起 LLM/ASR 任务。  
3. Worker 读取 snapshot + 最近 N 条事件 + 角色记忆摘要，构建裁决上下文。  
4. LLM 只返回 `WorldPatch` 和 `npcReplies`，不允许执行 SQL、拼接 schema 或返回未知字段。  
5. Validator 做四层校验：JSON Schema、字段白名单、数值限幅、剧情白名单。  
6. 通过后在一个 Serializable 事务里：写 `world_events`，写 `world_snapshots`，更新 `playthroughs.world_version`。  
7. 事务成功后再从 outbox/SSE 推给前端；失败则写 `task.failed`，前端提示玩家重试或回退。  

## 里程碑与运行考量

下面的工期是**估算**，前提是：1 名能做架构与后端的开发者、1 名 junior、再加 Codex 批量生成样板和测试骨架。因为用户没有给出人员、预算和并发量，所以这里只提供“低并发 Web 首发”的可执行路径，而不是企业级多区多活计划。

| 阶段 | 建议工期 | 必做范围 | 完成标准 |
|---|---|---|---|
| MVP | 2–3 周 | 抽离前端类型；新增 Fastify + Prisma + PostgreSQL；文本动作提交；世界状态快照；事件日志；简单 SSE；上传式音频转写；单角色/多角色基础反馈 | 刷新页面后世界状态不丢；文本与音频都能驱动状态更新；回合推进与存档有效 |
| v1 | 3–5 周 | 任务队列；角色记忆；显式剧情节点/边；多角色对话编排；冲突重试；审计日志；Playwright E2E | 长期分支可复现；重复提交不产生重复写入；断线重连后状态一致 |
| 长期扩展 | 6 周以上 | 实时语音；WebRTC；多模型路由；私有化部署；内容编辑器；回放工具；运营埋点与模型评测 | 低延迟语音连续对话、供应商切换、剧情内容运营化 |

安全、隐私、成本和扩展性必须从第一天就压在设计里，而不是等“功能做完”再补。OpenAI 官方 API 文档明确要求 API key 只能在服务端保存，不应暴露到浏览器；OpenAI Realtime 文档也强调真实业务逻辑应放在你的应用服务器而不是直接下放到客户端。Fastify 官方则明确提醒：schema 被当作应用代码执行，不应接受用户或 LLM 直接生成的 schema。citeturn14search12turn23search9turn36search0

| 维度 | 建议做法 | 优先级 |
|---|---|---|
| 密钥安全 | 所有 LLM/ASR API Key 只放服务端；浏览器只拿短期会话 token 或调用自家后端 | 必做 |
| 输入审查 | 用户自由文本先做高风险分类；需要时接 Moderation；不通过则不给模型 | 必做 |
| LLM 输出审查 | 所有 `WorldPatch` 经过 Schema 校验、字段白名单与数值限幅；不合法直接丢弃 | 必做 |
| 数据最小化 | 默认不长期保存原始音频；只持久化 transcript 和必要元数据；音频可设置过期清理 | 必做 |
| 隐私隔离 | PII 与世界状态分表；日志里不写明文 key、音频链接签名或长 prompt 原文 | 必做 |
| 成本控制 | 把静态 prompt 前缀固定、动态内容放后；热点分支做 prompt/session cache；离线评测与批处理走后台 | 高 |
| 可扩展性 | 写路径始终经过 DB 事务；推送通道可从单实例 SSE 进化为 Redis Streams 广播 | 高 |

对音频输入，还要额外考虑浏览器约束。`navigator.mediaDevices`/`getUserMedia()` 需要安全上下文；`MediaRecorder` 在主流浏览器里已广泛可用。也就是说，**MVP 录音功能必须建立在 HTTPS 上**，而不是只在本地开发里能用。OpenAI 的文件型 Speech-to-Text 当前也有 25MB 上传限制，因此前端最好限制单次录音时长并做压缩格式选择。citeturn22search11turn22search1turn22search0turn24search0

在成本方面，官方资料已经给出几个非常实用的优化点。OpenAI Prompt Caching 可以在支持的模型上显著降低延迟和输入 token 成本；其成本优化文档建议减少请求数、减少 token、使用更小模型、把低优先级任务放到异步批处理。阿里云百炼提供 session cache 与显式缓存，后者文档明确写出在有命中的情况下可以显著节省成本；DeepSeek 官方也把 context caching 作为默认能力之一。对这个项目来说，最有效的办法不是一开始上最便宜的模型，而是**切成两类模型**：便宜模型负责 NPC 闲聊与摘要，较强模型只负责世界补丁裁决。citeturn26search0turn26search1turn15search6turn15search10turn17search3turn17search11

建议的预算/部署档位如下：

| 档位 | 预算假设 | 推荐组合 | 说明 |
|---|---|---|---|
| 低 | 未指定，尽量压缩 | Fastify + PostgreSQL；无 Redis；上传式 ASR；单一 LLM 供应商 | 够做 MVP |
| 中 | 可接受少量云服务开销 | App + Worker 分离；SSE；Redis 可选；ASR 与 LLM 分开 | 最平衡 |
| 高 | 重视延迟与扩展 | Realtime/WebRTC；对象存储；多供应商路由；评测体系 | 适合长期产品化 |

## 用例、测试与开发任务

**完整用例一：文本输入驱动世界更新**

场景取自现有原型中的“旁听组会/卷大作业”类 `text` 事件。玩家在“旁听组会”里输入自己的问题，后端把它当作一次动作提交，LLM 根据当前世界状态与角色资料返回受限 `WorldPatch` 和 NPC 回复。现有仓库已经有这类文本交互入口；做后端化时，不需要改 UI 形态，只需要把 `eventText` 的处理从本地状态改为 API 提交。citeturn34view1turn34view2turn7view3

请求示例：

```json
POST /v1/playthroughs/p_001/actions/text
{
  "clientActionId": "act_20260531_001",
  "expectedWorldVersion": 12,
  "eventId": "lab_meeting",
  "allocatedEnergy": 3,
  "inputMode": "text",
  "userText": "我会重点问师兄这个方向的数据清洗成本和复现实验应该先看哪几篇论文。"
}
```

LLM 结构化返回示例：

```json
{
  "actionId": "act_20260531_001",
  "expectedWorldVersion": 12,
  "statDelta": {
    "mental": -1,
    "pressure": 3
  },
  "relationshipDelta": {
    "npc_senior_chenyue": 6
  },
  "setFlags": {
    "attended_lab_meeting": true
  },
  "unlockNodeIds": [
    "node_lab_followup_chat"
  ],
  "enqueuePassiveEventIds": [
    "mail_lab_followup"
  ],
  "npcReplies": [
    {
      "characterId": "npc_senior_chenyue",
      "tone": "warm",
      "text": "你这个问题问得很像真准备做事的人，不是来随便听一耳朵的。",
      "visibility": "player"
    }
  ],
  "publicFeedback": "你带着具体问题去旁听，师兄注意到了你的准备程度；你对实验室方向的理解有所提升，但今晚压力也随之上升。"
}
```

事务提交后的响应示例：

```json
{
  "playthroughId": "p_001",
  "newWorldVersion": 13,
  "result": {
    "title": "旁听组会已结算",
    "feedback": "你带着具体问题去旁听，师兄注意到了你的准备程度；你对实验室方向的理解有所提升，但今晚压力也随之上升。"
  }
}
```

**完整用例二：语音输入驱动关系与边界更新**

这个用例取自原型中的“室友邀约”类 `choice` 事件。玩家说出“我今天只玩半小时，十点前我要回来写作业”，系统先录音上传、再转写、再把 transcript 归一化为“接受但设边界”的动作意图，最后更新关系和时间资源。浏览器录音部分可直接使用 `getUserMedia()` + `MediaRecorder`；如果后期追求更低延迟再切到实时 WebSocket/WebRTC。citeturn22search1turn22search0turn21search1turn23search4turn16search11

音频上传响应：

```json
POST /v1/playthroughs/p_001/actions/audio
{
  "audioInputId": "aud_001",
  "taskId": "task_asr_001",
  "status": "queued"
}
```

ASR 完成事件：

```json
{
  "taskId": "task_asr_001",
  "status": "succeeded",
  "audioInputId": "aud_001",
  "transcript": "我今天只玩半小时 十点前我要回来写作业",
  "language": "zh",
  "confidence": 0.93
}
```

归一化动作请求：

```json
POST /v1/playthroughs/p_001/actions/text
{
  "clientActionId": "act_20260531_002",
  "expectedWorldVersion": 13,
  "eventId": "roommate_game",
  "allocatedEnergy": 1,
  "inputMode": "voice_transcript",
  "sourceAudioInputId": "aud_001",
  "userText": "我今天只玩半小时，十点前我要回来写作业。"
}
```

返回补丁：

```json
{
  "actionId": "act_20260531_002",
  "expectedWorldVersion": 13,
  "statDelta": {
    "pressure": -3
  },
  "relationshipDelta": {
    "npc_roommate_zhouqi": 4
  },
  "setFlags": {
    "roommate_boundary_set": true
  },
  "npcReplies": [
    {
      "characterId": "npc_roommate_zhouqi",
      "tone": "warm",
      "text": "行，那就半小时，别又坐那儿卷到两点。",
      "visibility": "player"
    }
  ],
  "publicFeedback": "你接受了邀约但明确了边界，室友关系略有提升，同时没有完全打乱晚上的学习计划。"
}
```

后端提交代码骨架建议如下。这里用 Prisma 的交互式事务和 Serializable 隔离级别，符合官方推荐的“读-改-写”事务形态。citeturn30view4turn30view5

```ts
import { Prisma, PrismaClient } from "@prisma/client";
import Fastify from "fastify";

const prisma = new PrismaClient();
const app = Fastify();

app.post("/v1/playthroughs/:id/actions/text", async (req, reply) => {
  const { id } = req.params as { id: string };
  const body = req.body as {
    clientActionId: string;
    expectedWorldVersion: number;
    eventId: string;
    allocatedEnergy: number;
    inputMode: "text" | "voice_transcript";
    userText: string;
    sourceAudioInputId?: string;
  };

  // 这里只做输入校验与任务创建，不直接让模型写库
  const task = await prisma.task.create({
    data: {
      playthroughId: id,
      taskType: "llm_adjudication",
      status: "queued",
      inputJson: body as any
    }
  });

  return reply.code(202).send({
    playthroughId: id,
    taskId: task.id,
    status: "queued"
  });
});

export async function applyValidatedPatch(
  playthroughId: string,
  patch: {
    actionId: string;
    expectedWorldVersion: number;
    publicFeedback: string;
    statDelta?: { mental?: number; pressure?: number };
    relationshipDelta?: Record<string, number>;
  }
) {
  return prisma.$transaction(
    async (tx) => {
      const playthrough = await tx.playthrough.findUniqueOrThrow({
        where: { id: playthroughId }
      });

      if (playthrough.worldVersion !== patch.expectedWorldVersion) {
        throw new Error("WORLD_VERSION_CONFLICT");
      }

      const nextVersion = playthrough.worldVersion + 1;

      await tx.worldEvent.create({
        data: {
          playthroughId,
          version: nextVersion,
          eventType: "world.updated",
          eventPayloadJson: patch as any,
          causationId: patch.actionId,
          correlationId: patch.actionId
        }
      });

      await tx.playthrough.update({
        where: { id: playthroughId },
        data: { worldVersion: nextVersion }
      });

      // 省略 snapshot merge 逻辑
      return { nextVersion };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      timeout: 10000
    }
  );
}
```

前端录音 Hook 的 MVP 版本可以非常简单。`MediaRecorder` 足够支撑“按住说话/点击开始-停止/上传 blob”的第一阶段需求。citeturn22search0turn22search6turn22search14

```ts
import { useRef, useState } from "react";

export function useVoiceCapture() {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const [recording, setRecording] = useState(false);

  async function start() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream, {
      mimeType: "audio/webm"
    });

    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.start();
    mediaRecorderRef.current = recorder;
    setRecording(true);
  }

  async function stop(): Promise<Blob | null> {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return null;

    return new Promise((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setRecording(false);
        resolve(blob);
      };
      recorder.stop();
    });
  }

  return { recording, start, stop };
}
```

测试应分四层来做，而不是只做 E2E。Playwright 官方文档说明了 Playwright Test 自带 runner、assertions、isolation 和 parallelization；目前仓库虽已有 `playwright` 依赖，但还没有形成完整测试骨架，因此建议在重构时一并补齐。对 LLM 输出，则应增加“结构化合同测试”和“重放一致性测试”，必要时还可以参考 OpenAI 官方 cookbook 里针对 structured outputs 的评测示例。citeturn29search0turn29search1turn38view0turn14search8

| 测试层 | 重点测试点 | 通过标准 |
|---|---|---|
| 单元测试 | 剧情条件求值、数值限幅、版本冲突、patch validator、transcript 归一化 | 纯函数全部可脱离网络运行 |
| 集成测试 | `actions/text` → task → LLM stub → tx 提交；`actions/audio` → ASR stub → transcript → patch 提交 | 单次请求只生成一次 `world.updated` |
| 回放测试 | 用事件日志重建 snapshot，并比较 hash/关键字段 | 相同日志能重建相同状态 |
| E2E 测试 | 玩家完成一轮文本动作、一轮语音动作、刷新页面后状态保持、SSE 重连恢复 | 前端展示与后端 snapshot 一致 |

**建议验收标准：**

1. 玩家提交文本后，世界状态在刷新页面后仍保留。  
2. 玩家录音上传后，能得到 transcript，并能继续完成一次动作结算。  
3. 任意重复点击提交都不会造成重复事件写入。  
4. `expectedWorldVersion` 冲突时，后端返回 409 或明确失败码，前端能重新同步。  
5. 回合推进仍遵守现有规范中的时段、被动事件、突发主动事件与阻塞优先级。citeturn32view1turn33view0

**junior 程序员逐步实现清单：**

1. 把 `App.tsx` 中所有类型定义抽到 `src/domain/types.ts`。  
2. 把 `goals`、`notifications`、`mails`、`activeEvents`、`passiveEvents` 抽到 `src/content/*.ts`。  
3. 新建 `server/` 目录，初始化 Fastify 项目。  
4. 新建 Prisma schema，先建 `playthroughs / world_snapshots / world_events / tasks` 四张最小表。  
5. 实现 `POST /playthroughs` 和 `GET /world`。  
6. 把前端的“本地确认事件”改成调用 `POST /actions/text`。  
7. 先用假 LLM stub 返回固定 patch，让整条写库链路跑通。  
8. 再接真实 LLM Provider Adapter。  
9. 再接 `actions/audio` 与 ASR。  
10. 最后补 SSE、回放测试与 Playwright E2E。  

**Codex 提示模板一：生成后端骨架**

```text
你是一个 TypeScript 全栈工程师。请为一个 Vite + React 前端仓库新增 Fastify + Prisma + PostgreSQL 后端，要求：
- 使用 pnpm workspace 或 npm workspaces
- 新增 packages/contracts, apps/web, apps/server 结构
- server 使用 Fastify
- Prisma 建立 playthroughs, world_snapshots, world_events, tasks 四张表
- 生成最小可运行的 /health, POST /v1/playthroughs, GET /v1/playthroughs/:id/world
- 输出完整目录树、package.json 修改、Prisma schema、启动脚本
- 所有代码使用 TypeScript
- 不要引入未解释的黑盒依赖
```

**Codex 提示模板二：生成世界状态与 patch 校验器**

```text
请根据以下 WorldPatch 接口，生成：
- JSON Schema
- TypeScript runtime validator
- numeric clamp 工具
- whitelist 校验工具
- normalizePatch() 函数
要求：
- 非白名单字段直接报错
- mental/pressure delta 限制在 -10 到 +10
- relationship delta 限制在 -10 到 +10
- unlockNodeIds 必须在 allowedNodeIds 白名单里
- 给出 Vitest 单元测试
```

**Codex 提示模板三：生成 LLM Provider Adapter**

```text
请实现一个 provider-agnostic 的 LLM 适配层：
- interface LlmProvider { adjudicateAction(...): Promise<WorldPatch>; generateNpcReplies(...): Promise<NpcReply[]> }
- 实现 OpenAIProvider 和 DashScopeProvider 两个类
- 适配层不允许业务层知道任何供应商特有字段
- 需要支持 structured output / function calling
- 失败时返回可重试错误类型
- 写出最小 fake provider 供测试使用
```

**Codex 提示模板四：生成语音输入链路**

```text
请为 React 前端生成 useVoiceCapture Hook，并为 Fastify 后端生成 multipart 音频上传接口：
- 前端使用 getUserMedia + MediaRecorder
- 上传 audio/webm blob
- 后端保存 audio_inputs 记录并返回 taskId
- Worker 使用假 ASR provider 返回 transcript
- 前端收到 transcript 后允许用户确认再提交动作
- 给出一个最小可运行示例
```

如果按这份文档推进，最关键的不是“先接哪家模型”，而是先把**世界状态权威性、事件日志、剧情节点图、版本冲突、结构化输出校验**这五件事做扎实。只要这五件事先落地，LLM、ASR、WebRTC、私有化部署和多角色对话都只是后续能力扩展；反过来，如果先把对话做得很炫，却没有后端状态内核，项目很快会陷入“能聊但不可测、可玩但不可存、像剧情但不可回放”的局面。citeturn14search4turn23search2turn30view5turn33view0
import {
  Check,
  ChevronRight,
  Clock3,
  Minus,
  Moon,
  Plus,
  SunMedium,
  X
} from "lucide-react";

import {
  dayPartMeta,
  goals,
  mails,
  notifications,
  playerPortrait,
  uiAssets
} from "./content/gameContent";
import type {
  ActionResult,
  ActiveEvent,
  DayPart,
  GameTimestamp,
  GoalCard,
  MailCard,
  NotificationCard,
  PanelId,
  PassiveEvent,
  Priority
} from "./domain/types";
import { useGameSession } from "./hooks/useGameSession";
import { useVoiceCapture } from "./hooks/useVoiceCapture";

function getEventIcon(event: ActiveEvent) {
  return <img src={uiAssets.event} alt={`${event.shortTitle} 图标`} />;
}

function formatTimestamp(timestamp: GameTimestamp) {
  return `第 ${timestamp.day} 天 ${dayPartMeta[timestamp.dayPart].label}`;
}

function sourceLabel(source: NotificationCard["source"] | PassiveEvent["source"]) {
  const labels = {
    school: "学校",
    system: "系统",
    course: "课程",
    lab: "实验室",
    story: "剧情"
  };
  return labels[source];
}

function priorityLabel(priority: Priority) {
  return priority === "critical" ? "紧急" : priority === "important" ? "重要" : "普通";
}

export default function App() {
  const {
    day,
    dayPart,
    activePanel,
    remainingEnergy,
    dailyMax,
    mental,
    pressure,
    debuffs,
    allocatedEnergy,
    eventText,
    selectedChoice,
    result,
    restChoiceOpen,
    currentGoal,
    selectedGoal,
    selectedNotification,
    selectedMail,
    currentPassive,
    currentSudden,
    activeEvent,
    visibleEvents,
    blocking,
    statusText,
    openPanel,
    closePanel,
    selectGoal,
    selectNotification,
    selectMail,
    openEvent,
    closePassiveEvent,
    postponeSuddenEvent,
    handleSuddenEventNow,
    endTurn,
    restUntilMorning,
    enterLateNight,
    closeRestChoice,
    confirmActiveEvent,
    closeResult,
    cancelActiveEvent,
    setAllocatedEnergy,
    setEventText,
    setSelectedChoice,
    uploadVoiceTranscript
  } = useGameSession();

  return (
    <main className="game-shell">
      <SceneBackground dayPart={dayPart} />
      <div className="hud-layer" aria-hidden={blocking ? "true" : "false"}>
        <TopHud
          day={day}
          dayPart={dayPart}
          currentGoal={currentGoal}
          onGoalClick={() => openPanel("goals")}
        />
        <LeftNav activePanel={activePanel} onOpenPanel={openPanel} />
        <PlayerStatusPanel
          remainingEnergy={remainingEnergy}
          dailyMax={dailyMax}
          mental={mental}
          pressure={pressure}
          debuffs={debuffs}
          statusText={statusText}
        />
        <ActiveEventBar events={visibleEvents} remainingEnergy={remainingEnergy} onOpenEvent={openEvent} />
        <button className="end-turn" type="button" onClick={endTurn}>
          <img src={uiAssets.endTurn} alt="" />
          <span>结束回合</span>
          <ChevronRight size={22} />
        </button>
      </div>

      {activePanel && (
        <InfoDrawer
          panel={activePanel}
          selectedGoal={selectedGoal}
          selectedNotification={selectedNotification}
          selectedMail={selectedMail}
          onClose={closePanel}
          onSelectGoal={selectGoal}
          onSelectNotification={selectNotification}
          onSelectMail={selectMail}
        />
      )}

      {currentPassive && <PassiveEventModal event={currentPassive} onClose={closePassiveEvent} />}
      {currentSudden && (
        <SuddenEventPrompt event={currentSudden} onHandleNow={handleSuddenEventNow} onPostpone={postponeSuddenEvent} />
      )}
      {activeEvent && (
        <ActiveEventModal
          event={activeEvent}
          allocatedEnergy={allocatedEnergy}
          remainingEnergy={remainingEnergy}
          eventText={eventText}
          selectedChoice={selectedChoice}
          onEnergyChange={setAllocatedEnergy}
          onTextChange={setEventText}
          onChoiceChange={setSelectedChoice}
          onVoiceTranscript={uploadVoiceTranscript}
          onCancel={cancelActiveEvent}
          onConfirm={confirmActiveEvent}
        />
      )}
      {restChoiceOpen && (
        <RestChoiceModal
          remainingEnergy={remainingEnergy}
          onRest={restUntilMorning}
          onLateNight={enterLateNight}
          onCancel={closeRestChoice}
        />
      )}
      {result && <ResultModal result={result} onClose={closeResult} />}
    </main>
  );
}

function SceneBackground({ dayPart }: { dayPart: DayPart }) {
  const meta = dayPartMeta[dayPart];
  return (
    <div className={`scene-background scene-${dayPart}`}>
      <img src={meta.background} alt="" />
      <div className="scene-wash" />
      <div className="scene-grain" />
      <div className="scene-caption">
        <span>{meta.label}</span>
        <strong>{meta.atmosphere}</strong>
      </div>
    </div>
  );
}

function TopHud({
  day,
  dayPart,
  currentGoal,
  onGoalClick
}: {
  day: number;
  dayPart: DayPart;
  currentGoal: GoalCard;
  onGoalClick: () => void;
}) {
  return (
    <header className="top-hud">
      <div className="top-tools">
        <button type="button" title="设置">
          <img src={uiAssets.settings} alt="" />
          <span>设置</span>
        </button>
        <button type="button" title="BGM">
          <img src={uiAssets.bgm} alt="" />
          <span>BGM</span>
        </button>
      </div>

      <button className="current-goal" type="button" onClick={onGoalClick}>
        <img src={uiAssets.goal} alt="" />
        <span>当前目标：</span>
        <strong>{currentGoal.title}</strong>
      </button>

      <div className="time-block">
        <Clock3 size={22} />
        <span>第 {day} 天</span>
        <strong>
          {dayPartMeta[dayPart].label} {dayPartMeta[dayPart].displayTime}
        </strong>
      </div>

    </header>
  );
}

function LeftNav({ activePanel, onOpenPanel }: { activePanel: PanelId | null; onOpenPanel: (panel: PanelId) => void }) {
  const items: Array<{ id: PanelId; label: string; icon: JSX.Element }> = [
    { id: "goals", label: "目标栏", icon: <img src={uiAssets.goal} alt="" /> },
    { id: "notifications", label: "通知", icon: <img src={uiAssets.notification} alt="" /> },
    { id: "mail", label: "邮件", icon: <img src={uiAssets.mail} alt="" /> }
  ];

  return (
    <nav className="left-nav" aria-label="功能栏">
      {items.map((item) => (
        <button
          key={item.id}
          className={activePanel === item.id ? "active" : ""}
          type="button"
          onClick={() => onOpenPanel(item.id)}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function PlayerStatusPanel({
  remainingEnergy,
  dailyMax,
  mental,
  pressure,
  debuffs,
  statusText
}: {
  remainingEnergy: number;
  dailyMax: number;
  mental: number;
  pressure: number;
  debuffs: string[];
  statusText: string;
}) {
  return (
    <aside className="player-status">
      <div className="avatar-seal">
        <img src={playerPortrait} alt="" />
      </div>
      <div>
        <h2>林知远</h2>
        <p>{statusText}</p>
        <dl>
          <div>
            <dt>精力</dt>
            <dd>
              {remainingEnergy}/{dailyMax}
            </dd>
          </div>
          <div>
            <dt>精神</dt>
            <dd>{mental}</dd>
          </div>
          <div>
            <dt>压力</dt>
            <dd>{pressure}</dd>
          </div>
        </dl>
        <span className={debuffs.length > 0 ? "status-tag danger" : "status-tag"}>{debuffs[0] ?? "无异常状态"}</span>
      </div>
    </aside>
  );
}

function ActiveEventBar({
  events,
  remainingEnergy,
  onOpenEvent
}: {
  events: ActiveEvent[];
  remainingEnergy: number;
  onOpenEvent: (event: ActiveEvent) => void;
}) {
  return (
    <section className="event-bar" aria-label="主动事件">
      <div className="event-bar-title">
        <span>主动事件</span>
        <small>点击卡片决定当前行为</small>
      </div>
      <div className="event-cards">
        {events.map((event, index) => {
          const disabled = remainingEnergy < event.minEnergy;
          return (
            <button
              key={event.id}
              className={`event-card ${event.kind === "sudden_active" ? "event-card-sudden" : "event-card-routine"}`}
              type="button"
              onClick={() => onOpenEvent(event)}
              disabled={disabled}
            >
              <div className="event-thumb">
                <img src={event.imageUrl} alt="" />
                <span className="event-icon">{getEventIcon(event)}</span>
              </div>
              <div className="event-card-copy">
                <span className="event-index">ACTION {String(index + 1).padStart(2, "0")}</span>
                <strong>{event.shortTitle}</strong>
                <span className="event-type">{event.kind === "sudden_active" ? "突发主动" : "常规主动"}</span>
                <small className="event-cost">
                  精力 {event.minEnergy}-{event.maxEnergy}
                </small>
                {event.expiresAtText && <em>{event.expiresAtText}</em>}
              </div>
            </button>
          );
        })}
        {Array.from({ length: Math.max(0, 4 - events.length) }).map((_, index) => (
          <div className="event-slot-empty" key={`empty-${index}`}>
            <span>空余行动槽</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function InfoDrawer({
  panel,
  selectedGoal,
  selectedNotification,
  selectedMail,
  onClose,
  onSelectGoal,
  onSelectNotification,
  onSelectMail
}: {
  panel: PanelId;
  selectedGoal: GoalCard;
  selectedNotification: NotificationCard;
  selectedMail: MailCard;
  onClose: () => void;
  onSelectGoal: (goalId: string) => void;
  onSelectNotification: (notificationId: string) => void;
  onSelectMail: (mailId: string) => void;
}) {
  const title = panel === "goals" ? "目标栏" : panel === "notifications" ? "通知" : "邮件";

  return (
    <aside className="info-drawer">
      <div className="drawer-header">
        <div>
          <span>信息面板</span>
          <h2>{title}</h2>
        </div>
        <button type="button" onClick={onClose} title="关闭">
          <X size={20} />
        </button>
      </div>

      {panel === "goals" && <GoalPanel selectedGoal={selectedGoal} onSelectGoal={onSelectGoal} />}
      {panel === "notifications" && (
        <NotificationPanel selectedNotification={selectedNotification} onSelectNotification={onSelectNotification} />
      )}
      {panel === "mail" && <MailPanel selectedMail={selectedMail} onSelectMail={onSelectMail} />}
    </aside>
  );
}

function GoalPanel({ selectedGoal, onSelectGoal }: { selectedGoal: GoalCard; onSelectGoal: (goalId: string) => void }) {
  return (
    <div className="drawer-grid">
      <div className="drawer-list">
        {goals.map((goal) => (
          <button
            key={goal.id}
            className={selectedGoal.id === goal.id ? "list-card active" : "list-card"}
            type="button"
            onClick={() => onSelectGoal(goal.id)}
          >
            <span>{goal.status === "locked" ? "未解锁" : goal.status === "completed" ? "完成" : "可追踪"}</span>
            <strong>{goal.title}</strong>
            <progress value={goal.progress} max={100} />
          </button>
        ))}
      </div>
      <div className="drawer-detail">
        <span className="panel-kicker">当前查看</span>
        <h3>{selectedGoal.title}</h3>
        <p>{selectedGoal.description}</p>
        <section>
          <h4>阶段任务</h4>
          <ul>
            {selectedGoal.milestones.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section className="two-column">
          <div>
            <h4>收益</h4>
            {selectedGoal.rewardsPreview.map((item) => (
              <span key={item} className="pill gain">
                {item}
              </span>
            ))}
          </div>
          <div>
            <h4>风险</h4>
            {selectedGoal.risksPreview.map((item) => (
              <span key={item} className="pill risk">
                {item}
              </span>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function NotificationPanel({
  selectedNotification,
  onSelectNotification
}: {
  selectedNotification: NotificationCard;
  onSelectNotification: (notificationId: string) => void;
}) {
  return (
    <div className="drawer-grid">
      <div className="drawer-list">
        {notifications.map((notification) => (
          <button
            key={notification.id}
            className={selectedNotification.id === notification.id ? "list-card active" : "list-card"}
            type="button"
            onClick={() => onSelectNotification(notification.id)}
          >
            <span>{sourceLabel(notification.source)} · {priorityLabel(notification.priority)}</span>
            <strong>{notification.title}</strong>
            <small>{formatTimestamp(notification.createdAt)}</small>
          </button>
        ))}
      </div>
      <div className="drawer-detail">
        <span className={`priority priority-${selectedNotification.priority}`}>{priorityLabel(selectedNotification.priority)}</span>
        <h3>{selectedNotification.title}</h3>
        <p>{selectedNotification.body}</p>
        <section>
          <h4>来源</h4>
          <span className="pill neutral">{sourceLabel(selectedNotification.source)}</span>
          <span className="pill neutral">{formatTimestamp(selectedNotification.createdAt)}</span>
        </section>
      </div>
    </div>
  );
}

function MailPanel({ selectedMail, onSelectMail }: { selectedMail: MailCard; onSelectMail: (mailId: string) => void }) {
  return (
    <div className="drawer-grid">
      <div className="drawer-list">
        {mails.map((mail) => (
          <button
            key={mail.id}
            className={selectedMail.id === mail.id ? "list-card active" : "list-card"}
            type="button"
            onClick={() => onSelectMail(mail.id)}
          >
            <span>{mail.fromName}</span>
            <strong>{mail.subject}</strong>
            <small>{mail.preview}</small>
          </button>
        ))}
      </div>
      <div className="drawer-detail">
        <span className="panel-kicker">来自：{selectedMail.fromName}</span>
        <h3>{selectedMail.subject}</h3>
        <p>{selectedMail.body}</p>
        {selectedMail.relatedEventId && <span className="mail-note">相关行动会通过突发主动事件进入事件栏。</span>}
      </div>
    </div>
  );
}

function PassiveEventModal({ event, onClose }: { event: PassiveEvent; onClose: () => void }) {
  return (
    <div className="modal-screen">
      <article className="event-modal passive-modal">
        <img src={event.imageUrl} alt="" className="event-image" />
        <div className="event-copy">
          <span className="modal-label">被动事件 · {sourceLabel(event.source)}</span>
          <h2>{event.title}</h2>
          <p>{event.description}</p>
          <div className="effect-list">
            {event.effects.map((effect) => (
              <span key={effect}>{effect}</span>
            ))}
          </div>
          <button className="primary-action" type="button" onClick={onClose}>
            结束事件
          </button>
        </div>
      </article>
    </div>
  );
}

function SuddenEventPrompt({
  event,
  onHandleNow,
  onPostpone
}: {
  event: ActiveEvent;
  onHandleNow: () => void;
  onPostpone: () => void;
}) {
  return (
    <div className="modal-screen">
      <article className="event-modal sudden-modal">
        <img src={event.imageUrl} alt="" className="event-image" />
        <div className="event-copy">
          <span className="modal-label">突发主动事件</span>
          <h2>{event.title}</h2>
          <p>{event.description}</p>
          <div className="effect-list">
            <span>可立刻处理</span>
            <span>也可放回事件栏</span>
            {event.expiresAtText && <span>过期：{event.expiresAtText}</span>}
          </div>
          <div className="modal-actions">
            <button className="secondary-action" type="button" onClick={onPostpone}>
              放一放
            </button>
            <button className="primary-action" type="button" onClick={onHandleNow}>
              立刻处理
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

function ActiveEventModal({
  event,
  allocatedEnergy,
  remainingEnergy,
  eventText,
  selectedChoice,
  onEnergyChange,
  onTextChange,
  onChoiceChange,
  onVoiceTranscript,
  onCancel,
  onConfirm
}: {
  event: ActiveEvent;
  allocatedEnergy: number;
  remainingEnergy: number;
  eventText: string;
  selectedChoice: number;
  onEnergyChange: (value: number) => void;
  onTextChange: (value: string) => void;
  onChoiceChange: (value: number) => void;
  onVoiceTranscript: (blob: Blob) => Promise<string | null>;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const maxAllowed = Math.min(event.maxEnergy, remainingEnergy);
  const canConfirm = allocatedEnergy >= event.minEnergy && allocatedEnergy <= maxAllowed;
  const voiceCapture = useVoiceCapture();

  function setEnergy(value: number) {
    onEnergyChange(Math.min(event.maxEnergy, Math.max(event.minEnergy, value)));
  }

  return (
    <div className="modal-screen">
      <article className="event-modal active-modal">
        <img src={event.imageUrl} alt="" className="event-image" />
        <div className="event-copy">
          <span className="modal-label">{event.kind === "sudden_active" ? "突发主动事件" : "主动事件"}</span>
          <h2>{event.title}</h2>
          <p>{event.description}</p>
          <div className="tag-row">
            {event.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
          <section className="energy-box">
            <div>
              <h3>精力分配区</h3>
              <p>
                已分配 {allocatedEnergy} / 当天剩余 {remainingEnergy}
              </p>
            </div>
            <div className="energy-controls">
              <button type="button" onClick={() => setEnergy(allocatedEnergy - 1)}>
                <Minus size={16} />
              </button>
              <input
                type="range"
                min={event.minEnergy}
                max={event.maxEnergy}
                value={allocatedEnergy}
                onChange={(item) => setEnergy(Number(item.target.value))}
              />
              <button type="button" onClick={() => setEnergy(allocatedEnergy + 1)}>
                <Plus size={16} />
              </button>
            </div>
            {!canConfirm && <strong>精力不足，不能确认此行动。</strong>}
          </section>

          <section className="interaction-box">
            <h3>{event.interaction.type === "choice" ? event.interaction.prompt : event.interaction.prompt ?? "行动意图"}</h3>
            {event.interaction.type === "choice" ? (
              <div className="choice-grid">
                {event.interaction.choices.map((choice, index) => (
                  <button
                    key={choice}
                    className={selectedChoice === index ? "active" : ""}
                    type="button"
                    onClick={() => onChoiceChange(index)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            ) : event.interaction.type === "text" ? (
              <>
                <textarea
                  value={eventText}
                  placeholder={event.interaction.placeholder}
                  onChange={(item) => onTextChange(item.target.value)}
                />
                <div className="voice-row">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!voiceCapture.recording) {
                        await voiceCapture.start();
                        return;
                      }
                      const blob = await voiceCapture.stop();
                      if (blob) {
                        await onVoiceTranscript(blob);
                      }
                    }}
                  >
                    {voiceCapture.recording ? "停止录音并转写" : "录音输入"}
                  </button>
                  {voiceCapture.error && <span>{voiceCapture.error}</span>}
                </div>
              </>
            ) : (
              <p>投入越高，推进越快，但压力也会更明显。</p>
            )}
          </section>

          <div className="preview-row">
            {event.expectedEffects.map((effect) => (
              <span key={effect.label} className={`preview ${effect.tone}`}>
                {effect.label}
              </span>
            ))}
          </div>

          <div className="modal-actions">
            <button className="secondary-action" type="button" onClick={onCancel}>
              取消
            </button>
            <button className="primary-action" type="button" disabled={!canConfirm} onClick={onConfirm}>
              确认行动
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

function RestChoiceModal({
  remainingEnergy,
  onRest,
  onLateNight,
  onCancel
}: {
  remainingEnergy: number;
  onRest: () => void;
  onLateNight: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="modal-screen">
      <article className="small-modal">
        <span className="modal-label">晚上结束</span>
        <h2>是否进入凌晨？</h2>
        <p>今天还剩 {remainingEnergy} 点精力。休息会进入次日早上；熬夜会保留剩余精力进入凌晨，但触发次日 debuff。</p>
        <div className="modal-actions">
          <button className="secondary-action" type="button" onClick={onCancel}>
            返回
          </button>
          <button className="secondary-action" type="button" onClick={onLateNight}>
            <Moon size={17} />
            进入凌晨
          </button>
          <button className="primary-action" type="button" onClick={onRest}>
            <SunMedium size={17} />
            休息到明早
          </button>
        </div>
      </article>
    </div>
  );
}

function ResultModal({ result, onClose }: { result: ActionResult; onClose: () => void }) {
  return (
    <div className="modal-screen">
      <article className="small-modal result-modal">
        <span className="modal-label">行动结果</span>
        <h2>{result.title}</h2>
        <p>{result.summary}</p>
        <div className="effect-list">
          {result.effects.map((effect) => (
            <span key={effect}>{effect}</span>
          ))}
        </div>
        <button className="primary-action" type="button" onClick={onClose}>
          <Check size={17} />
          收下结果
        </button>
      </article>
    </div>
  );
}

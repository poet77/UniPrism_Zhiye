---
version: "alpha"
name: UniPrism Career Simulator
description: "A fresh anime-style visual-novel career simulation UI for campus goals, messages, events, and daily choices."
style:
  direction: "anime / 二次元 / 清新简约"
  mood: "bright campus, soft emotional pressure, readable career simulation"
  avoid:
    - "水墨"
    - "黑金厚重"
    - "古风"
    - "策略地图战争感"
    - "后台管理 dashboard"
colors:
  primary: "#26364A"
  on-primary: "#FFFFFF"
  secondary: "#4B8F9F"
  on-secondary: "#FFFFFF"
  accent: "#FFB86B"
  accent-strong: "#FF8A5B"
  calm: "#8CC8B8"
  lavender: "#B8B7E9"
  danger: "#EF6F6C"
  warning: "#F4B84A"
  success: "#70B77E"
  background: "#EEF7FB"
  surface: "#FFFFFF"
  surface-soft: "#F7FBFF"
  surface-tint: "#E9F6F8"
  outline: "#D6E6EE"
  text: "#26364A"
  text-muted: "#6B7C8F"
typography:
  display:
    fontFamily: "Inter, Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    lineHeight: 1.18
    letterSpacing: "0"
  title:
    fontFamily: "Inter, Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 800
    lineHeight: 1.28
    letterSpacing: "0"
  body:
    fontFamily: "Inter, Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.65
    letterSpacing: "0"
  label:
    fontFamily: "Inter, Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0"
rounded:
  xs: "6px"
  sm: "8px"
  md: "10px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  hud-icon:
    width: "56px"
    height: "56px"
    backgroundColor: "transparent"
    activeState: "soft glow, scale 1.04, no card wrapper"
  current-goal:
    backgroundColor: "rgba(255,255,255,0.72)"
    textColor: "{colors.text}"
    height: "64px"
    blur: "16px"
  left-nav-entry:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    activeState: "colored underline / pill label only"
  player-status-card:
    backgroundColor: "rgba(255,255,255,0.84)"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  event-card:
    backgroundColor: "rgba(255,255,255,0.88)"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  event-modal:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "{spacing.lg}"
---

# Design Specification

## Product Intent

UniPrism Career Simulator is a campus visual-novel career simulation. The player is a student navigating GPA, research opportunities, social relationships, and daily energy. The UI should feel like a clean anime game interface, not an enterprise dashboard and not a historical strategy UI.

The screen should communicate:

- **Where am I?** A bright campus / dorm / lab / classroom background.
- **What am I trying to do?** A clear current goal in the top center.
- **What information changed?** Goal, notification, and mail entries on the left.
- **What can I do now?** Active event cards along the bottom.
- **Who am I right now?** Character portrait and status at the lower left.

## Visual Direction

The art direction is:

- Anime / 二次元.
- Fresh, clean, modern campus.
- Soft blue-green daylight palette with warm peach accents.
- Minimal translucent UI surfaces.
- Rounded but restrained cards, 8-10px radius.
- No ink brush textures, no black-gold ornament, no ancient scroll visual language.

The UI should look like a polished story-driven simulation game for students. Use solid anime game panels, crisp outlines, subtle gradients, small icons, and airy spacing. Do not use glassmorphism as the primary panel language.

## Scene Art

Backgrounds are full-screen 16:9 anime scenes. They must not contain UI text.

Preferred backgrounds:

- Morning campus walkway with library and research building.
- Afternoon classroom / study room with laptop and notebooks.
- Evening dorm desk with soft monitor glow.
- Lab corridor / seminar room for research events.

Composition rules:

- Leave safe empty areas for top-left icons, top-center goal, left navigation, bottom-left portrait/status, bottom event row, and bottom-right end turn.
- Avoid dense detail behind text panels.
- Backgrounds should be bright enough to feel fresh, but low-contrast enough for UI overlays.

## HUD

HUD icons follow the original UI logic reference: icon plus short label, directly on the background. Do not wrap them in black cards.

Top-left:

- Settings.
- BGM.

Left rail:

- Goal.
- Notification.
- Mail.

Top-center:

- Current goal. It may sit on a light frosted strip for readability, but it should not become a heavy dashboard card.

Top-right:

- Date and time only.
- Do not show duplicated energy or pressure in this area.

Bottom-right:

- End turn button. It should be an anime-style round action button or soft floating button, not an ornate seal.

## Panels

Panels use translucent white or very light blue surfaces.

Goal, notification, and mail panels:

- Open as a floating panel from the left side.
- Contain a list area and a detail area.
- Use white cards, soft blue outlines, and subtle shadows.
- Important states use peach or coral accents.

Event modals:

- Active event modal: image left, event content right, energy allocation, interaction area, confirm/cancel.
- Passive event modal: image left, text right, only “结束事件”.
- Sudden event prompt: same modal shell, buttons “立刻处理” and “放一放”.

## Cards

Cards should be light, modern, and readable.

- Surface: white with slight blue tint.
- Border: 1px soft blue.
- Shadow: soft, not heavy.
- Radius: 8-10px.
- Event cards should feel tactile and game-like, but not like SaaS dashboard widgets.

## Character

Player portrait:

- Anime half-body portrait.
- Modern university student.
- Clean shape, friendly but slightly pressured mood.
- Used near bottom-left status card.
- Do not use historical clothing or ink painting style.

## Event Images

Each active/passive event can use an anime illustration:

- GPA/study: classroom desk, notes, laptop, daylight.
- Self-study: library table, soft light.
- Lab meeting: seminar room, whiteboard, laptop.
- Recovery: campus path or cafe.
- Teacher assignment: laptop assignment page, notebook, deadline mood.
- Roommate game: dorm room gaming desk, evening, friendly.

Event images should be readable thumbnails and modal illustrations.

## Interaction Requirements

Keep existing UI logic:

- Goal panel can switch tracked goal.
- Notification and mail panels show list and detail.
- Active event cards open active event modal.
- Passive events block the screen and only allow ending.
- Sudden active events first appear as prompts, then can be handled now or deferred into the event bar.
- End turn advances time.

Only visual styling and assets are refined in this pass. Back-end settlement logic is intentionally unchanged.

## Do / Do Not

Do:

- Use anime-style generated assets for background, icons, character, event images, and card texture.
- Keep UI light, clean, and readable.
- Use vision/screenshot review after each major layout pass.
- Preserve the original UI logic reference structure.

Do not:

- Use 水墨, 黑金, 古风, scroll/seal motifs, or ancient strategy UI.
- Place icon entries inside black card wrappers.
- Add top-right energy/pressure duplicates.
- Make the UI feel like a dashboard.

# Implementation Plan: /today Corner-Based Layout Redesign

**Spec:** `docs/superpowers/specs/2026-05-21-today-layout-redesign.md`  
**Date:** 2026-05-21  
**Branch:** main

---

## Pre-flight

Before starting, confirm:
- `pnpm typecheck` passes on current branch
- `/today` page loads in browser with video background visible

---

## Step 1 — UIcons setup

**Goal:** Make `<Icon name="sunrise" />` work anywhere in the app.

### 1a. Copy webfont files

Copy `uicons-regular-rounded/webfonts/` → `public/uicons/webfonts/`  
(copy the full folder: `.woff2`, `.woff`, `.eot` files)

### 1b. Create public CSS

Create `public/uicons/uicons-regular-rounded.css`:
- Copy content from `uicons-regular-rounded/css/uicons-regular-rounded.css`
- Change `url('../webfonts/` → `url('./webfonts/` (path adjustment for public/)

### 1c. Link in app/layout.tsx

In `app/layout.tsx`, add inside `<head>` (or as a `<link>` before `{children}`):
```tsx
<link rel="stylesheet" href="/uicons/uicons-regular-rounded.css" />
```

Note: `app/layout.tsx` currently has no explicit `<head>` tag — add it or place the link tag directly in the `<html>` before `<body>`.

### 1d. Create Icon wrapper

Create `components/ui/icon.tsx`:
```tsx
"use client";

type Props = { name: string; size?: number; className?: string };

export const Icon = ({ name, size = 14, className }: Props) => (
  <i
    className={`fi-rr-${name}${className ? " " + className : ""}`}
    style={{ fontSize: size }}
    aria-hidden
  />
);
```

### Verify step 1

Add `<Icon name="sunrise" size={18} />` temporarily to any client component, confirm it renders the UIcons glyph (not a box/missing char) in browser.

---

## Step 2 — Update Sidebar icons

**File:** `components/layout/sidebar.tsx`  
**Change:** Replace 7 inline SVG components with `<Icon>` calls. No logic changes.

Current inline SVGs to delete:
- `SunIcon` → replace with `<Icon name="sunrise" size={18} />`
- `CalendarIcon` → `<Icon name="calendar" size={18} />`
- `ChartIcon` → `<Icon name="chart-line-up" size={18} />` (verify exact name in CSS; fallback: `fi-rr-stats`)
- `SearchIcon` → `<Icon name="search" size={18} />`
- `SettingsIcon` → `<Icon name="settings" size={18} />`
- `ChevronLeftIcon` → `<Icon name="angle-small-left" size={18} />`
- `ChevronRightIcon` → `<Icon name="angle-small-right" size={18} />`

Import `Icon` from `@/components/ui/icon`.

### Verify step 2

Check sidebar renders correctly expanded (160px) and collapsed (52px). All nav icons visible.

---

## Step 3 — Create CalendarWidget (new version)

**File:** `components/today/calendar-widget.tsx` — **full replacement** of existing file  
**Existing file:** currently a simple clock widget at `fixed top-5 left-[72px]` — will be completely overwritten.

### Props interface
```ts
type Props = { city: string };
```

### State
```ts
const [clock, setClock] = useState(() => formatClock(new Date()));
const [weather, setWeather] = useState<{ temp: number; code: number } | null>(null);
```

### Clock logic

Reuse the `formatClock` function from the existing `datetime-corner.tsx` (copy + adapt):
- Use `Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", ... })`
- Extract: `weekday` (THỨ X), `month`, `year`, `day`, `time` (HH:MM)
- `setInterval(tick, 1000)` in `useEffect`, clean up on unmount

### Weather fetch

```ts
useEffect(() => {
  fetch(
    "https://api.open-meteo.com/v1/forecast?latitude=11.5647&longitude=108.9888&current=temperature_2m,weathercode&timezone=Asia%2FHo_Chi_Minh"
  )
    .then(r => r.json())
    .then(json => {
      const temp = json.current?.temperature_2m;
      const code = json.current?.weathercode;
      if (typeof temp === "number" && typeof code === "number")
        setWeather({ temp: Math.round(temp), code });
    })
    .catch(() => {}); // silently fail — weather is decorative
}, []);
```

**Coords:** Phan Rang-Tháp Chàm `lat=11.5647, lon=108.9888` (NOT the old HCM City `10.8231, 106.6297`)

### WMO → Icon mapping function

```ts
const weatherIcon = (code: number): string => {
  if (code === 0) return "sun";
  if (code <= 2) return "cloud-sun";
  if (code === 3) return "cloud";
  if (code <= 48) return "wind";
  if (code <= 67) return "cloud-showers";
  if (code <= 77) return "cloud-snow";
  if (code <= 82) return "cloud-rain";
  return "thunderstorm";
};
```

### JSX structure

```tsx
"use client";
import { useEffect, useState } from "react";
import { useReducedMotion, motion } from "framer-motion";
import { Icon } from "@/components/ui/icon";
import { duration } from "@/components/motion/tokens";

export const CalendarWidget = ({ city }: Props) => {
  const reduce = useReducedMotion();
  // ... state + effects

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.normal }}
      style={{
        position: "fixed",
        top: 16,
        right: 16,
        width: 130,
        zIndex: 20,
        background: "rgba(255,255,255,0.10)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        border: "0.5px solid rgba(255,255,255,0.15)",
        borderRadius: 14,
        padding: "8px 10px",
        userSelect: "none",
        pointerEvents: "none",
      }}
      aria-hidden="true"
    >
      {/* Row 1: weekday left | temp + weather-icon right */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <span style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "rgba(255,255,255,0.55)", letterSpacing: "0.06em" }}>
          {clock.weekday} · {clock.year}
        </span>
        {weather && (
          <span style={{ fontSize: 9, color: "rgba(255,255,255,0.45)", display: "flex", alignItems: "center", gap: 3 }}>
            {weather.temp}° <Icon name={weatherIcon(weather.code)} size={9} />
          </span>
        )}
      </div>

      {/* City 2-line */}
      {weather && (
        <div style={{ fontSize: 8, color: "rgba(255,255,255,0.35)", marginTop: 1, lineHeight: 1.4 }}>
          {city}
        </div>
      )}

      {/* Month label */}
      <div style={{ fontSize: 8, color: "rgba(255,255,255,0.30)", textAlign: "center", marginTop: 4, letterSpacing: "0.06em" }}>
        THÁNG {clock.month} · {clock.year}
      </div>

      {/* Big day number */}
      <div style={{ fontSize: 48, fontWeight: 300, color: "rgba(255,255,255,0.90)", textAlign: "center", lineHeight: 1 }}>
        {clock.day}
      </div>

      {/* Realtime clock */}
      <div style={{ fontSize: 16, fontWeight: 300, color: "rgba(255,255,255,0.65)", textAlign: "center" }}>
        {clock.time}
      </div>
    </motion.div>
  );
};
```

### Verify step 3

CalendarWidget shows top-right, correct city, time updates every second, weather loads after ~1s.

---

## Step 4 — Create TaskPanel

**File:** `components/today/task-panel.tsx` (new file)

### Props interface
```ts
import type { Task } from "@/lib/db/schema/tasks";
import type { Subtask } from "@/lib/db/schema/subtasks";

type TodayTask = Task & { subtasks: Subtask[] };

type TaskPanelProps = {
  dayId: string;
  todayStr: string;
  currentHour: number;
  todayTasks: TodayTask[];
  backlogTasks: Task[];
};
```

### Collapsed state (localStorage)

```ts
const [collapsed, setCollapsed] = useState(() => {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("while:taskpanel:collapsed") === "true";
});

const toggle = () => {
  const next = !collapsed;
  setCollapsed(next);
  localStorage.setItem("while:taskpanel:collapsed", String(next));
};
```

### Greeting logic (move from today-layout.tsx)

```ts
const getGreeting = (hour: number): string => {
  if (hour >= 5 && hour < 11) return "Chào buổi sáng ✦";
  if (hour >= 11 && hour < 17) return "Buổi chiều nhẹ nhàng ✦";
  if (hour >= 17 && hour < 21) return "Chiều tà bình yên ✦";
  return "Đêm tĩnh lặng ✦";
};
```

### Modal state

```ts
type ModalState = { mode: "create" } | { mode: "edit"; task: Task; subtasks: Subtask[] } | null;
const [modal, setModal] = useState<ModalState>(null);
```

Import `TaskEditModal` from `@/components/task/task-edit-modal` and `AnimatePresence` from `framer-motion`.

### Task toggle

Use `toggleTaskAction` from `@/server/actions/tasks` (verify this action exists — if not, use `updateTaskAction` with `status: "done"/"pending"`).

### JSX: collapsed state

```tsx
<motion.div /* pill */ onClick={toggle} style={{
  position: "fixed", bottom: 16, left: "calc(52px + 12px)",
  zIndex: 20,
  display: "flex", alignItems: "center", gap: 6,
  padding: "6px 10px",
  background: "rgba(18,14,8,0.62)",
  backdropFilter: "blur(14px)",
  border: "0.5px solid rgba(215,170,60,0.20)",
  borderRadius: 9999,
  cursor: "pointer",
}}>
  <Icon name="tasks" size={12} style={{ color: "rgba(215,170,60,0.8)" }} />
  <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "rgba(255,255,255,0.65)" }}>
    {completedCount}/{totalCount}
  </span>
  <Icon name="angle-small-down" size={12} style={{ color: "rgba(255,255,255,0.4)" }} />
</motion.div>
```

### JSX: expanded state

Panel container:
```tsx
<div style={{
  position: "fixed", bottom: 16, left: "calc(52px + 12px)",
  zIndex: 20,
  width: 220,
  background: "rgba(18,14,8,0.62)",
  backdropFilter: "blur(14px)",
  WebkitBackdropFilter: "blur(14px)",
  border: "0.5px solid rgba(215,170,60,0.20)",
  borderRadius: 10,
  padding: "9px 10px",
}}>
```

Header row:
```tsx
<div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
  <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
    <Icon name="tasks" size={12} style={{ color: "rgba(215,170,60,0.7)" }} />
    <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: "0.06em", color: "rgba(255,255,255,0.75)" }}>
      VIỆC HÔM NAY
    </span>
  </div>
  <button onClick={toggle} style={{ /* ghost button */ }}>
    <Icon name="angle-small-up" size={12} />
  </button>
</div>
```

Greeting separator:
```tsx
<div style={{ borderTop: "0.5px solid rgba(255,255,255,0.08)", paddingTop: 5, marginBottom: 6 }}>
  <span style={{ fontSize: 8, fontStyle: "italic", color: "rgba(255,255,255,0.28)" }}>
    {greeting}
  </span>
</div>
```

Priority slots (3 fixed, 01/02/03):

For each slot index 0–2:
```tsx
const task = priorityTasks[i]; // may be undefined = empty slot
<div key={i} style={{ display: "flex", alignItems: "center", gap: 6, height: 32, borderBottom: "0.5px solid rgba(255,255,255,0.06)" }}>
  {/* Checkbox */}
  <button onClick={() => task && handleToggle(task)} style={{
    width: 11, height: 11, borderRadius: 2,
    border: "1.5px solid rgba(215,170,60,0.40)",
    background: task?.status === "done" ? "rgba(215,170,60,0.25)" : "transparent",
    flexShrink: 0, cursor: task ? "pointer" : "default",
  }}>
    {task?.status === "done" && <CheckmarkSVG />}
  </button>
  
  {/* Slot number */}
  <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "rgba(215,170,60,0.5)", flexShrink: 0 }}>
    0{i + 1}
  </span>
  
  {/* Time hint */}
  {task?.timeBlockStart && (
    <span style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "rgba(255,255,255,0.30)", flexShrink: 0 }}>
      {formatTime(task.timeBlockStart)}
    </span>
  )}
  
  {/* Task name or empty placeholder */}
  {task ? (
    <span
      onClick={() => setModal({ mode: "edit", task, subtasks: task.subtasks })}
      style={{ fontSize: 11, color: task.status === "done" ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.80)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: task.status === "done" ? "line-through" : "none", cursor: "pointer" }}
    >
      {task.title}
    </span>
  ) : (
    <button onClick={() => setModal({ mode: "create" })} style={{ fontSize: 11, fontStyle: "italic", color: "rgba(255,255,255,0.20)", flex: 1, textAlign: "left", background: "none", border: "none", cursor: "pointer" }}>
      Chọn việc quan trọng...
    </button>
  )}
  
  {task && (
    <button onClick={() => setModal({ mode: "edit", task, subtasks: task.subtasks })} style={{ /* ghost */ }}>
      <Icon name="angle-small-right" size={10} style={{ color: "rgba(255,255,255,0.30)" }} />
    </button>
  )}
</div>
```

**CheckmarkSVG** inline (7px, pixel-precise):
```tsx
const CheckmarkSVG = () => (
  <svg viewBox="0 0 7 7" width={7} height={7} fill="none">
    <path d="M1 3.5l2 2 3-3" stroke="rgba(215,170,60,0.9)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
```

Backlog count row (below slot 03):
```tsx
{backlogTasks.length > 0 && (
  <button onClick={() => setModal({ mode: "create" })} style={{ fontSize: 10, color: "rgba(255,255,255,0.30)", fontFamily: "var(--font-mono)", fontStyle: "italic", marginTop: 5, background: "none", border: "none", cursor: "pointer", width: "100%", textAlign: "left" }}>
    + {backlogTasks.length} việc khác trong backlog
  </button>
)}
```

**Priority tasks** = `todayTasks` sorted by `slot` (slots 1–3 map to indices 0–2).  
A task with `status === "done"` stays in its slot but renders dimmed + strikethrough.

### Animation

Wrap expanded panel in `<AnimatePresence>` + `<motion.div>` with:
```ts
initial={{ opacity: 0, y: 8 }}
animate={{ opacity: 1, y: 0 }}
exit={{ opacity: 0, y: 8 }}
transition={spring.soft}
```

`useReducedMotion()` — if true, skip scale/translate, use `{ duration: duration.micro }`.

### Verify step 4

- Panel renders bottom-left, collapsed/expanded toggles work
- localStorage key `while:taskpanel:collapsed` persists through refresh
- Priority slots show correct tasks, empty slots show placeholder
- Clicking task name opens TaskEditModal
- Checkbox toggles task done/undone

---

## Step 5 — Rework ReflectionPanel

**File:** `components/today/reflection-panel.tsx` — **full rewrite**

### Props interface

```ts
type ReflectionPanelProps = {
  dayId: string;
  dayReflection: ReflectionContent | null;
  alreadyReflected: boolean;
  unfinishedTasks: { id: string; title: string }[];
  tomorrowTasks: { id: string; title: string }[];
  onEndDay: () => void;
};
```

Note: The current `ReflectionPanel` only receives `{ onOpenDrawer, dayReflection }`. The new version needs `dayId` for auto-save + the additional drawer props. These will be threaded through `today-layout.tsx` in Step 6.

### Collapsed state (localStorage)

Same pattern as TaskPanel, key: `while:reflectionpanel:collapsed`.

### Local draft state

```ts
const [draft, setDraft] = useState<ReflectionContent>(() => ({
  lessons: dayReflection?.lessons ?? [],
  gratitude: dayReflection?.gratitude ?? "",
  tomorrow: dayReflection?.tomorrow ?? "",
  custom: dayReflection?.custom ?? [],
}));
```

Sync with server data on mount (if `dayReflection` changes after `router.refresh()`).

### Auto-save on blur

```ts
const handleBlur = async () => {
  await saveReflectionDraftAction(dayId, draft);
  // no router.refresh() needed — draft state is source of truth
};
```

Use `saveReflectionDraftAction` (NOT `saveReflectionAction` — the latter marks the day as reflected, which should only happen via the drawer flow).

### JSX structure

Accent line (top border decoration):
```tsx
<div style={{
  height: 2,
  background: "linear-gradient(to right, rgba(120,180,255,0.6), rgba(215,170,60,0.5))",
  borderRadius: "10px 10px 0 0",
}} />
```

Panel wrapper:
```tsx
<div style={{
  position: "fixed", bottom: 16, right: 16,
  zIndex: 20,
  width: 205,
  background: "rgba(18,14,8,0.62)",
  backdropFilter: "blur(14px)",
  WebkitBackdropFilter: "blur(14px)",
  border: "0.5px solid rgba(160,200,255,0.12)",
  borderRadius: 10,
  overflow: "hidden",
}}>
```

Header:
```tsx
<div style={{ padding: "9px 10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
  <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
    <Icon name="open-notebook" size={12} style={{ color: "rgba(120,180,255,0.7)" }} />
    <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: "0.06em", color: "rgba(255,255,255,0.75)" }}>
      PHẢN TƯ
    </span>
  </div>
  <button onClick={toggle}><Icon name="angle-small-up" size={12} /></button>
</div>
```

Hero block (Bài học + Biết ơn):
```tsx
<div style={{ margin: "0 10px 8px", background: "rgba(255,255,255,0.04)", border: "0.5px solid rgba(255,255,255,0.08)", borderRadius: 7, padding: "8px 9px" }}>
  <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 5 }}>
    <Icon name="feather" size={9} style={{ color: "rgba(215,170,60,0.6)" }} />
    <span style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "rgba(255,255,255,0.50)", letterSpacing: "0.06em" }}>BÀI HỌC · BIẾT ƠN</span>
  </div>
  
  {/* Lessons textarea */}
  <textarea
    value={Array.isArray(draft.lessons) ? draft.lessons[0] ?? "" : draft.lessons}
    onChange={e => setDraft(d => ({ ...d, lessons: [e.target.value] }))}
    onBlur={handleBlur}
    placeholder="Hôm nay tôi học được..."
    style={{ /* auto-resize, borderless, transparent, font: 11px italic */ }}
    rows={2}
  />
  
  {/* Gratitude 3 inputs */}
  <div style={{ display: "flex", gap: 4, marginTop: 5 }}>
    {["Điều 1", "Điều 2", "Điều 3"].map((ph, i) => (
      <input key={i}
        value={gratitudeItems[i] ?? ""}
        onChange={e => { /* update gratitudeItems[i] → join back to draft.gratitude */ }}
        onBlur={handleBlur}
        placeholder={ph}
        style={{ flex: 1, fontSize: 9, background: "rgba(255,255,255,0.06)", border: "0.5px solid rgba(255,255,255,0.10)", borderRadius: 4, padding: "3px 5px", color: "rgba(255,255,255,0.70)" }}
      />
    ))}
  </div>
</div>
```

Note on gratitude: `ReflectionContent.gratitude` is a single `string`. Store gratitude as a newline-joined string (`"item1\nitem2\nitem3"`), split on render to 3 inputs, rejoin on change.

Ghi chú:
```tsx
<div style={{ padding: "0 10px 8px" }}>
  <span style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "rgba(255,255,255,0.35)", letterSpacing: "0.06em" }}>GHI CHÚ</span>
  <textarea
    value={draft.tomorrow}
    onChange={e => setDraft(d => ({ ...d, tomorrow: e.target.value }))}
    onBlur={handleBlur}
    placeholder="Ghi chú nhanh..."
    rows={1}
    style={{ /* single row, auto-expand */ }}
  />
</div>
```

CTA button:
```tsx
<div style={{ padding: "0 10px 9px", display: "flex", justifyContent: "center" }}>
  <motion.button
    onClick={onEndDay}
    whileHover={reduce ? undefined : { scale: 1.03 }}
    whileTap={reduce ? undefined : { scale: 0.98 }}
    transition={spring.soft}
    style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 14px", borderRadius: 9999, background: "rgba(255,255,255,0.06)", border: "0.5px solid rgba(120,180,255,0.25)", color: "rgba(255,255,255,0.75)", fontSize: 12, fontFamily: "var(--font-heading)", cursor: "pointer" }}
  >
    <Icon name="moon" size={11} />
    Kết thúc ngày
  </motion.button>
</div>
```

**Collapsed pill** (similar to TaskPanel):
```tsx
<>
  <div style={{ height: 2, background: "linear-gradient(...)", borderRadius: "10px 10px 0 0" }} />
  <button onClick={toggle} style={{ display: "flex", gap: 6, padding: "6px 10px", ... }}>
    <Icon name="open-notebook" size={12} />
    <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "rgba(255,255,255,0.55)" }}>Phản tư</span>
    <Icon name="angle-small-down" size={12} />
  </button>
</>
```

### Verify step 5

- Panel renders bottom-right, collapses to pill
- Typing in lesson textarea → blur → check DB (or network tab) for draft save
- Gratitude 3 inputs split/rejoin correctly
- "Kết thúc ngày" button calls `onEndDay` prop → opens ReflectionDrawer

---

## Step 6 — Update today-layout.tsx

**File:** `components/today/today-layout.tsx`

### Remove

- `gridTemplateColumns: "45% 30% 15%"` grid wrapper div and all its children divs
- `import { TaskColumn }` + its render
- `import { DateTimeCorner }` + its render
- `import { CalendarWidget }` (old top-left version) if present
- The `greeting` constant (moved to TaskPanel)
- `hasReflectionContent` computation (no longer needed — moved to panel)

### Keep

- `"use client"` directive
- All `useState` / `useRouter` imports
- `drawerOpen` state + `setDrawerOpen`
- `router.refresh()` on drawer close
- `<ReflectionDrawer>` render (unchanged)
- `<VideoBackground>` if rendered here (check — it may be in parent page.tsx)
- All prop types and prop threading

### Add

```tsx
import { CalendarWidget } from "./calendar-widget";
import { TaskPanel } from "./task-panel";
import { ReflectionPanel } from "./reflection-panel";
```

New render:
```tsx
return (
  <>
    <CalendarWidget city="Phan Rang-Tháp Chàm" />
    
    <TaskPanel
      dayId={dayId}
      todayStr={todayStr}
      currentHour={currentHour}
      todayTasks={todayTasks}
      backlogTasks={backlogTasks}
    />
    
    <ReflectionPanel
      dayId={dayId}
      dayReflection={dayReflection}
      alreadyReflected={alreadyReflected}
      unfinishedTasks={unfinishedTasks}
      tomorrowTasks={tomorrowTasks}
      onEndDay={() => setDrawerOpen(true)}
    />
    
    <ReflectionDrawer
      isOpen={drawerOpen}
      onOpen={() => setDrawerOpen(true)}
      onClose={() => { setDrawerOpen(false); router.refresh(); }}
      dayId={dayId}
      dayReflection={dayReflection}
      alreadyReflected={alreadyReflected}
      unfinishedTasks={unfinishedTasks}
      hasContent={hasReflectionContent}
      tomorrowTasks={tomorrowTasks}
    />
  </>
);
```

Note: `hasReflectionContent` is still needed for ReflectionDrawer — keep that computation.

### Check app/(app)/today/page.tsx

Open page.tsx to confirm it passes all required props to `<TodayLayout>`. If `currentHour` is not currently passed, derive it from `lib/time/` and add it. Do NOT use raw `new Date()` — use the existing timezone helper.

### Verify step 6

Full `/today` page renders with:
- Video background visible in center
- CalendarWidget top-right
- TaskPanel bottom-left  
- ReflectionPanel bottom-right
- Sidebar left edge
- No 3-column grid artifacts

---

## Step 7 — Delete old files

Only delete after Step 6 verifies the page works correctly.

| File | Action |
|---|---|
| `components/today/datetime-corner.tsx` | Delete |
| `components/today/task-column.tsx` | Delete |

Remove any remaining imports of these files in any other component.

Check with grep:
```
grep -r "datetime-corner\|task-column\|DateTimeCorner\|TaskColumn" components/ app/
```

### Verify step 7

`pnpm typecheck` passes with no references to deleted files.

---

## Step 8 — Test

### Automated

```bash
pnpm typecheck
pnpm test
```

Fix any type errors before proceeding.

### Manual — golden path

1. Load `/today` in browser
2. Verify video background is visible in center (not covered by panels)
3. CalendarWidget top-right: correct weekday, day, time updates live, weather loads
4. TaskPanel bottom-left:
   - Shows up to 3 priority slots
   - Collapse → pill shows `X/3 ↓`; refresh → still collapsed (localStorage)
   - Expand → tasks visible
   - Click task name → TaskEditModal opens
   - Click checkbox → task toggles done/undone, strikethrough appears
   - Empty slots show `Chọn việc quan trọng...` placeholder
5. ReflectionPanel bottom-right:
   - Collapse → shows `Phản tư ↓` pill with accent line
   - Expand → hero block, 3 gratitude inputs, notes
   - Type in lesson → blur → network tab shows draft save request
   - Click "Kết thúc ngày" → ReflectionDrawer opens
6. Sidebar: all 5 nav icons render correctly with UIcons glyphs
7. Check OS "Reduce Motion" setting → all animations fall back to opacity-only

### Manual — edge cases

- No tasks today: 3 empty slots visible in TaskPanel
- No reflection yet: all fields empty with placeholder text
- Weather API offline: CalendarWidget shows without weather (graceful fallback)
- Long task title: truncates with ellipsis in panel row

---

## File Change Summary

| File | Action |
|---|---|
| `public/uicons/webfonts/*` | New (copied from `uicons-regular-rounded/webfonts/`) |
| `public/uicons/uicons-regular-rounded.css` | New |
| `app/layout.tsx` | Add `<link>` tag for UIcons CSS |
| `components/ui/icon.tsx` | New |
| `components/layout/sidebar.tsx` | Modify — swap 7 SVG components for `<Icon>` |
| `components/today/calendar-widget.tsx` | Rewrite — new weather widget, fixed top-right |
| `components/today/task-panel.tsx` | New — replaces task-column |
| `components/today/reflection-panel.tsx` | Rewrite — inline editing + drawer CTA |
| `components/today/today-layout.tsx` | Modify — remove grid, wire 4 components |
| `components/today/datetime-corner.tsx` | Delete |
| `components/today/task-column.tsx` | Delete |

---

## Constraints Checklist (verify before commit)

- [ ] No hardcoded hex colors — all `rgba(...)` or `var(--color-*)` 
- [ ] All user-facing strings in Vietnamese
- [ ] `useReducedMotion()` on every animated component
- [ ] `spring.soft` / `spring.snap` / `duration.*` — no raw numbers in Framer Motion
- [ ] `localStorage` keys: `while:taskpanel:collapsed`, `while:reflectionpanel:collapsed`
- [ ] `saveReflectionDraftAction` for auto-save (NOT `saveReflectionAction`)
- [ ] No raw `new Date()` outside `lib/time/` for date arithmetic
- [ ] Every DB query filters by `user_id` (existing actions — verify unchanged)
- [ ] `pnpm typecheck` passes
- [ ] Old files deleted, no dead imports

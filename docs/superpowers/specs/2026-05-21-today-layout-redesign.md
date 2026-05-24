# Spec: /today Page — Corner-Based Layout Redesign

**Date:** 2026-05-21  
**Status:** Approved — ready for implementation  
**Branch target:** main

---

## 1. Problem

The current `/today` page uses a 3-column CSS grid (45% | 30% | 15%) that covers the video background entirely. Three opaque panels occupy the full viewport, leaving no breathing room. The result is visually dense and conflicts with the product's intent of being calm and unhurried.

**Specific issues:**
- Video background is almost completely hidden behind panels
- 3-column grid is rigid — no adaptation to content weight
- `DateTimeCorner` (15% column) is too narrow for useful information
- Greeting `h1` in `TaskColumn` is oversized for a compact ritual UI

---

## 2. Proposed Solution

**Corner-based layout:** all panels use `position: fixed` and anchor to the four corners/edges, leaving the center of the screen entirely open for the video background.

```
┌─────────────────────────────────────────────────────┐
│ Sidebar │                              │ Calendar   │
│  52px   │                              │  top-right │
│  fixed  │   VIDEO BACKGROUND (center)  │            │
│         │                              │            │
│         │  TaskPanel       Reflection  │            │
│         │  bottom-left     bottom-right│            │
└─────────────────────────────────────────────────────┘
```

---

## 3. Components

### 3.1 Sidebar — unchanged logic, CSS verification only

**File:** `components/layout/sidebar.tsx`  
**Change:** Verify (and fix if needed) that `position: fixed; left: 0; top: 0; bottom: 0; width: 52px` is applied.  
No logic changes. No icon changes in this pass (sidebar icons are handled under §6).

---

### 3.2 CalendarWidget — new component

**File:** `components/today/calendar-widget.tsx` (replaces the existing version)  
**Position:** `position: fixed; top: 16px; right: 16px`  
**Width:** 130px

#### Layout (top → bottom)

```
┌─────────────────────────────────────────────┐
│ THỨ TƯ / 2026          28° · [cloud-rain]  │  ← row 1
│                         Phan Rang-Tháp Chàm │
│                         Ninh Thuận          │
│          THÁNG 5 · 2026                     │  ← month label
│               21                            │  ← day number (48px weight-300)
│             08:30                           │  ← realtime clock
└─────────────────────────────────────────────┘
```

#### Styling
```css
background: rgba(255,255,255,0.10);
backdrop-filter: blur(16px);
border: 0.5px solid rgba(255,255,255,0.15);
border-radius: 14px;
padding: 8px 10px;
```

#### Data sources

**Clock:** `setInterval` every 1 second, formatted with `lib/time/` helpers (no raw `new Date()` outside that module).

**Weather:** Open-Meteo API — coordinates for Phan Rang-Tháp Chàm, Ninh Thuận: `lat=11.5647, lon=108.9888`. Fetch on mount, cache result in component state (no re-fetch unless stale). Use `weathercode` from Open-Meteo response to select icon.

WMO weather code → UIcons mapping:
| WMO range | Condition | Icon |
|---|---|---|
| 0 | Nắng | `fi-rr-sun` |
| 1–2 | Mây một phần | `fi-rr-cloud-sun` |
| 3 | U ám | `fi-rr-cloud` |
| 45–48 | Sương mù | `fi-rr-wind` |
| 51–67 | Mưa nhỏ / mưa | `fi-rr-cloud-showers` |
| 71–77 | Tuyết | `fi-rr-cloud-snow` |
| 80–82 | Mưa rào | `fi-rr-cloud-rain` |
| 95–99 | Giông bão | `fi-rr-thunderstorm` |

**Props:** `city: string` — display name only (e.g. `"Phan Rang-Tháp Chàm"`). Coordinates are hardcoded in the component for now; a settings-driven approach is Phase 5+.

#### Typography

| Element | Size | Weight | Color token |
|---|---|---|---|
| Weekday / year | 9px monospace | 400 | `rgba(255,255,255,0.55)` |
| Temperature + city | 8–9px | 400 | `rgba(255,255,255,0.45)` |
| Month label | 8px | 400 | `rgba(255,255,255,0.30)` |
| Day number | 48px | 300 | `rgba(255,255,255,0.90)` |
| Clock | 16px | 300 | `rgba(255,255,255,0.65)` |

**Deleted:** `components/today/datetime-corner.tsx` — its weather fetch (old HCM City coords) and clock are superseded by CalendarWidget.

---

### 3.3 TaskPanel — new component (replaces TaskColumn)

**File:** `components/today/task-panel.tsx` (new file)  
**Position:** `position: fixed; bottom: 16px; left: calc(52px + 12px)`  
**Width:** 220px  
**Collapsible:** yes — state persisted in `localStorage` key `while:taskpanel:collapsed`

#### Expanded state

```
┌─────────────────────────────────────────────┐
│ [tasks icon] VIỆC HÔM NAY    [angle-up]    │  ← header
│ Chào buổi sáng ✦ (italic, muted, 8px)      │  ← greeting separator
├─────────────────────────────────────────────┤
│ [□] 01  09:00  Tên task 1...   [›]         │
│ [□] 02  14:00  Tên task 2...   [›]         │
│ [☑] 03   —    Task đã xong     [›]  (dim)  │
│ ─────────────────────────────────────────── │
│ + 2 việc khác trong backlog                 │
└─────────────────────────────────────────────┘
```

#### Collapsed state

```
[ [tasks icon]  2/3  [angle-down] ]   ← pill only
```

#### Panel styling
```css
background: rgba(18,14,8,0.62);
backdrop-filter: blur(14px);
border: 0.5px solid rgba(215,170,60,0.20);
border-radius: 10px;
padding: 9px 10px;
```

#### Checkbox (Notion-style square)
```css
width: 11px; height: 11px;
border-radius: 2px;
border: 1.5px solid rgba(215,170,60,0.40);
/* Done state: */
background: rgba(215,170,60,0.25);
/* checkmark: fi-rr-check SVG inline, 7px, color rgba(215,170,60,0.9) */
```

No `border-radius: 50%` — strictly square.

#### Priority slots

3 fixed slots: `01`, `02`, `03`. Each shows:
- Checkbox (square, as above)
- Priority number (gold, monospace)
- Time block hint (muted, if set)
- Task name (truncated, `text-overflow: ellipsis`)
- Arrow icon to open `TaskEditModal`

Clicking a row (anywhere) → opens existing `TaskEditModal`.  
**No drag-and-drop** on priority slots — ordering is set in TaskEditModal.

**Backlog count:** tasks beyond slot 3 shown as `+ N việc khác trong backlog` — muted, 10px. Clicking it opens `TaskEditModal` in "view/add" mode. No separate sheet needed.

#### Data

Receives same props currently passed to `TaskColumn`:
- `todayTasks: Task[]` — priority-ordered, slot 1–3
- `backlogTasks: Task[]` — slot > 3 or unscheduled
- `dayId: string`

Uses existing server actions: `createTaskAction`, `toggleTaskAction`, `reorderTasksAction`.

#### Greeting

Small italic text `"Chào buổi sáng ✦"` (or `"Chào buổi chiều ✦"` / `"Chào buổi tối ✦"` based on `currentHour`) rendered between header and first task, separated by a hairline border. Font: 8px italic, `rgba(255,255,255,0.28)`. No standalone component — inline within TaskPanel.

**Deleted:** `components/today/task-column.tsx` — all functionality migrated. The dnd-kit drag-and-drop on priority slots is removed; reordering is now done via modal.

---

### 3.4 ReflectionPanel — reworked

**File:** `components/today/reflection-panel.tsx` (replace current display-only version)  
**Position:** `position: fixed; bottom: 16px; right: 16px`  
**Width:** 205px  
**Collapsible:** yes — state persisted in `localStorage` key `while:reflectionpanel:collapsed`

#### Expanded state

```
── accent line (2px gradient: rgba(120,180,255,0.6) → rgba(215,170,60,0.5)) ──
┌────────────────────────────────────────────────────┐
│ [notebook icon] PHẢN TƯ              [angle-up]   │
│ ┌──────────────────────────────────────────────┐  │
│ │ [feather] BÀI HỌC · BIẾT ƠN                 │  │  ← hero block
│ │  ┤ Hôm nay tôi học được... (textarea)        │  │
│ │  [  Điều 1  ] [  Điều 2  ] [  Điều 3  ]     │  │  ← gratitude inputs
│ └──────────────────────────────────────────────┘  │
│ GHI CHÚ                                            │
│ [______________________________________]           │  ← notes textarea
│          [ [moon] Kết thúc ngày ]                 │  ← pill CTA
└────────────────────────────────────────────────────┘
```

#### Collapsed state

```
── accent line ──
[ [notebook icon]  Phản tư  [angle-down] ]
```

#### Panel styling
```css
background: rgba(18,14,8,0.62);
backdrop-filter: blur(14px);
border: 0.5px solid rgba(160,200,255,0.12);
border-radius: 10px;
overflow: hidden;
```

#### Inline editing

All fields editable inline:
- **Bài học:** `<textarea>` auto-resize, auto-save on `onBlur`
- **Biết ơn 1–3:** three `<input type="text">` fields, auto-save on `onBlur`
- **Ghi chú:** `<textarea>` single line, auto-save on `onBlur`

Auto-save calls existing `updateReflectionAction` Server Action. No manual save button.

Placeholder text (italic, muted) when empty:
- Bài học: `"Hôm nay tôi học được..."`
- Biết ơn: `"Điều 1"`, `"Điều 2"`, `"Điều 3"`
- Ghi chú: `"Ghi chú nhanh..."`

#### "Kết thúc ngày" button

Pill CTA at bottom, centered:
```
[ [moon icon]  Kết thúc ngày ]
```

Clicking → opens existing `ReflectionDrawer` (full ceremony: carry-over modal, tomorrow planner, streak update, confirm). **Drawer is not modified in this spec.**

#### Data

Receives existing props:
- `dayReflection: DayReflection | null`
- `alreadyReflected: boolean`
- `unfinishedTasks: Task[]`
- `tomorrowTasks: Task[]`

Uses existing server actions: `updateReflectionAction`.

---

### 3.5 Today Page Layout — grid removal

**File:** `components/today/today-layout.tsx`

**Remove:**
- `gridTemplateColumns: "45% 30% 15%"` CSS grid
- All column wrapper divs
- `DateTimeCorner` import and render
- Old `CalendarWidget` (top-left version) import and render
- `TaskColumn` import and render
- Greeting `h1` in any column wrapper

**Keep:**
- Video background (`<VideoBackground>` / `<video>` element) at `z-index: 0`
- `ReflectionDrawer` as global overlay (unchanged)
- `drawerOpen` useState + `router.refresh()` on close
- All Server Action prop passing

**Add:**
- `<CalendarWidget city="Phan Rang-Tháp Chàm" />` — fixed top-right
- `<TaskPanel todayTasks={...} backlogTasks={...} dayId={...} />` — fixed bottom-left
- `<ReflectionPanel dayReflection={...} alreadyReflected={...} unfinishedTasks={...} tomorrowTasks={...} onEndDay={() => setDrawerOpen(true)} />` — fixed bottom-right

`z-index` stack:
| Layer | z-index |
|---|---|
| Video background | 0 |
| CalendarWidget | 20 |
| TaskPanel | 20 |
| ReflectionPanel | 20 |
| Sidebar | 30 |
| ReflectionDrawer | 50 |
| Modals (TaskEditModal) | 60 |

---

## 4. Icon System

### 4.1 Library

**UIcons Regular Rounded** — 5,047 filled SVG icons.  
Source: `uicons-regular-rounded/` (local, already downloaded).

### 4.2 Integration

1. Copy `uicons-regular-rounded/webfonts/` → `public/uicons/webfonts/`
2. Create `public/uicons/uicons-regular-rounded.css` (copy CSS file, adjust `../webfonts/` path → `./webfonts/`)
3. Add to `app/layout.tsx`: `<link rel="stylesheet" href="/uicons/uicons-regular-rounded.css" />`
4. Create `components/ui/icon.tsx`:

```tsx
"use client";
type Props = { name: string; size?: number; className?: string };
export const Icon = ({ name, size = 14, className }: Props) => (
  <i className={`fi-rr-${name}${className ? " " + className : ""}`} style={{ fontSize: size }} aria-hidden />
);
```

### 4.3 Icon Mapping

| Location | Old | New (`fi-rr-*`) |
|---|---|---|
| Sidebar — Hôm nay | stroke SVG sun | `sunrise` |
| Sidebar — Lịch sử | stroke SVG calendar | `calendar` |
| Sidebar — Insights | stroke SVG line chart | `insight` |
| Sidebar — Tìm kiếm | stroke SVG magnifier | `search` |
| Sidebar — Cài đặt | stroke SVG gear | `settings` |
| Sidebar — Toggle | stroke chevron L/R | `angle-small-left` / `angle-small-right` |
| TaskPanel header | `✦` unicode | `tasks` |
| TaskPanel collapse | `↑` unicode | `angle-small-up` |
| TaskPanel expand | `↓` unicode | `angle-small-down` |
| TaskPanel row arrow | `▸` unicode | `angle-small-right` |
| ReflectionPanel header | `✦` unicode | `open-notebook` |
| ReflectionPanel collapse | `↑` unicode | `angle-small-up` |
| "Bài học" accent | none | `feather` |
| "Kết thúc ngày" pill | `✦` unicode | `moon` |
| Weather — nắng | emoji `☀` | `sun` |
| Weather — mây 1 phần | emoji `⛅` | `cloud-sun` |
| Weather — u ám | emoji `☁` | `cloud` |
| Weather — mưa nhỏ | emoji `🌦` | `cloud-showers` |
| Weather — mưa rào | emoji `🌧` | `cloud-rain` |
| Weather — giông | emoji `⛈` | `thunderstorm` |

Checkbox checkmark in TaskPanel uses inline SVG (not icon font) for pixel-precise 7px rendering inside an 11px square.

---

## 5. Animation

All animations use tokens from `components/motion/tokens.ts`. No raw spring numbers.

| Element | Animation | Token |
|---|---|---|
| Panel expand/collapse | height + opacity | `spring.soft` |
| Collapsed pill appear | scale + opacity | `spring.snap` |
| Checkbox toggle | scale pulse | `spring.snap`, `duration.micro` |
| CalendarWidget clock | opacity fade on update | `duration.micro` |

`useReducedMotion()` check required on every animated component. Fallback: immediate `opacity` transition only.

---

## 6. Deleted Components

| Component | File | Reason |
|---|---|---|
| DateTimeCorner | `components/today/datetime-corner.tsx` | Superseded by CalendarWidget |
| Old CalendarWidget (top-left) | `components/today/calendar-widget.tsx` | Replaced by new version |
| TaskColumn | `components/today/task-column.tsx` | Replaced by TaskPanel |
| 3-col grid wrapper | inside `today-layout.tsx` | Replaced by corner layout |

---

## 7. What is NOT changing

- All Server Actions (`server/actions/tasks.ts`, `server/actions/reflection.ts`) — untouched
- `ReflectionDrawer` — untouched
- `TaskEditModal` — untouched
- `CarryOverModal` — untouched
- Database schema and queries — untouched
- Auth / session / Zod validation — untouched
- Video background component — untouched
- `app/(app)/today/page.tsx` — only minor prop threading changes if needed

---

## 8. Implementation Order

1. **Set up UIcons** — copy webfonts, create CSS, create `<Icon>` wrapper, update `app/layout.tsx`
2. **Update Sidebar icons** — swap 6 inline SVG components for `<Icon>` calls
3. **Create CalendarWidget** — standalone, no external dependencies
4. **Create TaskPanel** — uses existing Server Actions and `TaskEditModal`
5. **Rework ReflectionPanel** — inline editing + existing `ReflectionDrawer` CTA
6. **Update today-layout.tsx** — remove grid, wire up 4 components
7. **Delete old files** — `datetime-corner.tsx`, old `task-column.tsx`
8. **Test** — verify `pnpm typecheck`, manual test all interactions, check collapsed state persists on refresh

---

## 9. Open Questions (resolved)

| Question | Decision |
|---|---|
| Greeting placement | Option B: small italic (8px) in TaskPanel header below title |
| ReflectionDrawer fate | Option A: keep drawer for full end-of-day ceremony; panel has inline editing only |
| TaskPanel vs TaskColumn | Option A: full replacement (no wrapper approach) |
| Drag-and-drop on priority slots | Removed — reordering via TaskEditModal only |

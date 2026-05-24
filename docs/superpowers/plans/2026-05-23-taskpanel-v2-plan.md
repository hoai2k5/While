# TaskPanel v2 — Implementation Plan

**Spec:** `docs/superpowers/specs/2026-05-23-taskpanel-v2-design.md`  
**Date:** 2026-05-23  
**Estimated scope:** 1 file chính + verify 2 file (không cần thay đổi)

---

## Pre-flight check (đã xác nhận khi đọc code)

| Item | Trạng thái |
|---|---|
| `reorderTasksAction` | ✅ Đã có — nhận `string[]`, update `sortOrder` theo index, đúng chuẩn |
| `getTodayTasks` query | ✅ Trả về **tất cả** task của ngày (không filter priority), order by `sortOrder` → `createdAt` |
| `todayTasks` prop | ✅ Đã được truyền từ `TodayLayout` — bao gồm tất cả task |
| `dnd-kit` | ✅ Đã có trong package.json |
| `sortOrder` field | ✅ Đã có trong schema + được update bởi `reorderTasksAction` |

**Kết luận:** Chỉ cần sửa 1 file — `components/today/task-panel.tsx`.

---

## Step 1 — Cập nhật kích thước panel

**File:** `components/today/task-panel.tsx`

Thay đổi các giá trị hardcoded trong component:

| Thuộc tính | Cũ | Mới |
|---|---|---|
| `width` (panel wrapper) | `240` | `290` |
| `fontSize` (task name) | `12` | `13` |
| `minHeight` (row) | `34` | `40` |
| `width/height` (checkbox) | `11` | `13` |
| `fontSize` (index số) | `9` | `10` |
| `fontSize` (time) | `9` | `10` |
| `width` (time column) | `32` | `34` |
| `padding` (header) | `"8px 10px 6px"` | `"10px 12px 8px"` |
| `padding` (row) | `"5px 8px 5px 10px"` | `"7px 10px 7px 8px"` |
| `padding` (footer) | `"6px 10px 9px"` | `"8px 12px 10px"` |
| `fontSize` (header label) | `10` | `11` |
| `fontSize` (quick-add input) | `12` | `13` |
| `padding` (quick-add input) | `"7px 10px"` | `"8px 10px"` |

**Verify:** Panel rộng hơn, dễ đọc hơn. Không bị cắt ở màn hình nhỏ (panel fixed bottom-left).

---

## Step 2 — Hiển thị tất cả task + ★ inline

**File:** `components/today/task-panel.tsx`

### 2a. Thay đổi logic lọc task

```ts
// XÓA: logic cũ chỉ show highTasks
const highTasks = todayTasks.filter(
  (t) => t.priority === "high" && t.status !== "deferred"
);
const hasExtra = highTasks.length > 3;
const visibleTasks = hasExtra && !expandExtra ? highTasks.slice(0, 3) : highTasks;
const extraCount = highTasks.length - 3;

// THAY BẰNG: show tất cả task, priority riêng để đếm
const activeTasks = todayTasks.filter((t) => t.status !== "deferred");
const priorityTasks = activeTasks.filter((t) => t.priority === "high");
const doneCount = activeTasks.filter((t) => t.status === "done").length;
const canAddPriority = priorityTasks.length < 3;
```

- `activeTasks` — tất cả task không bị deferred → dùng để render
- `priorityTasks` — chỉ dùng để đếm cho pill ★ và checkbox guard
- Xóa `expandExtra` state và `setExpandExtra`
- Xóa "Xem thêm N việc" button

### 2b. Thêm ★ star vào `TaskPanelRow`

Thêm prop `isPriority: boolean` vào `RowProps`:

```tsx
type RowProps = {
  task: TodayTask;
  index: number;
  timezone: string;
  isPriority: boolean;   // thêm mới
  onEdit: (task: TodayTask) => void;
};
```

Trong render của `TaskPanelRow`, thêm star sau checkbox:

```tsx
{/* Star — priority indicator */}
<span
  style={{
    fontSize: 10,
    color: "rgba(215,170,60,0.65)",
    flexShrink: 0,
    width: 12,
    textAlign: "center",
    opacity: isPriority ? 1 : 0,  // giữ layout, ẩn nếu không priority
    pointerEvents: "none",
  }}
  aria-hidden="true"
>
  ★
</span>
```

### 2c. Cập nhật task list render

```tsx
{/* XÓA: visibleTasks.map — THAY BẰNG: */}
{activeTasks.map((task, i) => (
  <TaskPanelRow
    key={task.id}
    task={task}
    index={i}
    timezone={timezone}
    isPriority={task.priority === "high"}
    onEdit={(t) => setModal({ mode: "edit", task: t, subtasks: t.subtasks })}
  />
))}

{/* Empty state — chỉ khi không có task nào */}
{activeTasks.length === 0 && (
  <div style={{ padding: "12px 10px", fontSize: 12, color: "rgba(255,255,255,0.25)", fontStyle: "italic" }}>
    Chưa có việc hôm nay...
  </div>
)}
```

XÓA: "empty slots" loop (3 - highTasks.length).

### 2d. Cập nhật pill collapsed state

```tsx
{/* Cũ: */}
{doneCount}/{highTasks.length} &nbsp;mở ↓

{/* Mới: */}
{doneCount}/{activeTasks.length} &nbsp;★{priorityTasks.length} &nbsp;mở ↓
```

### 2e. Cập nhật max-height — always on

```tsx
{/* XÓA: điều kiện expandExtra */}
{/* Cũ: maxHeight: expandExtra ? "45vh" : "none" */}

{/* Mới: luôn có max-height 55vh */}
<div style={{ maxHeight: "55vh", overflowY: "auto" }}>
```

**Verify:** Tất cả task hiện ra, có ★ vàng cho priority, scroll tự động khi > 55vh.

---

## Step 3 — Drag-and-drop với dnd-kit

**File:** `components/today/task-panel.tsx`

### 3a. Import dnd-kit

```ts
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { reorderTasksAction } from "@/server/actions/tasks";
```

### 3b. Local sort state trong `TaskPanel`

```ts
const [localTasks, setLocalTasks] = useState(activeTasks);

// Sync khi server push task mới (router.refresh)
useEffect(() => {
  setLocalTasks(activeTasks);
}, [todayTasks]); // todayTasks là prop từ server
```

### 3c. Drag end handler

```ts
const handleDragEnd = (event: DragEndEvent) => {
  const { active, over } = event;
  if (!over || active.id === over.id) return;

  setLocalTasks((prev) => {
    const oldIndex = prev.findIndex((t) => t.id === active.id);
    const newIndex = prev.findIndex((t) => t.id === over.id);
    const reordered = arrayMove(prev, oldIndex, newIndex);

    // Persist in background — không await
    reorderTasksAction(reordered.map((t) => t.id)).catch(console.error);

    return reordered;
  });
};
```

### 3d. DndContext wrap + SortableContext

```tsx
<DndContext
  sensors={sensors}
  collisionDetection={closestCenter}
  onDragEnd={handleDragEnd}
>
  <SortableContext items={localTasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
    <div style={{ maxHeight: "55vh", overflowY: "auto" }}>
      {localTasks.map((task, i) => (
        <TaskPanelRow
          key={task.id}
          task={task}
          index={i}
          timezone={timezone}
          isPriority={task.priority === "high"}
          onEdit={(t) => setModal({ mode: "edit", task: t, subtasks: t.subtasks })}
        />
      ))}
    </div>
  </SortableContext>
</DndContext>
```

### 3e. Chuyển `TaskPanelRow` thành SortableItem

Thêm `useSortable` vào `TaskPanelRow`:

```ts
const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
  useSortable({ id: task.id });

const style = {
  transform: CSS.Transform.toString(transform),
  transition,
};
```

Thêm drag handle button vào đầu row:

```tsx
{/* Drag handle */}
<button
  type="button"
  {...listeners}
  {...attributes}
  tabIndex={-1}
  aria-label="Kéo để sắp xếp"
  style={{
    fontSize: 11,
    color: isDragging ? "rgba(215,170,60,0.4)" : "rgba(255,255,255,0.14)",
    cursor: "grab",
    padding: "0 2px",
    background: "none",
    border: "none",
    flexShrink: 0,
    letterSpacing: -1,
    lineHeight: 1,
  }}
>
  ⠿
</button>
```

Apply style + ref vào wrapper của row:

```tsx
<div
  ref={setNodeRef}
  style={{
    ...rowBaseStyle,
    ...style,
    background: isDragging ? "rgba(215,170,60,0.05)" : "transparent",
    border: isDragging
      ? "0.5px dashed rgba(215,170,60,0.25)"
      : "0.5px solid transparent",
    borderBottom: isDragging ? undefined : "0.5px solid rgba(255,255,255,0.04)",
    borderRadius: isDragging ? 6 : 0,
  }}
>
```

**Verify:** Kéo thả hoạt động, thứ tự cập nhật tức thì, `reorderTasksAction` gọi ngầm.

---

## Step 4 — Header count badge

Thêm count badge vào header để user thấy tiến độ:

```tsx
{/* Thêm sau "VIỆC HÔM NAY" text */}
<span
  style={{
    fontSize: 10,
    color: "rgba(255,255,255,0.3)",
    fontFamily: "var(--font-mono)",
    background: "rgba(255,255,255,0.06)",
    borderRadius: 8,
    padding: "1px 6px",
  }}
>
  {doneCount} / {activeTasks.length}
</span>
```

---

## Thứ tự thực hiện

```
Step 1 — Size upgrade      → verify: panel lớn hơn, không bị cắt
Step 2 — All tasks + ★     → verify: tất cả task hiện, star đúng chỗ, pill đúng
Step 3 — Drag-and-drop     → verify: kéo thả hoạt động, order persist sau refresh
Step 4 — Header badge      → verify: badge hiện đúng done/total
```

Mỗi step có thể test độc lập. Chạy `pnpm typecheck` sau mỗi step.

---

## Không cần thay đổi

- `server/actions/tasks.ts` — `reorderTasksAction` đã đúng
- `lib/db/queries/tasks.ts` — đã trả về tất cả task, order đúng
- `components/today/today-layout.tsx` — đã truyền `todayTasks` đúng
- Schema/migrations — `sortOrder` đã có

---

## Tests cần update

- `tests/unit/actions/tasks.test.ts` — kiểm tra `reorderTasksAction` (nếu chưa có test case)
- Không cần test mới cho UI — logic hiển thị là pure transformation từ props

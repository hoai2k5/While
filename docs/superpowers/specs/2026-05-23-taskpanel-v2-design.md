# TaskPanel v2 — Design Spec

**Date:** 2026-05-23  
**Status:** Approved  
**Scope:** Upgrade TaskPanel component — larger size, show all today's tasks, drag-to-reorder

---

## Context

TaskPanel hiện tại có hai vấn đề chính:

1. **Kích thước nhỏ** — panel 240px, font 12px, row 34px — khó đọc trên màn hình lớn.
2. **Chỉ hiện 3 task priority** — người dùng không thấy toàn bộ công việc trong ngày; muốn xem tất cả task hôm nay (có thể có hơn 3) với priority được đánh dấu inline.

---

## Decisions

### 1. Kích thước panel

**Chọn: Medium — 290px**

| Thông số | Giá trị |
|---|---|
| Width | 290px |
| Font size (task name) | 13px |
| Row min-height | 40px |
| Checkbox | 13×13px |
| Header font | 11px monospace |
| Footer padding | 8px 12px 10px |

Lý do: cân bằng giữa dễ đọc và tiết kiệm góc màn hình. 240px (hiện tại) quá chật; 340px chiếm quá nhiều.

### 2. Hiển thị task

**Chọn: Tất cả task trong ngày, priority đánh dấu inline (★)**

- Hiện **toàn bộ** task của ngày hôm nay (không giới hạn 3).
- Priority tasks không tách section riêng — hiện xen kẽ theo thứ tự người dùng.
- Sao vàng ★ là tín hiệu duy nhất để phân biệt priority vs thường.
- Task đã hoàn thành: gạch ngang (`line-through`), opacity giảm.
- Task chưa có time: `tp-time` để trống (không hiện placeholder).

### 3. Sắp xếp & Drag-and-drop

**Chọn: Kéo thả tự do (tất cả task)**

- Thứ tự mặc định: theo `sortOrder` field (đã có trong schema).
- Người dùng có thể kéo thả bất kỳ task nào để thay đổi vị trí.
- Cập nhật optimistic ngay lập tức (UI phản hồi tức thì).
- Sau khi thả: gọi `reorderTasksAction` để persist thứ tự mới.
- Drag handle `⠿` xuất hiện rõ hơn khi hover vào row.
- Row đang kéo: dashed border vàng nhạt, background tối nhẹ.
- Sử dụng `dnd-kit` (đã có trong stack).

### 4. Collapsed state (Pill)

Khi panel thu gọn, hiển thị pill nhỏ thay vì panel đầy đủ:

```
📋  2 / 5   ★ 2   mở ↓
```

- `done / total` — tiến độ tổng quan.
- `★ N` — số priority tasks.
- Click pill → mở panel trở lại.

### 5. Max-height & Scroll

- Body task list: `max-height: 55vh` + `overflow-y: auto`.
- Panel không vượt quá nửa màn hình dù có nhiều task.
- Scroll mượt, không có thanh cuộn xấu (custom scrollbar CSS nếu cần).

---

## Component Structure

```
TaskPanel (client component)
├── Header
│   ├── Label "VIỆC HÔM NAY" + count badge "done/total"
│   └── Collapse button "thu gọn ↑"
├── Body (DndContext + SortableContext)
│   └── TaskPanelRow[] (SortableItem)
│       ├── DragHandle ⠿
│       ├── Checkbox (optimistic toggle)
│       ├── Star ★ (priority indicator, hidden if not priority)
│       ├── Time (HH:mm, monospace)
│       ├── Task name (ellipsis on overflow)
│       └── Edit button (Icon angle-right)
├── Footer
│   ├── Priority checkbox "Thêm vào ưu tiên hôm nay"
│   └── Quick-add input "+ Thêm việc hôm nay..."
└── Pill (collapsed state)
    └── "📋 done/total  ★N  mở ↓"
```

---

## Data Flow

1. **Load**: `TaskPanel` nhận `tasks: Task[]` từ server (prop từ `TodayLayout`).
2. **Local sort state**: `useState<Task[]>` — copy của `tasks`, dùng cho optimistic reorder.
3. **Drag end**: cập nhật local state ngay → gọi `reorderTasksAction(taskIds[])` in background.
4. **Checkbox toggle**: `TaskPanelRow` có `useState<boolean>(done)` → toggle ngay → gọi `completeTaskAction` → `router.refresh()`.
5. **Quick-add**: gọi `createTaskAction` → on success: flash "✓ Đã thêm" 1500ms → reset input → `router.refresh()`.
6. **Server refresh**: `router.refresh()` sync lại data từ server; local optimistic state được `useEffect` cập nhật theo.

---

## Files Changed

| File | Change |
|---|---|
| `components/today/task-panel.tsx` | Rewrite: 290px size, dnd-kit drag-drop, show all tasks, pill state |
| `server/actions/tasks.ts` | Verify `reorderTasksAction` nhận `taskId[]` và cập nhật `sortOrder` |
| `lib/db/queries/tasks.ts` | Verify query trả về tất cả task của ngày (không filter chỉ priority) |

Không cần schema migration — `sortOrder` đã có.

---

## Out of Scope

- Thêm task từ panel → vẫn dùng quick-add input hiện tại (không mở modal).
- Edit task → click `›` mở modal hiện tại (không thay đổi).
- Không thêm filtering/search trong panel.
- Không thay đổi carry-over modal hay ReflectionPanel.

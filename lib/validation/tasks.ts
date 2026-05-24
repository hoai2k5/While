import { z } from "zod";

const slotSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export const taskPrioritySchema = z.enum(["high", "normal"]);

export const taskCreateSchema = z.object({
  title: z
    .string()
    .min(1, "Tên công việc không được để trống")
    .max(500, "Tên công việc quá dài"),
  description: z.string().max(5000, "Mô tả quá dài").optional(),
  dayId: z.string().optional(),
  slot: slotSchema.optional(),
  timeBlockStart: z.string().datetime({ offset: true }).optional(),
  timeBlockEnd: z.string().datetime({ offset: true }).optional(),
  tags: z
    .array(z.string().min(1).max(50))
    .max(10, "Tối đa 10 nhãn")
    .default([]),
  status: z.enum(["todo", "done", "deferred"]).default("todo"),
  priority: taskPrioritySchema.default("normal"),
});

export const taskUpdateSchema = z
  .object({
    title: z
      .string()
      .min(1, "Tên công việc không được để trống")
      .max(500, "Tên công việc quá dài"),
    description: z.string().max(5000, "Mô tả quá dài").nullable(),
    dayId: z.string().nullable(),
    slot: slotSchema.nullable(),
    timeBlockStart: z.string().datetime({ offset: true }).nullable(),
    timeBlockEnd: z.string().datetime({ offset: true }).nullable(),
    tags: z.array(z.string().min(1).max(50)).max(10, "Tối đa 10 nhãn"),
    status: z.enum(["todo", "done", "deferred"]),
    completedAt: z.string().datetime({ offset: true }).nullable(),
    priority: taskPrioritySchema,
  })
  .partial();

export const updatePrioritySchema = z.object({
  priority: taskPrioritySchema,
});

export const assignSlotSchema = z.object({
  taskId: z.string().min(1),
  slot: slotSchema.nullable(),
  dayId: z.string().min(1),
});

export const subtaskCreateSchema = z.object({
  taskId: z.string().min(1),
  title: z
    .string()
    .min(1, "Tên việc nhỏ không được để trống")
    .max(500, "Tên việc nhỏ quá dài"),
  order: z.number().int().min(0).default(0),
});

export const subtaskUpdateSchema = z.object({
  title: z
    .string()
    .min(1, "Tên việc nhỏ không được để trống")
    .max(500, "Tên việc nhỏ quá dài")
    .optional(),
  status: z.enum(["todo", "done"]).optional(),
  order: z.number().int().min(0).optional(),
});

export type TaskCreateInput = z.infer<typeof taskCreateSchema>;
export type TaskUpdateInput = z.infer<typeof taskUpdateSchema>;
export type AssignSlotInput = z.infer<typeof assignSlotSchema>;
export type UpdatePriorityInput = z.infer<typeof updatePrioritySchema>;
export type SubtaskCreateInput = z.infer<typeof subtaskCreateSchema>;
export type SubtaskUpdateInput = z.infer<typeof subtaskUpdateSchema>;

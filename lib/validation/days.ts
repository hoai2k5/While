import { z } from "zod";

const customPromptResponseSchema = z.object({
  label: z.string().min(1).max(200),
  content: z.string().max(2000),
});

export const reflectionSchema = z.object({
  lessons: z.array(z.string().max(500, "Mục quá dài")).default([]),
  gratitude: z.string().max(2000, "Lòng biết ơn quá dài").default(""),
  tomorrow: z.string().max(2000, "Kế hoạch ngày mai quá dài").default(""),
  custom: z.array(customPromptResponseSchema).default([]),
});

export type ReflectionInput = z.infer<typeof reflectionSchema>;
export type CustomPromptResponse = z.infer<typeof customPromptResponseSchema>;

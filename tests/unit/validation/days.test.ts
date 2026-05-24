import { describe, expect, it } from "vitest";
import { reflectionSchema } from "@/lib/validation/days";

describe("reflectionSchema", () => {
  it("accepts empty object (all optional with defaults)", () => {
    const result = reflectionSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.lessons).toBe("");
      expect(result.data.gratitude).toBe("");
      expect(result.data.tomorrow).toBe("");
      expect(result.data.custom).toEqual([]);
    }
  });

  it("accepts a fully filled reflection", () => {
    const result = reflectionSchema.safeParse({
      lessons: "Học được cách viết test tốt hơn",
      gratitude: "Biết ơn vì có đội nhóm hỗ trợ",
      tomorrow: "Hoàn thành module auth",
      custom: [{ label: "Cảm xúc hôm nay", content: "Tích cực và tập trung" }],
    });
    expect(result.success).toBe(true);
  });

  it("accepts partial fill (only lessons)", () => {
    const result = reflectionSchema.safeParse({
      lessons: "Cần dành thời gian nghỉ ngơi",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.gratitude).toBe("");
    }
  });

  it("rejects lessons that exceed 2000 chars", () => {
    const result = reflectionSchema.safeParse({
      lessons: "a".repeat(2001),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Bài học quá dài");
    }
  });

  it("rejects custom prompt with empty label", () => {
    const result = reflectionSchema.safeParse({
      custom: [{ label: "", content: "Nội dung" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects custom prompt with content exceeding 2000 chars", () => {
    const result = reflectionSchema.safeParse({
      custom: [{ label: "Câu hỏi", content: "x".repeat(2001) }],
    });
    expect(result.success).toBe(false);
  });
});

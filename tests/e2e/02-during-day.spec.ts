import { test, expect } from "@playwright/test";

test("during day: tick task → trạng thái done", async ({ page }) => {
  await page.goto("/today");
  await page.waitForLoadState("networkidle");

  // At least one task should exist (created by morning ritual)
  const completeBtn = page.getByRole("button", { name: "Đánh dấu hoàn thành" }).first();
  await expect(completeBtn).toBeVisible({ timeout: 5_000 });

  await completeBtn.click();

  // Button label flips to "Đã hoàn thành" after completion
  await expect(
    page.getByRole("button", { name: "Đã hoàn thành" }).first()
  ).toBeVisible({ timeout: 6_000 });
});

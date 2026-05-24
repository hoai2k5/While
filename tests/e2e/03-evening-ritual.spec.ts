import { test, expect } from "@playwright/test";

test("evening ritual: điền phản tư → submit → ngày khép lại", async ({ page }) => {
  // test_evening=1 forces the reflection panel in non-production
  await page.goto("/today?test_evening=1");
  await page.waitForLoadState("networkidle");

  // Reflection section is visible
  await expect(page.getByText("Phản tư cuối ngày").first()).toBeVisible({ timeout: 5_000 });

  // Fill the 3 guided prompts
  await page.getByLabel("Bạn học được gì hôm nay?").fill(
    "Học được cách quản lý thời gian hiệu quả hơn"
  );
  await page.getByLabel("3 điều bạn biết ơn?").fill(
    "Gia đình, sức khỏe, và những người đồng nghiệp tốt"
  );
  await page.getByLabel("Ngày mai bạn muốn làm gì?").fill(
    "Hoàn thành tính năng carry-over"
  );

  // Submit reflection
  await page.getByRole("button", { name: "Khép lại ngày hôm nay" }).click();

  // Either carry-over modal or closed-day message appears
  const closedMsg = page.getByText("Ngày hôm nay đã khép lại.");
  const carryModal = page.getByText("Một vài việc chưa xong...");

  const reached = await Promise.race([
    closedMsg.waitFor({ timeout: 8_000 }).then(() => "closed"),
    carryModal.waitFor({ timeout: 8_000 }).then(() => "carry"),
  ]);

  if (reached === "carry") {
    // Handle carry-over modal — carry all unfinished tasks
    await page.getByText("Kéo tất cả sang mai").click();
    await page.getByRole("button", { name: "Hoàn tất" }).click();

    // Day closes after carry-over resolved
    await expect(closedMsg).toBeVisible({ timeout: 8_000 });
  }

  await expect(closedMsg).toBeVisible();
});

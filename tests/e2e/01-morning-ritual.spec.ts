import { test, expect } from "@playwright/test";

const TASKS = [
  { slot: "Thêm Việc quan trọng nhất", title: "Viết báo cáo dự án" },
  { slot: "Thêm Việc quan trọng thứ hai", title: "Họp team buổi sáng" },
  { slot: "Thêm Việc quan trọng thứ ba", title: "Review pull request" },
];

test("morning ritual: đăng nhập → /today → tạo 3 task → thấy CTA", async ({ page }) => {
  await page.goto("/today");

  await expect(page).toHaveURL(/today/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Xin chào");

  for (const { slot, title } of TASKS) {
    // Wait for the empty slot button to be visible, then click
    const slotBtn = page.getByRole("button", { name: slot });
    await slotBtn.waitFor({ state: "visible" });
    await slotBtn.click();

    // The task form opens — scope everything inside it
    const form = page.locator('form[aria-label="Thêm công việc mới"]');
    await form.waitFor({ state: "visible" });

    // Fill the title inside this specific form
    await form.getByLabel("Tên công việc").fill(title);

    // Submit (scoped to this form — avoids strict-mode multi-form violations)
    const submitBtn = form.locator('button[type="submit"]');
    await expect(submitBtn).toBeEnabled({ timeout: 5_000 });
    await submitBtn.click();

    // Wait for the task to appear as a card (confirms server round-trip done)
    await expect(page.getByRole("article", { name: `Công việc: ${title}` })).toBeVisible({
      timeout: 10_000,
    });
  }

  // After all 3 slots filled: CTA appears before 19:00, reflection panel after 19:00
  const cta = page.getByText("Ngày của bạn đã sẵn sàng.");
  const reflection = page.getByText("Phản tư cuối ngày").first();
  await expect(cta.or(reflection)).toBeVisible({ timeout: 5_000 });
});

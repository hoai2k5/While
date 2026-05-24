import { chromium } from "@playwright/test";
import postgres from "postgres";
import path from "path";
import fs from "fs";

// Playwright's global-setup runs outside Next.js so .env.local is not auto-loaded.
// Parse it manually before anything that needs DATABASE_URL.
const envFile = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf-8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx < 1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

const E2E_EMAIL = "e2e@while.test";
const E2E_PASSWORD = "e2epassword123";
const E2E_NAME = "E2E Tester";
const AUTH_DIR = path.join(process.cwd(), "tests/e2e/.auth");
const AUTH_FILE = path.join(AUTH_DIR, "user.json");
const BASE_URL = "http://localhost:3000";

async function globalSetup() {
  fs.mkdirSync(AUTH_DIR, { recursive: true });

  // Clean today's test data so each run starts fresh.
  // Use the same timezone the app uses for the test user (default: Asia/Ho_Chi_Minh).
  if (process.env.DATABASE_URL) {
    const sql = postgres(process.env.DATABASE_URL);
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    await sql`
      DELETE FROM days
      WHERE user_id = (SELECT id FROM users WHERE email = ${E2E_EMAIL})
        AND date = ${today}
    `;
    await sql.end();
  }

  const browser = await chromium.launch();
  const page = await browser.newPage();

  // Try register (idempotent — falls through to login if email taken)
  await page.goto(`${BASE_URL}/register`);
  await page.fill("#name", E2E_NAME);
  await page.fill("#email", E2E_EMAIL);
  await page.fill("#password", E2E_PASSWORD);
  await page.click('button[type="submit"]');

  try {
    await page.waitForURL(`${BASE_URL}/today`, { timeout: 8_000 });
  } catch {
    // Email already registered — login instead
    await page.goto(`${BASE_URL}/login`);
    await page.fill("#email", E2E_EMAIL);
    await page.fill("#password", E2E_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${BASE_URL}/today`, { timeout: 8_000 });
  }

  await page.context().storageState({ path: AUTH_FILE });
  await browser.close();
}

export default globalSetup;

# While — Product Specification

> "3 việc quan trọng. 1 chút phản tư. Một ngày có ý nghĩa."

## 1. Triết lý sản phẩm

While không phải là một todo app. Nó là một **ritual app** — giúp người dùng:

1. **Buổi sáng**: Tỉnh táo đánh dấu **tối đa 3 việc quan trọng nhất** trong ngày (priority ★). Vẫn có thể tạo thêm task thoải mái — nhưng 3 việc đó là tâm điểm.
2. **Trong ngày**: Tập trung vào 3 việc đã đánh dấu. Mọi thứ khác là phụ — làm được thì tốt, không làm cũng không sao.
3. **Cuối ngày**: Dừng lại, viết ra **bài học**, **lòng biết ơn**, và **chuẩn bị cho ngày mai**.

Một ngày mà hoàn thành 3 việc **priority** + viết reflection = một ngày trọn vẹn. Số lượng task tổng không quan trọng — chất lượng 3 việc đó mới quan trọng.

**Cảm giác mục tiêu**: như đang ngồi trong một quán cà phê yên tĩnh sáng sớm. Không vội. Không ép. Mọi tương tác đều mượt và nhẹ nhàng.

---

## 2. Đối tượng & Use case

- **Primary**: Người trẻ (20–35), làm việc tri thức, mệt mỏi với todo app phức tạp, muốn một không gian sạch để tập trung và phản tư.
- **Secondary**: Người tập journaling, mindfulness, hoặc theo phương pháp "Big 3" / "Most Important Tasks" của productivity.

**Use case điển hình một ngày**:
- 7:00 sáng: Mở app → review backlog → kéo 3 task vào "Today" → nhận thông báo "Bạn đã sẵn sàng".
- Trong ngày: tick task, gradient nền thay đổi theo giờ thật (sáng → trưa → chiều → tối).
- 21:00 tối: Notification "Phản tư cuối ngày" → trả lời 3 prompt → app gợi ý kéo task chưa xong sang mai → done.

---

## 3. Tech stack

| Layer | Choice | Note |
|---|---|---|
| Framework | Next.js 16 (App Router) | React 19, RSC, Server Actions |
| UI | Tailwind v4 + shadcn/ui | Tailwind v4 dùng CSS-first config |
| Animation | Framer Motion + CSS view transitions | Spring physics, parallax |
| Auth | Auth.js (Next-Auth v5) | Email/password + Google OAuth |
| DB | PostgreSQL | Single schema (không multi-tenant) |
| ORM | Drizzle ORM | Type-safe, migration-first |
| Validation | Zod | Schema cho form + API |
| State | TanStack Query + Zustand (UI state) | Server state vs client state |
| Notification | Web Push API + service worker | Browser push, có thể tắt |
| AI | Anthropic Claude API (Sonnet 4) | Cho Phase 5 |
| Hosting | Vercel | Deploy + cron + edge |
| Email | Resend | Magic link + welcome email |
| Monitoring | Sentry (sau MVP) | Error tracking |

**Lý do PostgreSQL thay vì SQLite**: bạn đã quen Postgres từ Eraweb, cần concurrent users, và Phase 5 cần full-text search cho reflection.

---

## 4. Data model (initial)

```
User
├── id, email, name, image, hashed_password (nullable nếu Google)
├── timezone, locale
├── theme_pack (sunrise_sunset | four_seasons | landscape)
├── theme_variant (forest | sea | mountain | desert ... — tuỳ pack)
├── created_at, updated_at
│
├── Day (1 user — N day, unique trên (user_id, date))
│   ├── id, user_id, date (DATE)
│   ├── reflection (JSONB: { lessons, gratitude, tomorrow, custom: [...] })
│   ├── reflected_at (nullable)
│   ├── ai_summary (nullable, generated cuối tuần/tháng)
│   │
│   └── Task (N task / day; không giới hạn số lượng — tối đa 3 task được đánh priority "high")
│       ├── id, day_id (nullable nếu ở backlog), user_id
│       ├── title, description (markdown)
│       ├── priority ("high" | "normal") — tối đa 3 task "high" / ngày, đây là "3 việc quan trọng"
│       ├── time_block_start, time_block_end (nullable)
│       ├── tags (text[])
│       ├── status (todo | done | deferred)
│       ├── completed_at
│       ├── carried_from_day_id (nullable)
│       │
│       └── Subtask
│           ├── id, task_id, title, status (todo | done), order
│
├── Tag (per user, denormalized cho autocomplete)
│   ├── id, user_id, name, color
│
├── ReflectionPromptCustom (user tự thêm)
│   ├── id, user_id, label, order
│
├── PushSubscription (web push)
│   ├── id, user_id, endpoint, keys (JSONB), user_agent
│
└── Streak (cache, có thể tính từ Day)
    ├── user_id, current, longest, last_completed_date
```

> Quy ước: dùng `cuid2` cho id. Mọi cột timestamp ở UTC. Field `date` của Day là DATE (không TZ), tính theo timezone của user.

---

## 5. Core flows

### 5.1 Morning ritual
1. User vào `/today` lúc đầu ngày.
2. Tạo task thoải mái (không giới hạn). Bấm ★ để đánh dấu tối đa 3 task quan trọng nhất.
3. Có thể drag-drop để sắp xếp thứ tự ưu tiên trong ngày.
4. Khi đã có đủ 3 task priority (★): hiện CTA mềm "Bắt đầu ngày" với hiệu ứng gradient sáng dần.

### 5.2 During the day
- Tick checkbox task → animation "bông hoa nở" + haptic-like spring.
- Subtask list expand inline.
- Time block hiển thị như một "thanh thời gian mềm" bên cạnh task (không phải hard schedule).
- Background gradient drift chậm theo giờ thật.

### 5.3 Evening ritual
1. Sau 19:00 (configurable), hiện CTA "Phản tư cuối ngày".
2. Form 3 phần guided:
   - **Lessons** (Bạn học được gì hôm nay?)
   - **Gratitude** (3 điều bạn biết ơn?)
   - **Tomorrow** (Ngày mai bạn muốn làm gì?)
3. User có thể `+ Add custom prompt` (vd: "Mood hôm nay?", "Năng lượng 1–10?").
4. Khi submit:
   - Task chưa xong → modal hỏi "Kéo sang mai? / Bỏ? / Để lại backlog?".
   - Streak update.
   - Animation "đóng sách" → chuyển sang chế độ ban đêm.

### 5.4 History
- `/calendar`: month view, mỗi ô hiển thị mini indicator (3 chấm = 3 task, màu = % done; có/không reflection).
- Click ô → mở day detail (read-only).
- `/insights`: streak, completion rate, gratitude word cloud, most-used tags.
- `/search`: full-text search qua reflection.

---

## 6. Design system

### 6.1 Theme packs

User chọn 1 pack ở onboarding, có thể đổi sau.

**Pack A — Sunrise→Sunset** (theo giờ thật):
- 5:00–8:00: peach + lavender (bình minh)
- 8:00–12:00: sky blue + warm white (sáng)
- 12:00–16:00: pale gold + sage (trưa)
- 16:00–19:00: coral + apricot (hoàng hôn)
- 19:00–24:00: indigo + deep violet (đêm)
- 0:00–5:00: midnight blue + slate (khuya)

**Pack B — Four seasons** (đổi theo tháng):
- Xuân: pink blossom + spring green
- Hạ: turquoise + sand
- Thu: amber + rust
- Đông: ice blue + pearl

**Pack C — Landscape** (user chọn 1 variant cố định):
- Forest: moss + bark + sun ray
- Sea: turquoise + foam + sand
- Mountain: granite + alpine green + snow
- Desert: terracotta + dune + sage

### 6.2 Animation tokens

```
ease.calm:    cubic-bezier(0.4, 0.0, 0.2, 1)
ease.bloom:   cubic-bezier(0.34, 1.56, 0.64, 1)  // overshoot nhẹ
spring.soft:  { stiffness: 120, damping: 18 }
spring.snap:  { stiffness: 260, damping: 22 }

duration.micro:   150ms
duration.normal:  250ms
duration.gradient: 60s  // background drift
duration.bloom:   600ms // task complete
```

### 6.3 Typography

- Heading: **Fraunces** (serif, warm, hơi cổ điển) hoặc **Instrument Serif**.
- Body: **Inter** hoặc **Geist**.
- Mono (timestamp, tags): **JetBrains Mono**.

### 6.4 Layout principles

- Max width 720px cho content chính. Generous whitespace.
- Không sidebar fixed. Navigation top minimal.
- Mobile-first responsive nhưng tối ưu desktop trước (web app).
- Glassmorphism nhẹ (backdrop-blur 12, opacity 60%) cho card.

---

## 7. Phases (roadmap)

### Phase 0 — Foundation (1 tuần)
Mục tiêu: chạy được "Hello World" với auth.

- [ ] Init Next.js 16 + Tailwind v4 + Drizzle + Postgres (Docker compose local)
- [ ] Auth.js v5: email/password + Google OAuth
- [ ] User onboarding flow (chọn theme pack, timezone)
- [ ] Base layout, design tokens, gradient background system
- [ ] CI/CD: Vercel preview deploy + GitHub Actions (lint, typecheck, test)

**Definition of done**: deploy lên Vercel, đăng ký được, đăng nhập được, thấy được gradient theo giờ.

### Phase 1 — Core daily loop (2 tuần)
Mục tiêu: 1 user có thể hoàn thành 1 ngày trọn vẹn (chọn 3 task → làm → reflect).

- [ ] `/today` page với 3 slot
- [ ] Task CRUD: title, description, tags, time_block, subtasks
- [ ] Mark task done với bloom animation
- [ ] Evening reflection form (Lessons / Gratitude / Tomorrow)
- [ ] Custom prompt add/remove (per user)
- [ ] Carry over modal cuối ngày

**Definition of done**: tự dùng được 7 ngày liên tục, không cần code thêm.

### Phase 2 — Backlog + drag-drop + push (1.5 tuần)

- [ ] Backlog/inbox panel
- [ ] Drag-drop (dnd-kit) từ backlog → slot, slot ↔ slot
- [ ] Web push notification: service worker, subscribe flow, settings page
- [ ] Cron (Vercel) gửi morning + evening push theo timezone user

**Definition of done**: push hoạt động trên Chrome desktop + mobile.

### Phase 3 — History & insights (2 tuần)

- [ ] `/calendar` month view + day detail (read-only)
- [ ] Streak engine (current, longest, freeze rule TBD)
- [ ] `/insights`: completion rate, top tags, gratitude themes
- [ ] `/search` full-text search (Postgres `tsvector`)
- [ ] Weekly review page (manual, AI sẽ thêm ở Phase 5)

**Definition of done**: 30 ngày data → insight có ý nghĩa.

### Phase 4 — Theme polish + animation (1.5 tuần)

- [ ] 3 theme packs hoàn chỉnh
- [ ] Parallax background, gradient drift smooth
- [ ] Micro-interactions: bloom, slide, ripple
- [ ] View transitions giữa các trang
- [ ] Reduced-motion support (a11y)
- [ ] Dark mode awareness (tự đổi theo system + override)

**Definition of done**: 5 người test → đa số nói "cảm giác dễ chịu".

### Phase 5 — AI features (2 tuần)

Tất cả AI features ở settings có toggle on/off + transparent về data gửi đi.

- [ ] **Suggest 3 tasks**: từ backlog + lịch sử → 1 Claude call → propose 3 task có rationale.
- [ ] **Weekly/monthly summary**: cron Sunday/Last-day-of-month → tóm tắt 7/30 ngày reflection.
- [ ] **Reflection prompt suggestion**: dựa trên season + mood gần đây + custom prompt history.
- [ ] **Pattern analysis**: hàng tháng phân tích tag/task pattern → insight card.
- [ ] Caching + rate limiting để giảm chi phí API.

**Definition of done**: AI suggestion có tỉ lệ accept ≥ 30% (self-test).

### Phase 6 — Future (chưa cam kết)

- Theme customization sâu (user tự chỉnh color, font, sound)
- Voice input cho reflection
- Markdown export / data export
- PWA installable
- Mobile native (Expo) — chỉ khi có demand
- Sharing (chia sẻ 1 reflection lên link public)

---

## 8. Non-functional requirements

- **Performance**: LCP < 2s, INP < 200ms. Background animation không drop frame.
- **A11y**: WCAG AA. Keyboard navigation đầy đủ. `prefers-reduced-motion` tôn trọng.
- **Security**: Hash password Argon2id. Rate limit auth. CSRF qua Auth.js. RLS không cần (single-schema, query luôn filter user_id).
- **Privacy**: Reflection là dữ liệu nhạy cảm. AI features off-by-default. Có nút "Export tất cả data" + "Xoá account vĩnh viễn".
- **Cost target**: < $20/tháng cho 100 user active (Vercel hobby + Postgres free tier + Claude API có cache).

---

## 9. Out of scope (cố ý không làm)

- Team / collaboration / sharing real-time
- Project management (Kanban, Gantt, dependency)
- Time tracking (Pomodoro, focus mode) — có thể là Phase 6
- Integration với Google Calendar, Notion, Slack
- Mobile native app (Phase 6, có demand mới làm)
- Gamification cứng (points, badges, levels) — chỉ giữ streak

---

## 10. Open questions (cần quyết trước khi code Phase 1)

1. Streak có "freeze" 1–2 ngày/tháng không? (giảm áp lực, không gãy hoàn toàn khi bận)
2. ~~Có cho phép > 3 important task không?~~ **Đã quyết**: Cho phép tạo không giới hạn task. Giới hạn duy nhất là tối đa 3 task được đánh priority ★ ("việc quan trọng"). Guard này enforce ở cả client lẫn server action.
3. Time block là hard schedule (block calendar) hay soft hint?
4. Reflection bắt buộc trước khi sang ngày mới, hay có thể skip?
5. Free tier giới hạn gì? (vd: AI features chỉ pro, hay tất cả free và có quota)

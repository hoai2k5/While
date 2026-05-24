# Security rules

## Auth

- Hash passwords with **Argon2id**.
- Rate-limit auth endpoints.
- CSRF handled by Auth.js — don't add custom CSRF logic.
- Every Server Action starts by calling `auth()` and checking for a valid session.

## Data access

- Every query filters by `user_id` explicitly. There is **no RLS**. A missing filter = security hole.
- Never log reflection content — it is sensitive user data.
- User-facing errors in Vietnamese. Internal log messages in English.

## Validation

- Every Server Action starts with: Zod parse → auth session → fail fast.
- Schemas live in `lib/validation/`, reused on both client and server.
- Never trust raw input, even from authenticated users.

```ts
// Always in this order:
const session = await auth();
if (!session?.user) return { ok: false, error: "unauthorized" };

const parsed = schema.safeParse(input);
if (!parsed.success) return { ok: false, error: "invalid_input" };
```

## AI features (Phase 5+)

- All Claude API calls go through `lib/ai/client.ts` — no direct SDK calls elsewhere.
- Every AI feature has a per-user `aiEnabled` flag. Off by default.
- Never send a user's full reflection history. Send the minimum window needed + redact PII helpers.
- Cache responses by `(feature, input_hash, user_id)` in Postgres. TTL per feature.
- Log token usage per call for cost monitoring.

## Privacy

- Provide "Export all data" and "Delete account permanently" in settings.
- AI features off-by-default. Be transparent about what data is sent.
- No third-party analytics scripts that capture reflection content.

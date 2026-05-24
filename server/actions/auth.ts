"use server";

import { eq } from "drizzle-orm";
import { AuthError } from "next-auth";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema/users";
import { loginSchema, registerSchema } from "@/lib/validation/auth";
import { signIn } from "@/lib/auth";

export const registerAction = async (input: unknown) => {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "invalid_input", issues: parsed.error.issues };
  }

  const { name, email, password } = parsed.data;

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (existing) {
    return { ok: false as const, error: "email_taken" };
  }

  const { hash } = await import("argon2");
  const hashedPassword = await hash(password);

  await db.insert(users).values({ name, email, hashedPassword });

  await signIn("credentials", { email, password, redirectTo: "/today" });

  return { ok: true as const };
};

export const loginAction = async (
  _prev: { error?: string } | null,
  formData: FormData,
): Promise<{ error?: string } | null> => {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Email hoặc mật khẩu không hợp lệ." };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: "/today",
    });
  } catch (e) {
    // Auth.js throws AuthError when credentials are invalid.
    // On success it throws a NEXT_REDIRECT — re-throw everything else so
    // Next.js can handle the redirect.
    if (e instanceof AuthError) {
      return { error: "Email hoặc mật khẩu không đúng." };
    }
    throw e;
  }

  return null;
};

"use client";

import { useActionState } from "react";
import { registerAction } from "@/server/actions/auth";

type State = { error?: string; field?: string } | null;

const wrappedRegister = async (
  _prev: State,
  formData: FormData,
): Promise<State> => {
  const result = await registerAction({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!result.ok) {
    if (result.error === "email_taken") {
      return { error: "Email này đã được sử dụng.", field: "email" };
    }
    if (result.error === "invalid_input") {
      const first = result.issues?.[0];
      return { error: first?.message ?? "Dữ liệu không hợp lệ.", field: String(first?.path?.[0] ?? "") };
    }
    return { error: "Có lỗi xảy ra, vui lòng thử lại." };
  }

  return null;
};

export const RegisterForm = () => {
  const [state, action, isPending] = useActionState(wrappedRegister, null);

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="name" className="text-sm font-medium text-foreground">
          Tên của bạn
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          autoComplete="name"
          className="w-full rounded-[var(--radius-input)] border border-border bg-surface-2 px-3 py-2 text-sm text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          placeholder="Nguyễn Văn A"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-medium text-foreground">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="w-full rounded-[var(--radius-input)] border border-border bg-surface-2 px-3 py-2 text-sm text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          placeholder="ban@email.com"
          aria-invalid={state?.field === "email"}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-medium text-foreground">
          Mật khẩu
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          minLength={8}
          className="w-full rounded-[var(--radius-input)] border border-border bg-surface-2 px-3 py-2 text-sm text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          placeholder="Ít nhất 8 ký tự"
        />
      </div>

      {state?.error && (
        <p className="text-sm text-red-600" role="alert">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-[var(--radius-input)] bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-50"
      >
        {isPending ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
      </button>
    </form>
  );
};

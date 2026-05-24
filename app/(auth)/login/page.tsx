import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata = { title: "Đăng nhập — While" };

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="glass-card w-full max-w-sm p-8 space-y-6">
        <div className="space-y-1">
          <h1
            className="text-2xl text-foreground"
            style={{ fontFamily: "var(--font-fraunces)" }}
          >
            Chào mừng trở lại
          </h1>
          <p className="text-sm text-muted">Đăng nhập để tiếp tục ngày của bạn.</p>
        </div>

        <LoginForm />

        <p className="text-center text-sm text-muted">
          Chưa có tài khoản?{" "}
          <Link href="/register" className="text-accent underline-offset-4 hover:underline">
            Đăng ký
          </Link>
        </p>
      </div>
    </main>
  );
}

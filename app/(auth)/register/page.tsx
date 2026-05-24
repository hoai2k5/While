import Link from "next/link";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Đăng ký — While" };

export default function RegisterPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="glass-card w-full max-w-sm p-8 space-y-6">
        <div className="space-y-1">
          <h1
            className="text-2xl text-foreground"
            style={{ fontFamily: "var(--font-fraunces)" }}
          >
            Bắt đầu hành trình
          </h1>
          <p className="text-sm text-muted">3 việc quan trọng mỗi ngày. Không hơn.</p>
        </div>

        <RegisterForm />

        <p className="text-center text-sm text-muted">
          Đã có tài khoản?{" "}
          <Link href="/login" className="text-accent underline-offset-4 hover:underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </main>
  );
}

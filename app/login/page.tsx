"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Lock,
  Mail,
  AlertCircle,
  CheckCircle2,
  BookmarkCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useAuth } from "@/lib/auth/auth-context";
import { TECH_INPUT_FOCUS, TECH_LINK } from "@/lib/theme-styles";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, loginDemo, isDemo } = useAuth();

  const rawRedirect = searchParams?.get("redirect") || "/dashboard";
  const redirectUrl =
    rawRedirect.startsWith("/") && !rawRedirect.startsWith("/login")
      ? rawRedirect
      : "/dashboard";
  const isRequired = searchParams?.get("required") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email) {
      setError("Vui lòng nhập địa chỉ email của bạn.");
      return;
    }

    setIsLoading(true);
    const result = await login(email, password);
    setIsLoading(false);

    if (result.success) {
      router.replace(redirectUrl);
    } else {
      setError(
        result.error || "Đăng nhập không thành công. Vui lòng kiểm tra lại email hoặc mật khẩu."
      );
    }
  };

  const handleDemoStudentLogin = () => {
    setError("");
    setIsLoading(true);
    loginDemo();
    router.replace(redirectUrl);
  };

  return (
    <div className="min-h-screen tech-hero-bg bg-[var(--bg)] text-[var(--text-primary)] flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans transition-colors relative">
      <div className="absolute top-6 right-6">
        <ThemeToggle />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center px-4">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-4">
          <div className="p-[2px] rounded-xl bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-400 shadow-md shadow-indigo-500/25">
            <img
              src="/images/logo.jpg"
              alt="IT Master Logo"
              className="w-9 h-9 rounded-[10px] object-cover block"
            />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            IT <span className="tech-gradient-text">MASTER</span>
          </span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
          Đăng nhập vào hệ thống
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[var(--text-secondary)]">
          Chưa có tài khoản?{" "}
          <Link
            href={`/register${redirectUrl !== "/dashboard" ? `?redirect=${encodeURIComponent(redirectUrl)}` : ""}`}
            className={`font-semibold ${TECH_LINK} hover:underline`}
          >
            Đăng ký học sinh mới
          </Link>
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4">
        {isDemo && !isLoading && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 text-xs sm:text-sm flex items-center justify-between gap-3">
            <span className="text-emerald-800 dark:text-emerald-200 font-medium">
              Bạn đang ở chế độ Học thử.
            </span>
            <Link
              href={redirectUrl}
              className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline shrink-0"
            >
              Tiếp tục học thử →
            </Link>
          </div>
        )}

        {isRequired && !isDemo && (
          <div className="mb-4 p-3.5 rounded-xl bg-[var(--accent-subtle)] border border-indigo-200 dark:border-cyan-500/30 text-[var(--text-primary)] text-xs sm:text-sm flex items-start gap-3">
            <div className="p-1.5 rounded-lg bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shrink-0 mt-0.5">
              <BookmarkCheck className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <p className="font-semibold text-xs sm:text-sm">
                Yêu cầu đăng nhập trước khi vào học hoặc làm bài
              </p>
              <p className="text-[var(--text-secondary)] text-xs leading-relaxed">
                Đăng nhập hoặc dùng thử để lưu kết quả bài thi, lịch sử luyện tập và điểm XP của bạn.
              </p>
            </div>
          </div>
        )}

        <div className="hallmark-surface overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-indigo-600 via-blue-500 to-cyan-400" />
          <div className="p-6 sm:p-8">
          <div className="grid grid-cols-2 p-1 mb-6 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-lg text-xs font-semibold">
            <button
              type="button"
              className="py-2 text-center rounded-md bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-sm font-semibold"
            >
              Đăng nhập
            </button>
            <Link
              href={`/register${redirectUrl !== "/dashboard" ? `?redirect=${encodeURIComponent(redirectUrl)}` : ""}`}
              className="py-2 text-center rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              Đăng ký tài khoản
            </Link>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Địa chỉ Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hocsinh@thpt.edu.vn"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg transition-colors ${TECH_INPUT_FOCUS}`}
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Mật khẩu
                </label>
                <Link
                  href="/forgot-password"
                  className={`text-xs ${TECH_LINK} hover:underline`}
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg transition-colors ${TECH_INPUT_FOCUS}`}
                />
              </div>
            </div>

            <Button type="submit" className="w-full py-2.5 text-sm mt-2" isLoading={isLoading}>
              <span>Đăng nhập</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-[var(--border)] space-y-2.5">
            <div className="text-xs text-center text-[var(--text-muted)]">
              Hoặc dùng thử nhanh không cần tạo tài khoản:
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full text-xs font-semibold"
              onClick={handleDemoStudentLogin}
              disabled={isLoading}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Học thử — Tài khoản Mẫu (Mở mẫu Lớp 10 · 11 · 12)</span>
            </Button>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
          <div className="text-sm text-[var(--text-muted)]">Đang tải...</div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

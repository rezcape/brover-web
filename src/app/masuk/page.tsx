"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogoAppIcon } from "@/components/brand/Logo";
import { AuthSplitLayout } from "@/components/layout/OnboardingShell";
import { Button, InputField } from "@/components/ui/primitives";
import { useBroverStore } from "@/lib/store";

export default function MasukPage() {
  const router = useRouter();
  const { login, barns } = useBroverStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loadingMethod, setLoadingMethod] = useState<"google" | "email" | null>(
    null
  );

  const handleGoogleLogin = () => {
    setLoadingMethod("google");
    login({
      name: "Pak Hendra",
      email: "hendra.farm@gmail.com",
      authMethod: "google",
    });
    router.push(barns.length > 0 ? "/" : "/setup/kandang");
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim() || !email.includes("@")) {
      nextErrors.email = "Masukkan alamat email yang valid (contoh: nama@email.com).";
    }
    if (password.length < 8) {
      nextErrors.password = "Kata sandi minimal 8 karakter.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setLoadingMethod("email");
    login({
      name: email.split("@")[0] || "Peternak BROVER",
      email: email.trim(),
      authMethod: "email",
    });
    router.push(barns.length > 0 ? "/" : "/setup/kandang");
  };

  return (
    <AuthSplitLayout>
      <div className="flex flex-col gap-4 pt-6 lg:pt-0">
        {/* Mobile App Icon (A1: 64px rounded-16) */}
        <div className="lg:hidden">
          <LogoAppIcon size="md" />
        </div>

        <h1 className="font-display font-bold text-[32px] leading-[40px] tracking-[-0.32px] text-[var(--text-primary)]">
          Masuk ke BROVER
        </h1>

        {/* 1-Tap Google Sign-In */}
        <Button
          type="button"
          variant="Outline"
          fullWidth
          loading={loadingMethod === "google"}
          loadingLabel="Menghubungkan…"
          onClick={handleGoogleLogin}
          leftIcon={
            <span className="size-5 rounded-full border border-[var(--border-strong)] inline-flex items-center justify-center text-[12px] font-bold text-[var(--text-primary)]">
              G
            </span>
          }
        >
          Masuk dengan Google
        </Button>

        {/* Divider */}
        <div className="flex items-center gap-3 w-full my-0.5">
          <div className="h-px flex-1 bg-[var(--bg-strong)]" />
          <span className="text-[12px] leading-4 font-medium text-[var(--text-secondary)]">
            atau
          </span>
          <div className="h-px flex-1 bg-[var(--bg-strong)]" />
        </div>

        {/* Email + Password Form */}
        <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4" noValidate>
          <InputField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            errorText={errors.email}
          />

          <InputField
            label="Kata sandi"
            type="password"
            autoComplete="current-password"
            placeholder="Minimal 8 karakter"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            errorText={errors.password}
          />

          <div className="flex justify-end">
            <Link
              href="/daftar"
              className="text-[14px] leading-5 font-semibold text-[var(--text-primary)] hover:text-[var(--text-brand)] focus-ring-brand rounded-[var(--radius-sm)]"
            >
              Lupa kata sandi?
            </Link>
          </div>

          <Button
            type="submit"
            variant="Primary"
            fullWidth
            loading={loadingMethod === "email"}
            loadingLabel="Memproses…"
          >
            Masuk
          </Button>
        </form>

        <p className="text-[14px] leading-5 text-center text-[var(--text-secondary)] pt-1">
          Belum punya akun?{" "}
          <Link
            href="/daftar"
            className="font-semibold text-[var(--text-brand)] hover:underline focus-ring-brand rounded-[var(--radius-sm)]"
          >
            Daftar
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}

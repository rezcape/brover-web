"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { AuthSplitLayout } from "@/components/layout/OnboardingShell";
import { Button, InputField } from "@/components/ui/primitives";
import { useBroverStore } from "@/lib/store";

export default function DaftarPage() {
  const router = useRouter();
  const { login } = useBroverStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const [loading, setLoading] = useState(false);

  const handleGoogleSignup = () => {
    setLoading(true);
    login({
      name: "Peternak Baru",
      email: "peternak@gmail.com",
      authMethod: "google",
    });
    router.push("/setup/kandang");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; email?: string; password?: string } = {};
    if (!name.trim()) {
      nextErrors.name = "Nama wajib diisi untuk identitas akun.";
    }
    if (!email.trim() || !email.includes("@")) {
      nextErrors.email = "Masukkan email aktif (contoh: nama@email.com).";
    }
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    if (password.length < 8 || !hasLetter || !hasNumber) {
      nextErrors.password =
        "Kata sandi minimal 8 karakter serta memuat huruf dan angka.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setLoading(true);
    login({
      name: name.trim(),
      email: email.trim(),
      authMethod: "email",
    });
    router.push("/setup/kandang");
  };

  return (
    <AuthSplitLayout>
      <div className="flex flex-col gap-4 pb-24 lg:pb-0">
        {/* Mobile Back Bar (A2) */}
        <div className="flex lg:hidden items-center gap-1 h-12 -ml-2">
          <Link
            href="/masuk"
            aria-label="Kembali ke halaman masuk"
            className="size-11 rounded-[var(--radius-md)] inline-flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] focus-ring-brand"
          >
            <ChevronLeft className="size-[22px]" />
          </Link>
          <h1 className="font-display font-bold text-[20px] leading-7 text-[var(--text-primary)]">
            Daftar akun
          </h1>
        </div>

        {/* Desktop Title (GA2) */}
        <h1 className="hidden lg:block font-display font-bold text-[32px] leading-[40px] tracking-[-0.32px] text-[var(--text-primary)]">
          Daftar akun
        </h1>

        <Button
          type="button"
          variant="Outline"
          fullWidth
          loading={loading}
          onClick={handleGoogleSignup}
          leftIcon={
            <span className="size-5 rounded-full border border-[var(--border-strong)] inline-flex items-center justify-center text-[12px] font-bold text-[var(--text-primary)]">
              G
            </span>
          }
        >
          Daftar dengan Google
        </Button>

        <div className="flex items-center gap-3 w-full my-0.5">
          <div className="h-px flex-1 bg-[var(--bg-strong)]" />
          <span className="text-[12px] leading-4 font-medium text-[var(--text-secondary)]">
            atau
          </span>
          <div className="h-px flex-1 bg-[var(--bg-strong)]" />
        </div>

        <form id="daftar-form" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <InputField
            label="Nama"
            type="text"
            autoComplete="name"
            placeholder="Nama lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            errorText={errors.name}
          />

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
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            helperText="Gunakan huruf dan angka."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            errorText={errors.password}
          />

          <div className="hidden lg:block pt-1">
            <Button type="submit" variant="Primary" fullWidth loading={loading}>
              Daftar
            </Button>
          </div>
        </form>

        <p className="text-[12px] leading-4 text-[var(--text-secondary)]">
          Dengan mendaftar, kamu menyetujui Ketentuan Layanan dan Kebijakan
          Privasi.
        </p>

        <p className="hidden lg:block text-[14px] leading-5 text-center text-[var(--text-secondary)] pt-1">
          Sudah punya akun?{" "}
          <Link
            href="/masuk"
            className="font-semibold text-[var(--text-brand)] hover:underline"
          >
            Masuk
          </Link>
        </p>
      </div>

      {/* Mobile Sticky Bottom Action (A2) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 bg-[var(--bg-page)]/95 backdrop-blur border-t border-[var(--border-default)] px-4 py-4">
        <div className="max-w-[390px] mx-auto">
          <Button
            type="submit"
            form="daftar-form"
            variant="Primary"
            fullWidth
            loading={loading}
          >
            Daftar
          </Button>
        </div>
      </div>
    </AuthSplitLayout>
  );
}

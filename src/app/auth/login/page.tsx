"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  LockKeyhole,
  LogIn,
  Mail,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { type LoginFormValues, loginSchema } from "@/features/auth/schema";
import { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { useLanguage } from "@/providers/language-provider";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();

  const { user, isAuthenticated, isLoading, login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);

  const emailFromUrl = searchParams.get("email") ?? "";

  const nextFromUrl =
    searchParams.get("next") ?? searchParams.get("redirect") ?? "";

  const safeNext = nextFromUrl.startsWith("/dashboard/") ? nextFromUrl : null;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: emailFromUrl,
      password: "",
    },
  });

  /**
   * Redirect already authenticated users.
   */
  useEffect(() => {
    if (isLoading || !isAuthenticated || !user) {
      return;
    }

    if (safeNext) {
      router.replace(safeNext);
      return;
    }

    const rolePath = user.role.toLowerCase().replace("_", "-");

    router.replace(`/dashboard/${rolePath}`);
  }, [isLoading, isAuthenticated, user, safeNext, router]);

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await login(values);

      toast.success(t("সফলভাবে লগইন হয়েছে", "Login successful"), {
        description: t(
          "স্বাগতম। ড্যাশবোর্ডে নেওয়া হচ্ছে...",
          "Welcome back. Redirecting...",
        ),
      });

      /**
       * Auth state will update after login.
       * The useEffect above handles the redirect.
       */
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        t("ভুল ইমেইল/ফোন অথবা পাসওয়ার্ড", "Invalid email/phone or password"),
      );

      toast.error(t("লগইন ব্যর্থ হয়েছে", "Login failed"), {
        description: message,
      });
    }
  };

  if (isLoading || isAuthenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#00a99d]" />
          {t("লগইন যাচাই করা হচ্ছে...", "Checking authentication...")}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="grid min-h-screen lg:grid-cols-2">
        {/* ==================================================
            LEFT SIDE
        ================================================== */}
        <section className="relative hidden overflow-hidden bg-[#061842] text-white lg:flex">
          {/* Decorative backgrounds */}
          <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-[#00d2c4]/10 blur-3xl" />

          <div className="pointer-events-none absolute -right-40 bottom-0 h-[500px] w-[500px] rounded-full bg-blue-500/10 blur-3xl" />

          <div className="pointer-events-none absolute left-[15%] top-[25%] h-3 w-3 rounded-full bg-[#00d2c4]" />

          <div className="pointer-events-none absolute right-[20%] top-[18%] h-4 w-4 rounded-full bg-yellow-300" />

          <div className="relative z-10 flex w-full flex-col justify-between p-10 xl:p-16">
            {/* Brand */}
            <Link
              href="/"
              className="group inline-flex w-fit items-center gap-3"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#00d2c4] text-[#061842] shadow-lg shadow-cyan-500/20 transition-transform group-hover:scale-105">
                <GraduationCap className="h-6 w-6" />
              </div>

              <div>
                <p className="text-lg font-black tracking-tight">
                  School
                  <span className="text-[#00d2c4]">Hub</span>
                </p>

                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/40">
                  Education Platform
                </p>
              </div>
            </Link>

            {/* Main content */}
            <div className="max-w-xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#00d2c4]/30 bg-[#00d2c4]/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#5ff5eb]">
                <LogIn className="h-4 w-4" />
                {t("আবারও স্বাগতম", "Welcome Back")}
              </div>

              <h1 className="text-4xl font-black leading-tight tracking-tight xl:text-5xl">
                {t("আপনার প্রতিষ্ঠান পরিচালনা করুন", "Manage Your School")}
                <span className="block text-[#00d2c4]">
                  {t("এক প্ল্যাটফর্ম থেকেই", "From One Place")}
                </span>
              </h1>

              <p className="mt-6 max-w-lg text-base leading-7 text-white/60">
                {t(
                  "শিক্ষার্থী, ভর্তি, শিক্ষক, হাজিরা, ফি ও হিসাব-নিকাশ পরিচালনা করতে আপনার ড্যাশবোর্ডে লগইন করুন।",
                  "Sign in to access your dashboard and manage students, admissions, teachers, payments, and more.",
                )}
              </p>

              <div className="mt-8 space-y-3">
                {[
                  t(
                    "শিক্ষার্থী ও অনলাইন ভর্তি পরিচালনা",
                    "Manage students and admissions",
                  ),
                  t(
                    "প্রতিষ্ঠানের দৈনন্দিন কার্যক্রম ও হিসাব ট্র্যাকিং",
                    "Track school activities and accounts",
                  ),
                  t(
                    "নিরাপদ রোল-ভিত্তিক ড্যাশবোর্ড অ্যাক্সেস",
                    "Access your dashboard securely",
                  ),
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 text-sm text-white/70"
                  >
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#00d2c4]/10">
                      <span className="h-2 w-2 rounded-full bg-[#00d2c4]" />
                    </div>

                    {item}
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <p className="text-xs text-white/30">
              © {new Date().getFullYear()} MadrasaOS.{" "}
              {t("সর্বস্বত্ব সংরক্ষিত।", "All rights reserved.")}
            </p>
          </div>
        </section>

        {/* ==================================================
            RIGHT SIDE
        ================================================== */}
        <section className="flex items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
          <div className="w-full max-w-md">
            {/* Top Bar: Back + Language Switcher */}
            <div className="mb-7 flex items-center justify-between gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-[#008f87]"
              >
                <ArrowLeft className="h-4 w-4" />
                {t("হোমে ফিরে যান", "Back to home")}
              </Link>
              <LanguageSwitcher compact />
            </div>

            {/* Card */}
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
              {/* Header */}
              <div className="border-b border-slate-200 px-6 py-8 text-center sm:px-8">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#00d2c4]/10 text-[#008f87]">
                  <LogIn className="h-6 w-6" />
                </div>

                <h2 className="mt-5 text-2xl font-black tracking-tight text-[#061842]">
                  {t("স্বাগতম", "Welcome Back")}
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {t(
                    "আপনার অ্যাকাউন্টে প্রবেশ করতে লগইন করুন।",
                    "Sign in to continue to your account.",
                  )}
                </p>
              </div>

              {/* Form */}
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-5 p-6 sm:p-8"
              >
                {/* Phone Number or Email */}
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="flex items-center gap-1.5 text-sm font-semibold text-[#061842]"
                  >
                    <Mail className="h-4 w-4 text-[#008f87]" />
                    {t("মোবাইল নম্বর অথবা ইমেইল", "Phone Number or Email")}
                  </label>

                  <div className="relative">
                    <input
                      id="email"
                      type="text"
                      inputMode="email"
                      autoComplete="username"
                      placeholder={t(
                        "মোবাইল (01XXXXXXXXX) অথবা ইমেইল",
                        "Phone (01XXXXXXXXX) or Email",
                      )}
                      {...register("email")}
                      className={`${inputClass(!!errors.email)} pl-10`}
                    />

                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>

                  <p className="text-[11px] text-slate-500">
                    {t(
                      "অভিভাবকরা নিবন্ধিত মোবাইল নম্বর (যেমন: 017XXXXXXXX) দিয়ে সরাসরি লগইন করতে পারবেন।",
                      "Guardians can sign in directly using their registered mobile number (e.g. 017XXXXXXXX).",
                    )}
                  </p>

                  {errors.email && (
                    <p
                      className="text-xs font-medium text-red-500"
                      role="alert"
                    >
                      {errors.email.message}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="flex items-center gap-1.5 text-sm font-semibold text-[#061842]"
                    >
                      <LockKeyhole className="h-4 w-4 text-[#008f87]" />
                      {t("পাসওয়ার্ড", "Password")}
                    </label>

                    <Link
                      href="/auth/forgot-password"
                      className="text-xs font-semibold text-[#008f87] transition hover:text-[#061842] hover:underline"
                    >
                      {t("পাসওয়ার্ড ভুলে গেছেন?", "Forgot password?")}
                    </Link>
                  </div>

                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder={t("আপনার পাসওয়ার্ড লিখুন", "Enter your password")}
                      {...register("password")}
                      className={`${inputClass(!!errors.password)} pl-10 pr-11`}
                    />

                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-[#061842]"
                      aria-label={
                        showPassword
                          ? t("পাসওয়ার্ড লুকান", "Hide password")
                          : t("পাসওয়ার্ড দেখুন", "Show password")
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {errors.password && (
                    <p
                      className="text-xs font-medium text-red-500"
                      role="alert"
                    >
                      {errors.password.message}
                    </p>
                  )}
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#061842] px-4 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#0b285f] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t("লগইন হচ্ছে...", "Signing in...")}
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />
                      {t("লগইন করুন", "Sign In")}
                    </>
                  )}
                </button>
              </form>

              {/* Register */}
              <div className="border-t border-slate-200 bg-slate-50 px-6 py-6 text-center text-sm text-slate-500">
                {t("প্রতিষ্ঠানের অ্যাকাউন্ট নেই?", "Don't have a school account?")}{" "}
                <Link
                  href="/auth/school-register"
                  className="font-semibold text-[#008f87] transition hover:text-[#061842] hover:underline"
                >
                  {t("প্রতিষ্ঠান নিবন্ধন করুন", "Register your school")}
                </Link>
              </div>
            </div>

            {/* Mobile branding */}
            <div className="mt-8 flex items-center justify-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00d2c4] text-[#061842]">
                <GraduationCap className="h-4 w-4" />
              </div>

              <p className="text-sm font-black text-[#061842]">
                School
                <span className="text-[#00a99d]">Hub</span>
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function inputClass(hasError: boolean) {
  return [
    "h-12 w-full rounded-xl border bg-white px-3 text-sm text-[#061842]",
    "outline-none transition",
    "placeholder:text-slate-400",
    "focus:border-[#00d2c4] focus:ring-4 focus:ring-[#00d2c4]/10",
    hasError
      ? "border-red-400 focus:border-red-400 focus:ring-red-400/10"
      : "border-slate-200",
  ].join(" ");
}

function LoginPageLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-[#00a99d]" />
        Loading...
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageLoading />}>
      <LoginPageContent />
    </Suspense>
  );
}

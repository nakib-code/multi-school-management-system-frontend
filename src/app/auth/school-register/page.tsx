"use client";

import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";
import Link from "next/link";
import { RegistrationForm } from "@/components/home/registration/registration-form";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { useCreateSchool } from "@/features/schools/hooks";
import { useLanguage } from "@/providers/language-provider";

export default function RegisterSchoolPage() {
  const { t } = useLanguage();
  const { mutateAsync: registerSchool } = useCreateSchool();

  return (
    <main className="min-h-screen bg-slate-50">
      {/* ================= HEADER ================= */}
      <section className="relative overflow-hidden bg-[#061842] text-white">
        {/* Decorative backgrounds */}
        <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#00d2c4]/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-40 top-0 h-[500px] w-[500px] rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          {/* Top Bar */}
          <div className="mb-8 flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-white/60 transition hover:text-[#00d2c4]"
            >
              <ArrowLeft className="h-4 w-4" />
              {t("হোমে ফিরে যান", "Back to home")}
            </Link>
            <LanguageSwitcher compact className="border-white/15 bg-white/10" />
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              {/* Badge */}
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#00d2c4]/30 bg-[#00d2c4]/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#5ff5eb]">
                <Building2 className="h-4 w-4" />
                {t("প্রতিষ্ঠানের জন্য", "For Schools & Madrasas")}
              </div>

              <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                {t("আপনার প্রতিষ্ঠানকে", "Bring Your School")}
                <span className="block text-[#00d2c4]">
                  {t("ডিজিটাল প্ল্যাটফর্মে যুক্ত করুন", "Online With Us")}
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-7 text-white/60 sm:text-lg">
                {t(
                  "আপনার প্রতিষ্ঠান নিবন্ধন করুন এবং শিক্ষার্থী, শিক্ষক, ভর্তি, ফি, আয়-খরচ ও দৈনন্দিন কার্যক্রম এক জায়গা থেকেই পরিচালনা করুন।",
                  "Register your school and manage students, teachers, admissions, payments, and daily operations from one simple platform.",
                )}
              </p>

              {/* Benefits */}
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3">
                {[
                  t("সহজ প্রতিষ্ঠান ব্যবস্থাপনা", "Easy School Management"),
                  t("অনলাইন ভর্তি সিস্টেম", "Online Admission"),
                  t("নিরাপদ ক্লাউড প্ল্যাটফর্ম", "Secure Platform"),
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2 text-sm text-white/65"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#00d2c4]" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            {/* Logo Icon */}
            <div className="hidden lg:flex">
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-white/10 bg-white/10 shadow-2xl backdrop-blur-xl">
                <GraduationCap className="h-12 w-12 text-[#00d2c4]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FORM ================= */}
      <section className="px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mx-auto w-full max-w-4xl">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50">
            {/* Form Header */}
            <div className="border-b border-slate-200 px-6 py-7 sm:px-8 lg:px-10">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00d2c4]/10 text-[#008f87]">
                  <Building2 className="h-5 w-5" />
                </div>

                <div>
                  <h2 className="text-xl font-bold tracking-tight text-[#061842] sm:text-2xl">
                    {t("প্রতিষ্ঠান নিবন্ধন করুন", "Register Your School")}
                  </h2>

                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    {t(
                      "অনুমোদনের জন্য নিচের তথ্যগুলো সঠিকভাবে পূরণ করে জমা দিন।",
                      "Fill in the information below to submit your school for approval.",
                    )}
                  </p>
                </div>
              </div>
            </div>

            <RegistrationForm registerSchool={registerSchool} />

            {/* Login */}
            <div className="border-t border-slate-200 bg-slate-50 px-6 py-6 text-center text-sm text-slate-500 sm:px-8">
              {t(
                "ইতিমধ্যে প্রতিষ্ঠানের অ্যাকাউন্ট আছে?",
                "Already have a school account?",
              )}{" "}
              <Link
                href="/auth/login"
                className="font-semibold text-[#008f87] transition hover:text-[#061842] hover:underline"
              >
                {t("লগইন করুন", "Sign in")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

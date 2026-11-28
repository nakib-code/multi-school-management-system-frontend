"use client";

import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, getApiErrorMessage } from "@/lib/api";
import { useLanguage } from "@/providers/language-provider";

export default function ForgotPasswordPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post("/auth/forgot-password", { email: email.trim() });
      setSubmitted(true);
      toast.success(
        t(
          "অ্যাকাউন্ট থাকলে পাসওয়ার্ড রিসেট লিংক ইমেইলে পাঠানো হয়েছে।",
          "Password reset instructions sent if the account exists.",
        ),
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t(
            "পাসওয়ার্ড রিসেট অনুরোধ ব্যর্থ হয়েছে",
            "Failed to request password reset",
          ),
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between gap-2">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("লগইনে ফিরে যান", "Back to Login")}
          </Link>
          <LanguageSwitcher compact />
        </div>

        <div className="rounded-2xl border bg-background p-6 shadow-sm sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {submitted ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              ) : (
                <Mail className="h-6 w-6" />
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              {submitted
                ? t("আপনার ইমেইল চেক করুন", "Check your email")
                : t("পাসওয়ার্ড ভুলে গেছেন?", "Forgot Password")}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {submitted
                ? t(
                    "উক্ত ইমেইলে সক্রিয় অ্যাকাউন্ট থাকলে ৩০ মিনিটের জন্য একটি নিরাপদ রিসেট লিংক পাঠানো হয়েছে।",
                    "If an active account matches that email, we sent a secure reset link valid for 30 minutes.",
                  )
                : t(
                    "আপনার অ্যাকাউন্টের ইমেইল লিখুন, আমরা পাসওয়ার্ড রিসেট লিংক পাঠিয়ে দেব।",
                    "Enter your account email and we will send you a password reset link.",
                  )}
            </p>
          </div>

          {submitted ? (
            <div className="space-y-4">
              <Button asChild className="w-full">
                <Link href="/auth/login">
                  {t("লগইন পেজে ফিরে যান", "Return to Sign In")}
                </Link>
              </Button>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="w-full text-center text-xs font-medium text-primary hover:underline"
              >
                {t("অন্য ইমেইল দিয়ে চেষ্টা করুন", "Try another email address")}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">
                  {t("ইমেইল ঠিকানা", "Email Address")}
                </Label>
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="you@institution.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full gap-2"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSubmitting
                  ? t("লিংক পাঠানো হচ্ছে...", "Sending link...")
                  : t("রিসেট লিংক পাঠান", "Send Reset Link")}
              </Button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

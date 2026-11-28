"use client";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Loader2,
  Search,
  Send,
  Smartphone,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { LanguageSwitcher } from "@/components/shared/language-switcher";
import {
  type InitiateAdmissionPaymentResponse,
  initiateAdmissionPayment,
  submitOnlinePaymentTrx,
} from "@/features/admissions/api";
import { useLanguage } from "@/providers/language-provider";

const ACCOUNT_TYPE_LABELS: Record<string, { bn: string; en: string }> = {
  PERSONAL: { bn: "সেন্ড মানি (পার্সোনাল)", en: "Send Money (Personal)" },
  MERCHANT: { bn: "মেক পেমেন্ট (মার্চেন্ট)", en: "Make Payment (Merchant)" },
  AGENT: { bn: "ক্যাশ আউট (এজেন্ট)", en: "Cash Out (Agent)" },
};

function PaymentContent() {
  const { t, isBn } = useLanguage();
  const searchParams = useSearchParams();

  const schoolIdParam = searchParams.get("schoolId");
  const admissionIdParam = searchParams.get("admissionId");
  const applicationNoParam = searchParams.get("applicationNo") ?? "";
  const guardianPhoneParam = searchParams.get("guardianPhone") ?? "";

  const schoolId = Number(schoolIdParam);
  const admissionId = Number(admissionIdParam);

  const isValid =
    schoolIdParam !== null &&
    admissionIdParam !== null &&
    Number.isInteger(schoolId) &&
    schoolId > 0 &&
    Number.isInteger(admissionId) &&
    admissionId > 0;

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [paymentInfo, setPaymentInfo] =
    useState<InitiateAdmissionPaymentResponse | null>(null);

  const [applicationNo, setApplicationNo] = useState(applicationNoParam);
  const [guardianPhone, setGuardianPhone] = useState(guardianPhoneParam);
  const [selectedMethod, setSelectedMethod] = useState<
    "BKASH" | "NAGAD" | "ROCKET"
  >("BKASH");
  const [transactionId, setTransactionId] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [isSubmittingTrx, setIsSubmittingTrx] = useState(false);
  const [submittedTrxId, setSubmittedTrxId] = useState<string | null>(null);

  const startedRef = useRef(false);

  const loadPaymentDetails = useCallback(
    async (appNoInput?: string, contactInput?: string) => {
      if (!isValid || isLoading) return;

      const resolvedAppNo = (appNoInput ?? applicationNo).trim();
      const resolvedContact = (contactInput ?? guardianPhone).trim();

      if (!resolvedAppNo || !resolvedContact) {
        return;
      }

      const isEmail = resolvedContact.includes("@");

      setIsLoading(true);
      setError("");

      try {
        const data = await initiateAdmissionPayment(schoolId, admissionId, {
          applicationNo: resolvedAppNo,
          ...(isEmail
            ? { studentEmail: resolvedContact }
            : { guardianPhone: resolvedContact }),
        });
        setPaymentInfo(data);
        if (
          data.paymentMethod === "BKASH" ||
          data.paymentMethod === "NAGAD" ||
          data.paymentMethod === "ROCKET"
        ) {
          setSelectedMethod(data.paymentMethod);
        } else {
          const firstConfigured = data.supportedMethods.find((m) =>
            Boolean(data.receiverNumbers[m]),
          );
          if (firstConfigured) {
            setSelectedMethod(firstConfigured);
          }
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load mobile banking payment details.";

        setError(message);
        toast.error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [isValid, isLoading, schoolId, admissionId, applicationNo, guardianPhone],
  );

  useEffect(() => {
    if (
      !isValid ||
      startedRef.current ||
      !applicationNoParam.trim() ||
      !guardianPhoneParam.trim()
    ) {
      return;
    }

    startedRef.current = true;
    void loadPaymentDetails(applicationNoParam, guardianPhoneParam);
  }, [isValid, applicationNoParam, guardianPhoneParam, loadPaymentDetails]);

  const resolvedApplicationNo =
    paymentInfo?.applicationNo || applicationNo.trim();

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t(`${label} কপি হয়েছে`, `${label} copied`));
    } catch {
      toast.error(
        t(`${label} কপি করা যায়নি`, `Unable to copy ${label.toLowerCase()}`),
      );
    }
  };

  const handleSubmitTrx = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!resolvedApplicationNo) {
      toast.error(t("আবেদন নম্বর পাওয়া যায়নি।", "Application number is missing."));
      return;
    }
    const contact = guardianPhone.trim();
    if (!contact) {
      toast.error(
        t(
          "আবেদনে ব্যবহৃত অভিভাবকের ফোন নম্বর অথবা শিক্ষার্থীর ইমেইল লিখুন।",
          "Please enter the guardian phone or student email used in your application.",
        ),
      );
      return;
    }
    if (transactionId.trim().length < 4) {
      toast.error(
        t(
          "সঠিক ট্রানজেকশন আইডি (কমপক্ষে ৪ অক্ষর) লিখুন।",
          "Please enter a valid Transaction ID (at least 4 characters).",
        ),
      );
      return;
    }

    const isEmail = contact.includes("@");
    setIsSubmittingTrx(true);
    try {
      const res = await submitOnlinePaymentTrx({
        applicationNo: resolvedApplicationNo,
        ...(isEmail ? { studentEmail: contact } : { guardianPhone: contact }),
        paymentMethod: selectedMethod,
        transactionId: transactionId.trim().toUpperCase(),
        ...(senderPhone.trim() ? { senderPhone: senderPhone.trim() } : {}),
      });
      setSubmittedTrxId(
        res.transactionId ?? transactionId.trim().toUpperCase(),
      );
      toast.success(
        t(
          "ট্রানজেকশন আইডি যাচাইয়ের জন্য সফলভাবে জমা দেওয়া হয়েছে!",
          "Transaction ID submitted for school verification!",
        ),
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : t(
              "ট্রানজেকশন আইডি জমা দেওয়া যায়নি।",
              "Failed to submit Transaction ID.",
            ),
      );
    } finally {
      setIsSubmittingTrx(false);
    }
  };

  if (!isValid) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl border bg-white p-8 text-center shadow-sm">
          <div className="mb-3 flex justify-end">
            <LanguageSwitcher compact />
          </div>
          <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />

          <h1 className="mt-4 text-2xl font-bold text-[#061842]">
            {t("অবৈধ পেমেন্ট অনুরোধ", "Invalid Payment Request")}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {t(
              "প্রতিষ্ঠান বা ভর্তির তথ্য পাওয়া যায়নি অথবা সঠিক নয়।",
              "The school or admission information is missing or invalid.",
            )}
          </p>

          <Link
            href="/schools"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#008f87] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("প্রতিষ্ঠানসমূহ দেখুন", "Browse Schools")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border bg-white p-8 shadow-sm">
        <div className="mb-3 flex justify-end">
          <LanguageSwitcher compact />
        </div>
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal-50">
            <Smartphone className="h-8 w-8 text-[#008f87]" />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-[#061842]">
            {t(
              "ভর্তি ফি মোবাইল ব্যাংকিং পেমেন্ট",
              "Admission Mobile Banking Payment",
            )}
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {paymentInfo?.message ??
              t(
                "নিচের প্রতিষ্ঠানের অ্যাকাউন্ট নম্বরে বিকাশ, নগদ অথবা রকেটের মাধ্যমে আপনার ভর্তি ফি পাঠান।",
                "Send your admission fee via bKash, Nagad, or Rocket using the school account numbers below.",
              )}
          </p>
        </div>

        {!paymentInfo && !isLoading ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadPaymentDetails();
            }}
            className="mt-6 space-y-4"
          >
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-left text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <p className="text-xs text-slate-600">
              {t(
                "পেমেন্ট নির্দেশনা দেখতে আপনার আবেদন নম্বর ও অভিভাবকের ফোন নম্বর (বা শিক্ষার্থীর ইমেইল) দিন।",
                "Verify your Application Number and Guardian Phone (or Student Email) to view the school's payment instructions.",
              )}
            </p>

            <div>
              <label
                htmlFor="verify-app-no"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                {t("আবেদন নম্বর", "Application Number")}
              </label>
              <input
                id="verify-app-no"
                type="text"
                required
                value={applicationNo}
                onChange={(e) => setApplicationNo(e.target.value)}
                placeholder="ADM-..."
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="verify-contact"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                {t(
                  "অভিভাবকের ফোন নম্বর (বা শিক্ষার্থীর ইমেইল)",
                  "Guardian Phone (or Student Email)",
                )}
              </label>
              <input
                id="verify-contact"
                type="text"
                required
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#008f87] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#00776f] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("পেমেন্ট নির্দেশনা দেখুন", "Load Payment Instructions")}
            </button>
          </form>
        ) : isLoading || !paymentInfo ? (
          <div className="mt-7 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#008f87]" />
            {t("পেমেন্ট নির্দেশনা লোড হচ্ছে...", "Loading payment instructions...")}
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div className="rounded-xl bg-slate-50 p-4 text-center">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {t("ভর্তি ফির পরিমাণ", "Admission Fee Amount")}
              </p>
              <p className="mt-1 text-2xl font-bold text-[#061842]">
                ৳{Number(paymentInfo.amount).toLocaleString("en-BD")}
              </p>
              {resolvedApplicationNo ? (
                <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5">
                  <span className="text-xs font-medium text-teal-800">
                    {t("আবেদন নম্বর:", "Application No:")}
                  </span>
                  <span className="font-mono text-sm font-bold text-[#061842]">
                    {resolvedApplicationNo}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(
                        resolvedApplicationNo,
                        t("আবেদন নম্বর", "Application No"),
                      )
                    }
                    className="rounded p-1 text-teal-700 transition hover:bg-teal-100"
                    title={t("আবেদন নম্বর কপি করুন", "Copy Application Number")}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
              <p className="mt-1.5 text-xs text-slate-500">
                {t(
                  `ভর্তি আইডি: #${paymentInfo.admissionId} — অবস্থা ট্র্যাক করতে আবেদন নম্বরটি সংরক্ষণ করুন।`,
                  `Admission ID: #${paymentInfo.admissionId} — Save your Application Number to track status.`,
                )}
              </p>
            </div>

            {paymentInfo.instruction ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                {paymentInfo.instruction}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-3">
              {paymentInfo.supportedMethods.map((method) => {
                const receiver = paymentInfo.receiverNumbers[method];
                const accountType =
                  paymentInfo.receiverAccountTypes?.[method] ?? "PERSONAL";
                const accountTypeLabel = ACCOUNT_TYPE_LABELS[accountType]
                  ? isBn
                    ? ACCOUNT_TYPE_LABELS[accountType].bn
                    : ACCOUNT_TYPE_LABELS[accountType].en
                  : accountType;
                return (
                  <div
                    key={method}
                    className="rounded-xl border border-slate-200 p-3 text-center"
                  >
                    <p className="text-xs font-bold text-[#061842]">{method}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {accountTypeLabel}
                    </p>
                    <div className="mt-1.5 flex items-center justify-center gap-1">
                      <p className="font-mono text-xs font-medium text-slate-700">
                        {receiver ?? t("সেট করা নেই", "Not configured")}
                      </p>
                      {receiver ? (
                        <button
                          type="button"
                          onClick={() => void handleCopy(receiver, method)}
                          className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                          title={t(
                            `${method} নম্বর কপি করুন`,
                            `Copy ${method} number`,
                          )}
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {submittedTrxId ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
                <p className="mt-2 text-sm font-semibold text-emerald-900">
                  {t("ট্রানজেকশন আইডি জমা হয়েছে!", "Transaction ID Submitted!")}
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  TrxID{" "}
                  <span className="font-mono font-bold">{submittedTrxId}</span>{" "}
                  {t(
                    "এখন অফিসের যাচাইয়ের অপেক্ষায় রয়েছে।",
                    "is now awaiting verification by the school office.",
                  )}
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleSubmitTrx(e)}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <p className="text-sm font-semibold text-[#061842]">
                  {t(
                    "পেমেন্ট ট্রানজেকশন আইডি (TrxID) জমা দিন",
                    "Submit Payment Transaction ID (TrxID)",
                  )}
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="trx-method"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      {t("পেমেন্ট মাধ্যম", "Payment Method")}
                    </label>
                    <select
                      id="trx-method"
                      value={selectedMethod}
                      onChange={(e) =>
                        setSelectedMethod(
                          e.target.value as "BKASH" | "NAGAD" | "ROCKET",
                        )
                      }
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    >
                      <option value="BKASH">
                        {t("বিকাশ (bKash)", "bKash")}
                      </option>
                      <option value="NAGAD">{t("নগদ (Nagad)", "Nagad")}</option>
                      <option value="ROCKET">
                        {t("রকেট (Rocket)", "Rocket")}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="guardian-phone"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      {t(
                        "অভিভাবকের ফোন (আবেদনে ব্যবহৃত)",
                        "Guardian Phone (from application)",
                      )}
                    </label>
                    <input
                      id="guardian-phone"
                      type="text"
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      required
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="trx-id"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      {t("ট্রানজেকশন আইডি (TrxID)", "Transaction ID (TrxID)")}
                    </label>
                    <input
                      id="trx-id"
                      type="text"
                      value={transactionId}
                      onChange={(e) =>
                        setTransactionId(e.target.value.toUpperCase())
                      }
                      placeholder={t("যেমন: 9K2A8X12BC", "e.g. 9K2A8X12BC")}
                      required
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm uppercase"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="sender-phone"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      {t("প্রেরকের নম্বর (ঐচ্ছিক)", "Sender Number (Optional)")}
                    </label>
                    <input
                      id="sender-phone"
                      type="text"
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingTrx}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#061842] px-4 text-sm font-semibold text-white transition hover:bg-[#0d2760] disabled:opacity-60"
                >
                  {isSubmittingTrx ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {isSubmittingTrx
                    ? t("জমা দেওয়া হচ্ছে...", "Submitting...")
                    : t("TrxID জমা দিন", "Submit TrxID")}
                </button>
              </form>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href={
                  resolvedApplicationNo
                    ? `/admissions/track?applicationNo=${encodeURIComponent(resolvedApplicationNo)}`
                    : "/admissions/track"
                }
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#008f87] px-4 text-sm font-semibold text-white transition hover:bg-[#00776f]"
              >
                <Search className="h-4 w-4" />
                {t("আবেদন ট্র্যাক করুন", "Track Application")}
              </Link>

              <Link
                href="/schools"
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                {t("প্রতিষ্ঠান তালিকায় ফিরুন", "Back to Schools")}
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function PaymentLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      <Loader2 className="h-7 w-7 animate-spin text-[#008f87]" />
    </main>
  );
}

export default function AdmissionPaymentPage() {
  return (
    <Suspense fallback={<PaymentLoading />}>
      <PaymentContent />
    </Suspense>
  );
}

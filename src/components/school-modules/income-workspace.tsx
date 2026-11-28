"use client";

import {
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Printer,
  Scale,
  Search,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/modals/modal";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import {
  PrintableReportSheet,
  triggerSheetPdfPrint,
} from "@/components/shared/printable-report-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { StudentPaymentMethod } from "@/features/fees/types";
import {
  useCreateOtherIncome,
  useDeleteOtherIncome,
  useIncomeMonthlyChart,
  useUpdateOtherIncome,
} from "@/features/income/hooks";
import type {
  IncomeCategoryFilter,
  UnifiedIncomeCategory,
  UnifiedIncomeRow,
} from "@/features/income/types";
import { useDebounce } from "@/hooks/use-debounce";
import { getApiErrorMessage } from "@/lib/api";
import {
  formatBDT,
  formatMonthLong,
  getCurrentDhakaMonth,
  getTodayDhakaDate,
  shiftBillingMonth,
} from "@/lib/dhaka-date";
import { useAuth } from "@/providers/auth-provider";
import { useLanguage } from "@/providers/language-provider";

const CATEGORY_TABS: Array<{
  id: IncomeCategoryFilter;
  labelBn: string;
  labelEn: string;
}> = [
  { id: "ALL", labelBn: "সব আয়", labelEn: "All Income" },
  { id: "MONTHLY_FEE", labelBn: "ছাত্রদের মাসিক ফি", labelEn: "Monthly Fees" },
  {
    id: "ADMISSION_FEE",
    labelBn: "ছাত্রদের অ্যাডমিশন ফি",
    labelEn: "Admission Fees",
  },
  {
    id: "OTHER_STUDENT_FEE",
    labelBn: "অন্যান্য ছাত্র ফি",
    labelEn: "Other Student Fees",
  },
  {
    id: "OTHER_INCOME",
    labelBn: "অন্যান্য আয় / অনুদান",
    labelEn: "Other Income / Donations",
  },
];

const SOURCE_LABEL_SUGGESTIONS: Array<[string, string]> = [
  ["দান / অনুদান", "Donation / Grant"],
  ["বই/কাগজ বিক্রি", "Book / Paper Sale"],
  ["ফরম বিক্রি", "Form Sale"],
  ["ভাড়া / হলরুম", "Rent / Hall"],
  ["লিল্লাহ ফান্ড", "Lillah Fund"],
  ["অন্যান্য আয়", "Other Income"],
];

const INCOME_CATEGORY_I18N: Record<UnifiedIncomeCategory, [string, string]> = {
  MONTHLY_FEE: ["ছাত্রদের মাসিক ফি", "Monthly Student Fees"],
  ADMISSION_FEE: ["ছাত্রদের অ্যাডমিশন ফি", "Admission Fees"],
  OTHER_STUDENT_FEE: ["অন্যান্য ছাত্র ফি", "Other Student Fees"],
  OTHER_INCOME: ["অন্যান্য আয় / অনুদান", "Other Income / Donations"],
};

const CATEGORY_BADGE_CLASS: Record<UnifiedIncomeCategory, string> = {
  MONTHLY_FEE: "border-emerald-200 bg-emerald-50 text-emerald-700",
  ADMISSION_FEE: "border-blue-200 bg-blue-50 text-blue-700",
  OTHER_STUDENT_FEE: "border-violet-200 bg-violet-50 text-violet-700",
  OTHER_INCOME: "border-amber-200 bg-amber-50 text-amber-800",
};

const CATEGORY_BAR_CLASS: Record<UnifiedIncomeCategory, string> = {
  MONTHLY_FEE: "bg-emerald-500",
  ADMISSION_FEE: "bg-blue-500",
  OTHER_STUDENT_FEE: "bg-violet-500",
  OTHER_INCOME: "bg-amber-500",
};

const PAYMENT_METHODS: StudentPaymentMethod[] = [
  "CASH",
  "BKASH",
  "NAGAD",
  "ROCKET",
  "BANK_TRANSFER",
  "CHEQUE",
];

const PAYMENT_METHOD_LABELS: Record<string, [string, string]> = {
  CASH: ["নগদ (Cash)", "Cash"],
  BKASH: ["বিকাশ (bKash)", "bKash"],
  NAGAD: ["নগদ (Nagad)", "Nagad"],
  ROCKET: ["রকেট (Rocket)", "Rocket"],
  BANK_TRANSFER: ["ব্যাংক ট্রান্সফার", "Bank Transfer"],
  CHEQUE: ["চেক (Cheque)", "Cheque"],
};

export function IncomeWorkspace() {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const schoolId = user?.schoolId ?? 0;
  const isAdmin = user?.role === "ADMIN";

  const [billingMonth, setBillingMonth] =
    useState<string>(getCurrentDhakaMonth);
  const [category, setCategory] = useState<IncomeCategoryFilter>("ALL");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [searchInput, setSearchInput] = useState<string>("");
  const debouncedSearch = useDebounce(searchInput.trim(), 300);

  // Add / Edit Out-Income Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<UnifiedIncomeRow | null>(null);
  const [sourceLabel, setSourceLabel] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [incomeDate, setIncomeDate] = useState<string>(getTodayDhakaDate);
  const [paymentMethod, setPaymentMethod] =
    useState<StudentPaymentMethod>("CASH");
  const [referenceNo, setReferenceNo] = useState("");
  const [notes, setNotes] = useState("");

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<UnifiedIncomeRow | null>(
    null,
  );

  // Printable Money / Donation Receipt Modal state
  const [receiptRow, setReceiptRow] = useState<UnifiedIncomeRow | null>(null);

  const hasSubFilters = Boolean(startDate || endDate || debouncedSearch);

  const chartQuery = useIncomeMonthlyChart(schoolId, billingMonth, category, {
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const createMut = useCreateOtherIncome(schoolId);
  const updateMut = useUpdateOtherIncome(schoolId);
  const deleteMut = useDeleteOtherIncome(schoolId);

  const chart = chartQuery.data;
  const rows = useMemo(() => chart?.rows ?? [], [chart]);
  const displayedTotal = chart?.displayedTotal ?? 0;
  const dailySeries = useMemo(() => chart?.dailySeries ?? [], [chart]);

  const maxDailyIncome = useMemo(
    () =>
      dailySeries.reduce(
        (max, pt) => (pt.totalAmount > max ? pt.totalAmount : max),
        0,
      ),
    [dailySeries],
  );

  const activeTabItem = CATEGORY_TABS.find((tab) => tab.id === category);
  const activeCategoryLabel = activeTabItem
    ? t(activeTabItem.labelBn, activeTabItem.labelEn)
    : t("সব আয়", "All Income");

  const isMultiMonthRange = Boolean(
    chart?.effectiveStartDate &&
      chart?.effectiveEndDate &&
      chart.effectiveStartDate.slice(0, 7) !==
        chart.effectiveEndDate.slice(0, 7),
  );

  const periodRangeLabel =
    startDate || endDate
      ? `${chart?.effectiveStartDate ?? startDate} ${t("থেকে", "to")} ${chart?.effectiveEndDate ?? endDate}`
      : formatMonthLong(billingMonth, lang);

  const [saveMode, setSaveMode] = useState<"close" | "another" | "print">(
    "close",
  );

  const getCategoryLabel = (
    cat: UnifiedIncomeCategory,
    fallback?: string,
  ): string => {
    const pair = INCOME_CATEGORY_I18N[cat];
    return pair ? t(pair[0], pair[1]) : (fallback ?? cat);
  };

  const resetModalForm = (preserveContext = false) => {
    setEditingRow(null);
    if (!preserveContext) {
      setSourceLabel("");
      const today = getTodayDhakaDate();
      setIncomeDate(
        today.startsWith(billingMonth) ? today : `${billingMonth}-01`,
      );
      setPaymentMethod("CASH");
    }
    setTitle("");
    setAmount("");
    setReferenceNo("");
    setNotes("");
  };

  const openCreateModal = () => {
    setSaveMode("close");
    resetModalForm(false);
    setModalOpen(true);
  };

  const openEditModal = (row: UnifiedIncomeRow) => {
    setSaveMode("close");
    setEditingRow(row);
    setSourceLabel(row.sourceLabel ?? row.sourceOrStudent);
    setTitle(row.title);
    setAmount(String(row.amount));
    setIncomeDate(row.date);
    setPaymentMethod(
      PAYMENT_METHODS.includes(row.paymentMethod as StudentPaymentMethod)
        ? (row.paymentMethod as StudentPaymentMethod)
        : "CASH",
    );
    setReferenceNo(row.referenceNo ?? "");
    setNotes(row.notes ?? "");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSaveMode("close");
    resetModalForm(false);
  };

  const submitOtherIncome = async (mode: "close" | "another" | "print") => {
    const trimmedSource = sourceLabel.trim();
    const trimmedTitle = title.trim();
    const amountNum = Number(amount);

    if (!trimmedSource) {
      toast.error(
        t(
          "আয়ের উৎস লিখুন (যেমন: দান / অনুদান)",
          "Enter an income source (e.g. Donation / Grant)",
        ),
      );
      return;
    }
    if (!trimmedTitle) {
      toast.error(
        t("আয়ের বিবরণ / শিরোনাম লিখুন", "Enter an income description / title"),
      );
      return;
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      toast.error(t("সঠিক টাকার পরিমাণ লিখুন", "Enter a valid positive amount"));
      return;
    }

    setSaveMode(mode);
    try {
      const resolvedDate = incomeDate.trim() || getTodayDhakaDate();
      const payload = {
        sourceLabel: trimmedSource,
        title: trimmedTitle,
        amount: amountNum,
        incomeDate: resolvedDate,
        paymentMethod,
        referenceNo: referenceNo.trim() || null,
        notes: notes.trim() || null,
      };

      if (editingRow) {
        const res = await updateMut.mutateAsync({
          id: editingRow.entryId,
          payload,
        });
        if (res.billingMonth !== billingMonth) {
          setBillingMonth(res.billingMonth);
        }
        closeModal();
      } else {
        const res = await createMut.mutateAsync(payload);
        if (res.billingMonth !== billingMonth) {
          setBillingMonth(res.billingMonth);
        }
        if (mode === "another") {
          resetModalForm(true);
        } else if (mode === "print") {
          const newReceiptRow: UnifiedIncomeRow = {
            id: `manual-${res.id}`,
            serial: 0,
            entryId: res.id,
            sourceType: "MANUAL_INCOME",
            category: "OTHER_INCOME",
            categoryLabel: getCategoryLabel("OTHER_INCOME"),
            date: resolvedDate,
            billingMonth: res.billingMonth,
            feeBillingMonth: null,
            title: trimmedTitle,
            sourceOrStudent: trimmedSource,
            sourceLabel: trimmedSource,
            amount: amountNum,
            paymentMethod,
            receiptNo: res.receiptNo ?? null,
            referenceNo: payload.referenceNo,
            notes: payload.notes,
            recordedBy: user?.name ?? null,
          };
          closeModal();
          setReceiptRow(newReceiptRow);
        } else {
          closeModal();
        }
      }
    } catch {
      // Handled via mutation toast
    } finally {
      setSaveMode("close");
    }
  };

  const handleSubmitOtherIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitOtherIncome("close");
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.entryId);
      setDeleteTarget(null);
    } catch {
      // Handled via mutation toast
    }
  };

  if (!schoolId) {
    return (
      <div className="rounded-xl border p-6 text-sm text-muted-foreground">
        {t(
          "আপনার অ্যাকাউন্ট কোনো প্রতিষ্ঠানের সাথে সংযুক্ত নয়।",
          "Your account is not associated with a school.",
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {t("আয়ের হিসাব", "Income & Collection Hub")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              "ছাত্রদের মাসিক ফি, অ্যাডমিশন ফি, অন্যান্য ফি এবং আউট ইনকাম (দান / অনুদান / বিক্রি) — এক জায়গায় মাসিক চার্ট, মানি রশিদ ও PDF/CSV এক্সপোর্ট।",
              "Student monthly fees, admission fees, other fees, and donations/out-income — unified chart, receipts, and PDF/CSV export.",
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Link
            href={`${user?.role === "MANAGER" ? "/dashboard/manager/reports" : "/dashboard/admin/reports"}?tab=monthly-net`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted"
          >
            <Scale className="h-4 w-4 text-primary" />
            {t("আয় বনাম খরচ (নিট)", "Income vs Expense (Net)")}
          </Link>
          <Button type="button" onClick={openCreateModal} className="gap-1.5">
            <Plus className="h-4 w-4" />
            {t("অন্যান্য আয় যুক্ত করুন", "Add Other Income")}
          </Button>
        </div>
      </div>

      {/* Category Tabs + Month & Date/Search Controls */}
      <div className="no-print space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  {t(tab.labelBn, tab.labelEn)}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setBillingMonth((prev) => shiftBillingMonth(prev, -1));
              }}
              aria-label="Previous month"
              className="h-9 w-9"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="month"
                value={billingMonth}
                onChange={(e) => {
                  if (e.target.value) {
                    setStartDate("");
                    setEndDate("");
                    setBillingMonth(e.target.value);
                  }
                }}
                aria-label="Select billing month"
                className="h-9 w-44 pl-8 text-sm font-medium"
              />
            </div>
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setBillingMonth((prev) => shiftBillingMonth(prev, 1));
              }}
              aria-label="Next month"
              className="h-9 w-9"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Date Range & Search Row */}
        <div className="grid gap-2.5 border-t pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t(
                "ছাত্রের নাম, উৎস, রশিদ নং, TrxID বা বিবরণ খুঁজুন...",
                "Search student name, source, receipt no, TrxID or details...",
              )}
              className="h-9 pl-8 text-sm"
            />
          </div>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label={t("শুরুর তারিখ", "Filter start date")}
            title={t("শুরুর তারিখ (যেকোনো তারিখ)", "Start date (optional)")}
            className="h-9 text-xs"
          />
          <div className="flex items-center gap-1.5">
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label={t("শেষ তারিখ", "Filter end date")}
              title={t("শেষ তারিখ (যেকোনো তারিখ)", "End date (optional)")}
              className="h-9 text-xs"
            />
            {hasSubFilters && (
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setSearchInput("");
                }}
                title={t("ফিল্টার রিসেট করুন", "Reset filters")}
                className="h-9 w-9 shrink-0"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      {chartQuery.isLoading ? (
        <LoadingState
          message={t(
            "আয়ের হিসাব ও মাসিক চার্ট লোড হচ্ছে...",
            "Loading income ledger & monthly chart...",
          )}
        />
      ) : chartQuery.isError || !chart ? (
        <ErrorState
          message={getApiErrorMessage(
            chartQuery.error,
            t("আয়ের তথ্য লোড করা যায়নি", "Failed to load unified income data"),
          )}
          onRetry={() => void chartQuery.refetch()}
        />
      ) : (
        <>
          {/* 5 KPI Summary Cards — Clearly distinguish Period Total vs Active Filter */}
          <div className="no-print space-y-2">
            {(debouncedSearch || category !== "ALL") && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-900">
                <span>
                  {t("সক্রিয় ফিল্টার", "Active filter")} ({activeCategoryLabel}
                  {debouncedSearch
                    ? ` • ${t("খোঁজ", "Search")}: "${debouncedSearch}"`
                    : ""}
                  ) — {t("ফিল্টারকৃত মোট", "Filtered total")}:{" "}
                  <strong>{formatBDT(displayedTotal)}</strong> (
                  {t(`${rows.length}টি রেকর্ড`, `${rows.length} records`)}) |{" "}
                  {t("সম্পূর্ণ সময়কালের মোট", "Full period total")}:{" "}
                  <strong>{formatBDT(chart.grandTotal)}</strong>
                </span>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-emerald-800">
                  <span>{t("সময়কালের মোট আয়", "Total Period Income")}</span>
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="mt-1.5 text-2xl font-bold text-emerald-900">
                  {formatBDT(chart.grandTotal)}
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-700">
                  {periodRangeLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCategory("MONTHLY_FEE")}
                className="rounded-xl border bg-card p-4 text-left transition hover:border-emerald-300"
              >
                <p className="text-xs font-medium text-muted-foreground">
                  {t("ছাত্রদের মাসিক ফি", "Monthly Fees")}
                </p>
                <p className="mt-1.5 text-xl font-bold">
                  {formatBDT(chart.monthlyFeeTotal)}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setCategory("ADMISSION_FEE")}
                className="rounded-xl border bg-card p-4 text-left transition hover:border-blue-300"
              >
                <p className="text-xs font-medium text-muted-foreground">
                  {t("ছাত্রদের অ্যাডমিশন ফি", "Admission Fees")}
                </p>
                <p className="mt-1.5 text-xl font-bold text-blue-700">
                  {formatBDT(chart.admissionFeeTotal)}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setCategory("OTHER_STUDENT_FEE")}
                className="rounded-xl border bg-card p-4 text-left transition hover:border-violet-300"
              >
                <p className="text-xs font-medium text-muted-foreground">
                  {t("অন্যান্য ছাত্র ফি", "Other Student Fees")}
                </p>
                <p className="mt-1.5 text-xl font-bold text-violet-700">
                  {formatBDT(chart.otherStudentFeeTotal)}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setCategory("OTHER_INCOME")}
                className="rounded-xl border bg-card p-4 text-left transition hover:border-amber-300"
              >
                <p className="text-xs font-medium text-muted-foreground">
                  {t("অন্যান্য আয় / অনুদান", "Other Income / Donations")}
                </p>
                <p className="mt-1.5 text-xl font-bold text-amber-700">
                  {formatBDT(chart.otherIncomeTotal)}
                </p>
              </button>
            </div>
          </div>

          {/* Printable Monthly Income Report & Ledger */}
          <div className={receiptRow ? "no-print" : undefined}>
            <PrintableReportSheet
              school={chart.school}
              title={`${t("আয়ের চার্ট ও হিসাব", "Income Report & Ledger")} — ${activeCategoryLabel}`}
              subtitle={t(
                "ভেরিফায়েড ছাত্র ফি, অ্যাডমিশন ফি এবং অন্যান্য আয়ের সমন্বিত প্রতিবেদন",
                "Unified report of verified student fees, admission fees, and donations/other income",
              )}
              filterSummary={[
                `${t("সময়কাল", "Period")}: ${periodRangeLabel}`,
                `${t("ক্যাটাগরি", "Category")}: ${activeCategoryLabel}`,
                ...(debouncedSearch
                  ? [`${t("খোঁজ", "Search")}: ${debouncedSearch}`]
                  : []),
                `${t("রেকর্ড", "Records")}: ${rows.length}`,
                `${t("মোট", "Total")}: ${formatBDT(displayedTotal)}`,
              ]}
              generatedBy={user?.name}
              toolbarExtra={
                <span className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground">
                  <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
                  {chart.hasActiveFilters
                    ? t("ফিল্টারকৃত মোট:", "Filtered Total:")
                    : t("সর্বমোট:", "Grand Total:")}{" "}
                  <strong className="text-foreground">
                    {formatBDT(displayedTotal)}
                  </strong>
                </span>
              }
              csvExport={{
                filename: `income-report-${category.toLowerCase()}-${startDate || billingMonth}${endDate ? `-to-${endDate}` : ""}`,
                headers: [
                  t("ক্রমিক", "Serial"),
                  t("তারিখ", "Date"),
                  t("রশিদ নং", "Receipt No"),
                  t("ক্যাটাগরি", "Category"),
                  t("উৎস / শিক্ষার্থী", "Source / Student"),
                  t("বিবরণ", "Title"),
                  t("বিল মাস", "Fee Billing Month"),
                  t("মাধ্যম", "Payment Method"),
                  t("রেফারেন্স / TrxID", "Reference / TrxID"),
                  t("মন্তব্য", "Notes"),
                  t("লিপিবদ্ধকারী", "Recorded By"),
                  t("টাকা (৳)", "Amount (BDT)"),
                ],
                rows: [
                  ...rows.map((r) => [
                    r.serial,
                    r.date,
                    r.receiptNo ?? "",
                    getCategoryLabel(r.category, r.categoryLabel),
                    r.sourceOrStudent,
                    r.title,
                    r.feeBillingMonth ?? "",
                    (() => {
                      const pair = PAYMENT_METHOD_LABELS[r.paymentMethod];
                      return pair ? t(pair[0], pair[1]) : r.paymentMethod;
                    })(),
                    r.referenceNo ?? "",
                    r.notes ?? "",
                    r.recordedBy ?? "",
                    r.amount,
                  ]),
                  [
                    t("সর্বমোট", "TOTAL"),
                    t(`${rows.length}টি এন্ট্রি`, `${rows.length} entries`),
                    "",
                    activeCategoryLabel,
                    "",
                    "",
                    "",
                    "",
                    "",
                    "",
                    "",
                    displayedTotal,
                  ],
                ],
              }}
              footerTotals={
                <div className="grid gap-3 text-xs sm:grid-cols-5">
                  <div>
                    <span className="text-muted-foreground">
                      {t("সময়কালের মাসিক ফি", "Period Monthly Fees")}
                    </span>
                    <p className="text-sm font-bold">
                      {formatBDT(chart.monthlyFeeTotal)}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("সময়কালের অ্যাডমিশন ফি", "Period Admission Fees")}
                    </span>
                    <p className="text-sm font-bold text-blue-700">
                      {formatBDT(chart.admissionFeeTotal)}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("অন্যান্য ছাত্র ফি", "Other Student Fees")}
                    </span>
                    <p className="text-sm font-bold text-violet-700">
                      {formatBDT(chart.otherStudentFeeTotal)}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("অন্যান্য আয়", "Other Income")}
                    </span>
                    <p className="text-sm font-bold text-amber-700">
                      {formatBDT(chart.otherIncomeTotal)}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {chart.hasActiveFilters
                        ? t("ফিল্টারকৃত প্রদর্শিত মোট", "Filtered Displayed Total")
                        : t("সর্বমোট আয়", "Grand Total Income")}
                    </span>
                    <p className="text-base font-bold text-emerald-700">
                      {formatBDT(displayedTotal)}
                    </p>
                  </div>
                </div>
              }
            >
              <div className="space-y-5">
                {/* Visual Daily Income Bar Chart + Category Breakdown */}
                <div className="grid gap-4 lg:grid-cols-3">
                  <div className="rounded-xl border bg-muted/10 p-4 lg:col-span-2">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {t("তারিখভিত্তিক আয়ের চার্ট", "Daily Income Chart")} —{" "}
                          {periodRangeLabel}
                        </h4>
                        <p className="text-[11px] text-muted-foreground">
                          {t("প্রতিদিনের মোট আয়", "Daily total income")} (
                          {activeCategoryLabel}) • {t("সর্বোচ্চ", "Peak")}:{" "}
                          {formatBDT(maxDailyIncome)}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-emerald-700">
                        {formatBDT(displayedTotal)}
                      </span>
                    </div>

                    {maxDailyIncome <= 0 ? (
                      <div className="flex h-32 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                        {t(
                          "এই সময়কালে কোনো আয় পাওয়া যায়নি।",
                          "No income recorded for this period.",
                        )}
                      </div>
                    ) : (
                      <div className="overflow-x-auto pb-1">
                        <div className="flex h-36 min-w-[480px] items-end gap-1 border-b border-l px-2 pt-5">
                          {dailySeries.map((pt) => {
                            const heightPct =
                              pt.totalAmount > 0
                                ? Math.max(
                                    6,
                                    Math.round(
                                      (pt.totalAmount / maxDailyIncome) * 100,
                                    ),
                                  )
                                : 0;
                            return (
                              <div
                                key={pt.date}
                                className="group relative flex h-full flex-1 flex-col items-center justify-end"
                                title={`${pt.date}: ${formatBDT(pt.totalAmount)} (${t(`${pt.count}টি এন্ট্রি`, `${pt.count} entries`)})`}
                              >
                                {pt.totalAmount > 0 && (
                                  <span className="print-show-value mb-1 hidden text-[8px] font-semibold text-emerald-700 group-hover:block">
                                    {Math.round(pt.totalAmount)}
                                  </span>
                                )}
                                <div
                                  className={`w-full max-w-[16px] rounded-t transition-all ${
                                    pt.totalAmount > 0
                                      ? "bg-emerald-500/85 group-hover:bg-emerald-600"
                                      : "bg-muted/40"
                                  }`}
                                  style={{
                                    height:
                                      pt.totalAmount > 0
                                        ? `${heightPct}%`
                                        : "2px",
                                  }}
                                />
                                <span className="mt-1 text-[8px] text-muted-foreground">
                                  {isMultiMonthRange
                                    ? pt.date.slice(5)
                                    : pt.day}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Category Breakdown Bars */}
                  <div className="rounded-xl border bg-muted/10 p-4">
                    <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t(
                        "ক্যাটাগরি অনুযায়ী আয় (সময়কাল %)",
                        "Income by Category (Period %)",
                      )}
                    </h4>
                    <div className="space-y-3">
                      {chart.byCategory.map((item) => (
                        <div key={item.category} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium">
                              {getCategoryLabel(item.category, item.label)}
                            </span>
                            <span className="font-semibold">
                              {formatBDT(item.amount)}{" "}
                              <span className="text-[11px] font-normal text-muted-foreground">
                                ({item.percentage}%)
                              </span>
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full ${CATEGORY_BAR_CLASS[item.category]}`}
                              style={{
                                width: `${Math.min(100, item.percentage)}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Unified Income Ledger Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b bg-muted/40 uppercase text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">
                          {t("তারিখ ও রশিদ", "Date & Receipt")}
                        </th>
                        <th className="px-3 py-2">{t("ক্যাটাগরি", "Category")}</th>
                        <th className="px-3 py-2">
                          {t("ছাত্র / উৎস", "Student / Source")}
                        </th>
                        <th className="px-3 py-2">
                          {t("বিবরণ ও রেফারেন্স", "Details & Ref")}
                        </th>
                        <th className="px-3 py-2">{t("মাধ্যম", "Method")}</th>
                        <th className="px-3 py-2 text-right">
                          {t("টাকা (BDT)", "Amount (BDT)")}
                        </th>
                        <th className="no-print px-3 py-2 text-right">
                          {t("অ্যাকশন", "Actions")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="px-3 py-8 text-center text-muted-foreground"
                          >
                            {t(
                              "এই ফিল্টারে কোনো আয়ের রেকর্ড পাওয়া যায়নি।",
                              "No income records found for these filters.",
                            )}
                          </td>
                        </tr>
                      ) : (
                        rows.map((row) => (
                          <tr key={row.id} className="hover:bg-muted/20">
                            <td className="px-3 py-2 font-mono">
                              {row.serial}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 font-mono">
                              <div>{row.date}</div>
                              {row.receiptNo && (
                                <div className="text-[10px] font-semibold text-primary">
                                  {row.receiptNo}
                                </div>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2">
                              <span
                                className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${CATEGORY_BADGE_CLASS[row.category]}`}
                              >
                                {getCategoryLabel(
                                  row.category,
                                  row.categoryLabel,
                                )}
                              </span>
                            </td>
                            <td className="px-3 py-2 font-medium">
                              {row.sourceOrStudent}
                            </td>
                            <td className="px-3 py-2">
                              <div className="flex flex-wrap items-center gap-1.5 font-medium">
                                <span>{row.title}</span>
                                {row.feeBillingMonth && (
                                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                    {t("বিল মাস:", "Billing Month:")}{" "}
                                    {row.feeBillingMonth}
                                  </span>
                                )}
                              </div>
                              {(row.referenceNo || row.notes) && (
                                <div className="text-[10px] text-muted-foreground">
                                  {row.referenceNo
                                    ? `${t("রেফ", "Ref")}: ${row.referenceNo}`
                                    : ""}
                                  {row.referenceNo && row.notes ? " • " : ""}
                                  {row.notes ?? ""}
                                </div>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 font-medium">
                              {(() => {
                                const pair =
                                  PAYMENT_METHOD_LABELS[row.paymentMethod];
                                return pair
                                  ? t(pair[0], pair[1])
                                  : row.paymentMethod;
                              })()}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-emerald-700">
                              {formatBDT(row.amount)}
                            </td>
                            <td className="no-print whitespace-nowrap px-3 py-2 text-right">
                              {row.sourceType === "MANUAL_INCOME" ? (
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setReceiptRow(row)}
                                    className="h-7 w-7 p-0 text-emerald-700"
                                    title={t(
                                      "মানি / অনুদান রশিদ প্রিন্ট",
                                      "Print money / donation receipt",
                                    )}
                                  >
                                    <Printer className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => openEditModal(row)}
                                    className="h-7 w-7 p-0"
                                    title={t(
                                      "আয়ের এন্ট্রি এডিট করুন",
                                      "Edit manual income",
                                    )}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  {isAdmin && (
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setDeleteTarget(row)}
                                      className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                      title={t(
                                        "আয়ের এন্ট্রি মুছুন (শুধু অ্যাডমিন)",
                                        "Delete manual income (Admin only)",
                                      )}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[10px] text-muted-foreground">
                                  {t("অটো সিঙ্ক", "Auto Sync")}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    {rows.length > 0 && (
                      <tfoot className="border-t-2 bg-muted/30 font-semibold">
                        <tr>
                          <td
                            colSpan={6}
                            className="px-3 py-2.5 text-right uppercase"
                          >
                            {t(
                              `মোট (${rows.length}টি রেকর্ড)`,
                              `Total (${rows.length} records)`,
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right text-sm font-bold text-emerald-700">
                            {formatBDT(displayedTotal)}
                          </td>
                          <td className="no-print px-3 py-2.5" />
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            </PrintableReportSheet>
          </div>
        </>
      )}

      {/* Add / Edit Out-Income Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={
          editingRow
            ? t("অন্যান্য আয় এডিট করুন", "Edit Other Income")
            : t("অন্যান্য আয় যুক্ত করুন", "Add Other Income / Donation")
        }
        description={t(
          "দান/অনুদান, বই বা ফরম বিক্রি, ব্যাংক ট্রান্সফার, চেক অথবা অন্যান্য বাহ্যিক আয় লিপিবদ্ধ করুন।",
          "Record donations, grants, book/form sales, bank transfers, cheques, or other external income.",
        )}
      >
        <form onSubmit={handleSubmitOtherIncome} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="income-source">
              {t("আয়ের উৎস (Source) *", "Income Source / Donor *")}
            </Label>
            <Input
              id="income-source"
              required
              value={sourceLabel}
              onChange={(e) => setSourceLabel(e.target.value)}
              placeholder={t(
                "যেমন: দান / অনুদান, বই/কাগজ বিক্রি...",
                "e.g. Donation / Grant, Book Sale...",
              )}
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {SOURCE_LABEL_SUGGESTIONS.map(([bnLabel, enLabel]) => (
                <button
                  key={enLabel}
                  type="button"
                  onClick={() => setSourceLabel(t(bnLabel, enLabel))}
                  className="rounded-full border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium hover:bg-muted"
                >
                  {t(bnLabel, enLabel)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="income-title">
              {t("বিবরণ / শিরোনাম *", "Description / Title *")}
            </Label>
            <Input
              id="income-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t(
                "যেমন: মসজিদ ফান্ডে অনুদান / বার্ষিক বই বিক্রি",
                "e.g. Lillah Fund Donation / Annual Book Sale",
              )}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="income-amount">
                {t("পরিমাণ (৳ BDT) *", "Amount (BDT) *")}
              </Label>
              <Input
                id="income-amount"
                type="number"
                min="0.01"
                max="99999999.99"
                step="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="income-date">{t("তারিখ *", "Date *")}</Label>
              <Input
                id="income-date"
                type="date"
                required
                value={incomeDate}
                onChange={(e) => setIncomeDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="income-method">{t("মাধ্যম *", "Method *")}</Label>
              <select
                id="income-method"
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as StudentPaymentMethod)
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                {PAYMENT_METHODS.map((pm) => {
                  const pair = PAYMENT_METHOD_LABELS[pm];
                  return (
                    <option key={pm} value={pm}>
                      {pair ? t(pair[0], pair[1]) : pm}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="income-ref">
              {t(
                "রশিদ / TrxID / চেক নং (ঐচ্ছিক)",
                "Reference / TrxID / Cheque No (Optional)",
              )}
            </Label>
            <Input
              id="income-ref"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder={t(
                "যেমন: CHQ-104 বা 9K2L8M4N",
                "e.g. CHQ-104 or 9K2L8M4N",
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="income-notes">
              {t("অতিরিক্ত নোট (ঐচ্ছিক)", "Notes (Optional)")}
            </Label>
            <Textarea
              id="income-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t(
                "দাতার নাম / প্রয়োজনীয় মন্তব্য...",
                "Donor name or remarks...",
              )}
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
            <Button type="button" variant="outline" onClick={closeModal}>
              {t("বাতিল", "Cancel")}
            </Button>
            {!editingRow && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={createMut.isPending}
                  onClick={() => void submitOtherIncome("another")}
                >
                  {createMut.isPending && saveMode === "another"
                    ? t("সংরক্ষণ হচ্ছে...", "Saving...")
                    : t("সংরক্ষণ ও আরেকটি যোগ করুন", "Save & Add Another")}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={createMut.isPending}
                  onClick={() => void submitOtherIncome("print")}
                  className="gap-1.5"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {createMut.isPending && saveMode === "print"
                    ? t("সংরক্ষণ হচ্ছে...", "Saving...")
                    : t("সংরক্ষণ ও রিসিট প্রিন্ট", "Save & Print Receipt")}
                </Button>
              </>
            )}
            <Button
              type="submit"
              disabled={createMut.isPending || updateMut.isPending}
            >
              {(createMut.isPending && saveMode === "close") ||
              updateMut.isPending
                ? t("সংরক্ষণ হচ্ছে...", "Saving...")
                : editingRow
                  ? t("আপডেট করুন", "Update")
                  : t("আয় সংরক্ষণ করুন", "Save Income")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Out-Income Confirmation Modal (Admin Only) */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={t("আয়ের এন্ট্রি মুছে ফেলুন", "Delete Income Entry")}
        description={t(
          `আপনি কি "${deleteTarget?.title ?? ""}" (${formatBDT(deleteTarget?.amount ?? 0)}) এন্ট্রিটি স্থায়ীভাবে মুছে ফেলতে চান?`,
          `Permanently delete "${deleteTarget?.title ?? ""}" (${formatBDT(deleteTarget?.amount ?? 0)})?`,
        )}
      >
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setDeleteTarget(null)}
          >
            {t("বাতিল", "Cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteMut.isPending}
            onClick={() => void handleConfirmDelete()}
          >
            {deleteMut.isPending
              ? t("মুছছে...", "Deleting...")
              : t("মুছে ফেলুন", "Delete")}
          </Button>
        </div>
      </Modal>

      {/* Printable Money / Donation Receipt Modal */}
      <Modal
        open={Boolean(receiptRow)}
        onClose={() => setReceiptRow(null)}
        title={t("মানি / অনুদান রশিদ", "Donation & Money Receipt")}
        description={
          receiptRow?.receiptNo
            ? `${t("রশিদ নং", "Receipt No")}: ${receiptRow.receiptNo}`
            : `${t("এন্ট্রি", "Entry")} #${receiptRow?.entryId ?? ""}`
        }
      >
        {receiptRow && (
          <div className="space-y-4 text-sm">
            <div className="space-y-2 rounded-xl border bg-muted/20 p-4">
              <div className="border-b pb-2 text-center">
                <p className="text-base font-bold">
                  {chart?.school.name ?? t("প্রতিষ্ঠানের রশিদ", "Money Receipt")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "অফিসিয়াল মানি / অনুদান রশিদ",
                    "Official Money / Donation Receipt",
                  )}
                </p>
                <p className="mt-0.5 font-mono text-xs font-semibold text-primary">
                  {receiptRow.receiptNo ?? `DON-${receiptRow.entryId}`}
                </p>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("তারিখ", "Date")}
                </span>
                <span className="font-mono font-medium">{receiptRow.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("আয়ের উৎস / দাতা", "Source / Donor")}
                </span>
                <span className="font-medium">
                  {receiptRow.sourceOrStudent}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("বিবরণ", "Description")}
                </span>
                <span className="font-medium">{receiptRow.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("পেমেন্ট মাধ্যম", "Payment Method")}
                </span>
                <span className="font-medium">
                  {(() => {
                    const pair =
                      PAYMENT_METHOD_LABELS[receiptRow.paymentMethod];
                    return pair
                      ? t(pair[0], pair[1])
                      : receiptRow.paymentMethod;
                  })()}
                </span>
              </div>
              {receiptRow.referenceNo && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {t("রেফারেন্স / TrxID", "Reference / TrxID")}
                  </span>
                  <span className="font-mono font-semibold">
                    {receiptRow.referenceNo}
                  </span>
                </div>
              )}
              {receiptRow.notes && (
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    {t("মন্তব্য", "Notes")}
                  </span>
                  <span className="text-right text-xs">{receiptRow.notes}</span>
                </div>
              )}
              <div className="flex justify-between border-t pt-2 text-base font-bold text-emerald-700">
                <span>{t("মোট প্রাপ্ত টাকা", "Amount Received")}</span>
                <span>{formatBDT(receiptRow.amount)} BDT</span>
              </div>
            </div>
            <div className="no-print flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setReceiptRow(null)}
              >
                {t("বন্ধ করুন", "Close")}
              </Button>
              <Button
                type="button"
                onClick={() => triggerSheetPdfPrint("portrait")}
                className="gap-1.5"
              >
                <Printer className="h-4 w-4" />
                {t("রশিদ প্রিন্ট / PDF", "Print / Save PDF")}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Dedicated Modal-Free Print Target for Money / Donation Receipt */}
      {receiptRow && (
        <div
          id="printable-sheet"
          className="print-only space-y-4 rounded-xl border p-6 text-sm"
        >
          <div className="border-b pb-3 text-center">
            <p className="text-lg font-bold">
              {chart?.school.name ??
                t("প্রতিষ্ঠানের মানি রশিদ", "Institution Money Receipt")}
            </p>
            {(chart?.school.address || chart?.school.phone) && (
              <p className="text-xs text-muted-foreground">
                {[chart.school.address, chart.school.phone]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
            )}
            <p className="mt-1 text-sm font-semibold">
              {t(
                "অফিসিয়াল মানি / অনুদান রশিদ",
                "Official Money / Donation Receipt",
              )}
            </p>
            <p className="font-mono text-xs font-semibold">
              {t("রশিদ নং", "Receipt No")}:{" "}
              {receiptRow.receiptNo ?? `DON-${receiptRow.entryId}`}
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>{t("তারিখ", "Date")}</span>
              <span className="font-mono font-medium">{receiptRow.date}</span>
            </div>
            <div className="flex justify-between">
              <span>{t("আয়ের উৎস / দাতা", "Source / Donor")}</span>
              <span className="font-medium">{receiptRow.sourceOrStudent}</span>
            </div>
            <div className="flex justify-between">
              <span>{t("বিবরণ", "Description")}</span>
              <span className="font-medium">{receiptRow.title}</span>
            </div>
            <div className="flex justify-between">
              <span>{t("মাধ্যম", "Method")}</span>
              <span className="font-medium">
                {(() => {
                  const pair = PAYMENT_METHOD_LABELS[receiptRow.paymentMethod];
                  return pair ? t(pair[0], pair[1]) : receiptRow.paymentMethod;
                })()}
              </span>
            </div>
            {receiptRow.referenceNo && (
              <div className="flex justify-between">
                <span>{t("রেফারেন্স / TrxID", "Reference / TrxID")}</span>
                <span className="font-mono">{receiptRow.referenceNo}</span>
              </div>
            )}
            {receiptRow.notes && (
              <div className="flex justify-between">
                <span>{t("নোট", "Notes")}</span>
                <span>{receiptRow.notes}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <span>{t("মোট প্রাপ্ত টাকা", "Amount Received")}</span>
              <span>{formatBDT(receiptRow.amount)} BDT</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 pt-12 text-center text-xs">
            <div className="mx-auto w-48 border-t border-slate-400 pt-1">
              {t("দাতা / জমাদানকারীর স্বাক্ষর", "Donor / Payer Signature")}
            </div>
            <div className="mx-auto w-48 border-t border-slate-400 pt-1">
              {t("হিসাবরক্ষক / মুহতামিমের স্বাক্ষর", "Accountant / Principal")}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

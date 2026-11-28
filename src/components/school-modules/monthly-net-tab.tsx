"use client";

import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Scale,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { PrintableReportSheet } from "@/components/shared/printable-report-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMonthlyNetReport } from "@/features/reports/hooks";
import { getApiErrorMessage } from "@/lib/api";
import {
  formatBDT,
  formatMonthLong,
  formatMonthShort,
  formatSignedBDT,
  getCurrentDhakaMonth,
  shiftBillingMonth,
} from "@/lib/dhaka-date";
import { useAuth } from "@/providers/auth-provider";
import { useLanguage } from "@/providers/language-provider";

const INCOME_CATEGORY_I18N: Record<string, [string, string]> = {
  MONTHLY_FEE: ["ছাত্রদের মাসিক ফি", "Monthly Student Fees"],
  ADMISSION_FEE: ["ছাত্রদের অ্যাডমিশন ফি", "Admission Fees"],
  OTHER_STUDENT_FEE: ["অন্যান্য ছাত্র ফি", "Other Student Fees"],
  OTHER_INCOME: ["অন্যান্য আয় / অনুদান", "Other Income / Donations"],
};

export function MonthlyNetTab({
  schoolId,
  generatedBy,
}: {
  schoolId: number;
  generatedBy?: string | null;
}) {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [billingMonth, setBillingMonth] =
    useState<string>(getCurrentDhakaMonth);
  const [trendMonths, setTrendMonths] = useState<number>(6);
  const [includePayroll, setIncludePayroll] = useState<boolean>(true);

  const getIncomeCategoryLabel = (category: string, fallback: string) => {
    const pair = INCOME_CATEGORY_I18N[category];
    return pair ? t(pair[0], pair[1]) : fallback;
  };

  const query = useMonthlyNetReport(schoolId, {
    billingMonth,
    trendMonths,
    includePayroll,
  });

  const data = query.data;

  const maxDailyValue = useMemo(() => {
    if (!data) return 0;
    return data.dailySeries.reduce(
      (max, d) => Math.max(max, d.income, d.expense),
      0,
    );
  }, [data]);

  const maxTrendValue = useMemo(() => {
    if (!data) return 0;
    return data.trend.reduce(
      (max, item) => Math.max(max, item.totalIncome, item.totalExpense),
      0,
    );
  }, [data]);

  const trendTotals = useMemo(() => {
    if (!data) {
      return {
        income: 0,
        customExpense: 0,
        payrollExpense: 0,
        expense: 0,
        net: 0,
      };
    }
    const income = data.trend.reduce((s, item) => s + item.totalIncome, 0);
    const customExpense = data.trend.reduce(
      (s, item) => s + (item.customExpense ?? 0),
      0,
    );
    const payrollExpense = data.trend.reduce(
      (s, item) => s + (data.includePayroll ? (item.payrollExpense ?? 0) : 0),
      0,
    );
    const expense = data.trend.reduce((s, item) => s + item.totalExpense, 0);
    return {
      income: Math.round((income + Number.EPSILON) * 100) / 100,
      customExpense: Math.round((customExpense + Number.EPSILON) * 100) / 100,
      payrollExpense: Math.round((payrollExpense + Number.EPSILON) * 100) / 100,
      expense: Math.round((expense + Number.EPSILON) * 100) / 100,
      net: Math.round((income - expense + Number.EPSILON) * 100) / 100,
    };
  }, [data]);

  const isSurplus = (data?.summary.netBalance ?? 0) >= 0;
  const customExpensesBase =
    user?.role === "MANAGER"
      ? "/dashboard/manager/custom-expenses"
      : "/dashboard/admin/custom-expenses";

  return (
    <div className="space-y-4">
      {/* Month, Payroll Toggle & Trend Range Filter Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-primary" />
          <div>
            <p className="text-sm font-semibold">
              {t(
                "মাসিক আয় বনাম খরচ (নিট উদ্বৃত্ত / ঘাটতি)",
                "Monthly Income vs Expense (Net Surplus / Deficit)",
              )}
            </p>
            <p className="text-xs text-muted-foreground">
              {t(
                "ভেরিফায়েড আয়, কাস্টম খরচের শিট ও পরিশোধিত শিক্ষক বেতনের সমন্বিত মাসিক নিট হিসাব।",
                "Combined monthly net report of verified income, custom expense sheets, and disbursed teacher payroll.",
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-background px-3 text-xs font-medium">
            <input
              type="checkbox"
              checked={includePayroll}
              onChange={(e) => setIncludePayroll(e.target.checked)}
              className="h-3.5 w-3.5 rounded border"
            />
            <span>
              {t("শিক্ষক বেতন (Payroll) অন্তর্ভুক্ত", "Include Teacher Payroll")}
            </span>
          </label>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() =>
                setBillingMonth((prev) => shiftBillingMonth(prev, -1))
              }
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
                  if (e.target.value) setBillingMonth(e.target.value);
                }}
                aria-label="Select billing month"
                className="h-9 w-44 pl-8 text-sm font-medium"
              />
            </div>
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() =>
                setBillingMonth((prev) => shiftBillingMonth(prev, 1))
              }
              aria-label="Next month"
              className="h-9 w-9"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <select
            value={trendMonths}
            onChange={(e) => setTrendMonths(Number(e.target.value))}
            aria-label="Trend months"
            className="h-9 rounded-md border bg-background px-2.5 text-sm"
          >
            <option value={3}>{t("৩ মাসের ট্রেন্ড", "3-Month Trend")}</option>
            <option value={6}>{t("৬ মাসের ট্রেন্ড", "6-Month Trend")}</option>
            <option value={12}>{t("১২ মাসের ট্রেন্ড", "12-Month Trend")}</option>
          </select>
        </div>
      </div>

      {query.isLoading ? (
        <LoadingState
          message={t(
            "মাসিক আয় বনাম খরচের নিট হিসাব লোড হচ্ছে...",
            "Loading monthly net income vs expense report...",
          )}
        />
      ) : query.isError || !data ? (
        <ErrorState
          message={getApiErrorMessage(
            query.error,
            t(
              "মাসিক নিট রিপোর্ট লোড করা যায়নি",
              "Failed to load monthly net income vs expense report",
            ),
          )}
          onRetry={() => query.refetch()}
        />
      ) : (
        <>
          {/* 4 Summary Cards */}
          <div className="no-print grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-emerald-800">
                <span>{t("মোট আয়", "Total Income")}</span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-emerald-900">
                {formatBDT(data.summary.totalIncome)}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-700">
                {formatMonthLong(data.billingMonth, lang)}
              </p>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-rose-800">
                <span>{t("মোট খরচ", "Total Expense")}</span>
                <TrendingDown className="h-4 w-4 text-rose-600" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-rose-900">
                {formatBDT(data.summary.totalExpense)}
              </p>
              <p className="mt-0.5 text-[11px] text-rose-700">
                {t("কাস্টম", "Custom")}:{" "}
                {formatBDT(data.summary.customExpenseTotal)}
                {data.includePayroll
                  ? ` • ${t("বেতন", "Payroll")}: ${formatBDT(data.summary.payrollExpenseTotal)}`
                  : data.summary.payrollExpenseTotal > 0
                    ? ` (${t("বেতন বাদ", "Payroll excluded")}: ${formatBDT(data.summary.payrollExpenseTotal)})`
                    : ""}
              </p>
            </div>

            <div
              className={`rounded-xl border p-4 ${
                isSurplus
                  ? "border-emerald-300 bg-emerald-50/70"
                  : "border-red-300 bg-red-50/70"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-medium">
                <span
                  className={isSurplus ? "text-emerald-800" : "text-red-800"}
                >
                  {t("নিট উদ্বৃত্ত / ঘাটতি", "Net Surplus / Deficit")}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isSurplus
                      ? "bg-emerald-200/70 text-emerald-900"
                      : "bg-red-200/70 text-red-900"
                  }`}
                >
                  {isSurplus ? t("উদ্বৃত্ত", "SURPLUS") : t("ঘাটতি", "DEFICIT")}
                </span>
              </div>
              <p
                className={`mt-1.5 text-2xl font-bold ${
                  isSurplus ? "text-emerald-800" : "text-red-700"
                }`}
              >
                {formatSignedBDT(data.summary.netBalance)}
              </p>
            </div>

            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">
                {t("খরচের অনুপাত", "Expense Ratio")}
              </p>
              <p className="mt-1.5 text-2xl font-bold">
                {data.summary.expenseSharePercent}%
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {t(
                  "মোট আয়ের বিপরীতে খরচের হার",
                  "Expense share of total income",
                )}
              </p>
            </div>
          </div>

          {/* Printable Sheet */}
          <PrintableReportSheet
            school={data.school}
            title={`${t("মাসিক আয় বনাম খরচ (নিট হিসাব)", "Monthly Income vs Expense (Net)")} — ${formatMonthLong(data.billingMonth, lang)}`}
            subtitle={
              data.includePayroll
                ? t(
                    "সমন্বিত আয় বনাম কাস্টম খরচের শিট ও শিক্ষক বেতন (Payroll) প্রতিবেদন",
                    "Unified income vs custom expense sheets and disbursed teacher payroll",
                  )
                : t(
                    "সমন্বিত আয় বনাম কাস্টম খরচের শিট প্রতিবেদন (শিক্ষক বেতন ব্যতীত)",
                    "Unified income vs custom expense sheets (excluding teacher payroll)",
                  )
            }
            filterSummary={[
              `${t("মাস", "Month")}: ${formatMonthLong(data.billingMonth, lang)} (${data.billingMonth})`,
              `${t("ট্রেন্ড", "Trend")}: ${t(`সর্বশেষ ${data.trendMonths} মাস`, `Last ${data.trendMonths} months`)}`,
              `${t("বেতন অন্তর্ভুক্ত", "Payroll Included")}: ${data.includePayroll ? t("হ্যাঁ", "Yes") : t("না", "No")}`,
              `${t("অবস্থা", "Status")}: ${isSurplus ? t("উদ্বৃত্ত (SURPLUS)", "SURPLUS") : t("ঘাটতি (DEFICIT)", "DEFICIT")}`,
            ]}
            generatedBy={generatedBy}
            csvExport={{
              filename: `monthly-net-${data.billingMonth}-${data.trendMonths}m`,
              headers: [
                t("মাস", "Month"),
                t("মোট আয় (৳)", "Total Income (BDT)"),
                t("কাস্টম খরচ (৳)", "Custom Expense (BDT)"),
                t("শিক্ষক বেতন (৳)", "Teacher Payroll (BDT)"),
                t("মোট খরচ (৳)", "Total Expense (BDT)"),
                t("নিট ব্যালেন্স (৳)", "Net Balance (BDT)"),
                t("অবস্থা", "Status"),
              ],
              rows: [
                // Non-overlapping monthly trend rows so spreadsheet SUM() is always exact
                ...data.trend.map((row) => [
                  row.billingMonth,
                  row.totalIncome,
                  row.customExpense ?? 0,
                  data.includePayroll ? (row.payrollExpense ?? 0) : 0,
                  row.totalExpense,
                  row.netBalance,
                  row.status === "SURPLUS"
                    ? t("উদ্বৃত্ত", "SURPLUS")
                    : t("ঘাটতি", "DEFICIT"),
                ]),
                [
                  t(
                    `ট্রেন্ড সর্বমোট (${data.trendMonths} মাস)`,
                    `TREND TOTAL (${data.trendMonths}M)`,
                  ),
                  trendTotals.income,
                  trendTotals.customExpense,
                  trendTotals.payrollExpense,
                  trendTotals.expense,
                  trendTotals.net,
                  trendTotals.net >= 0
                    ? t("উদ্বৃত্ত", "SURPLUS")
                    : t("ঘাটতি", "DEFICIT"),
                ],
                ["", "", "", "", "", "", ""],
                [
                  t(
                    `--- নির্বাচিত মাস (${data.billingMonth}) খাতভিত্তিক বিবরণ (শুধুমাত্র রেফারেন্স) ---`,
                    `--- SELECTED MONTH (${data.billingMonth}) BREAKDOWN (REFERENCE ONLY) ---`,
                  ),
                  "",
                  "",
                  "",
                  "",
                  "",
                  "",
                ],
                ...data.incomeBreakdown.byCategory.map((c) => [
                  `${t("আয়", "Income")}: ${getIncomeCategoryLabel(c.category, c.label)}`,
                  `${c.amount} BDT (${c.percentage}%)`,
                  "",
                  "",
                  "",
                  "",
                  t(`${c.count}টি এন্ট্রি`, `${c.count} entries`),
                ]),
                ...data.expenseBreakdown.map((e) => [
                  `${t("খরচ", "Expense")}: ${
                    e.sourceType === "TEACHER_PAYROLL"
                      ? t("শিক্ষক বেতন", "Teacher Payroll")
                      : e.sheetName
                  }`,
                  "",
                  "",
                  "",
                  `${e.totalAmount} BDT (${e.percentage}%)`,
                  "",
                  t(`${e.entryCount}টি এন্ট্রি`, `${e.entryCount} entries`),
                ]),
              ],
            }}
            footerTotals={
              <div className="grid gap-3 text-xs sm:grid-cols-5">
                <div>
                  <span className="text-muted-foreground">
                    {t("মোট আয়", "Total Income")}
                  </span>
                  <p className="text-sm font-bold text-emerald-700">
                    {formatBDT(data.summary.totalIncome)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t("কাস্টম খরচ", "Custom Expense")}
                  </span>
                  <p className="text-sm font-bold text-rose-700">
                    {formatBDT(data.summary.customExpenseTotal)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t("শিক্ষক বেতন", "Teacher Payroll")}
                  </span>
                  <p className="text-sm font-bold text-rose-700">
                    {formatBDT(
                      data.includePayroll
                        ? data.summary.payrollExpenseTotal
                        : 0,
                    )}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t("নিট ব্যালেন্স", "Net Balance")} (
                    {isSurplus ? t("উদ্বৃত্ত", "SURPLUS") : t("ঘাটতি", "DEFICIT")})
                  </span>
                  <p
                    className={`text-base font-bold ${
                      isSurplus ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    {formatSignedBDT(data.summary.netBalance)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t("খরচের অনুপাত", "Expense Ratio")}
                  </span>
                  <p className="text-sm font-bold">
                    {data.summary.expenseSharePercent}%
                  </p>
                </div>
              </div>
            }
          >
            <div className="space-y-6">
              {/* Income vs Expense Selected Month Visual Comparison + Breakdowns */}
              <div className="grid gap-4 lg:grid-cols-2">
                {/* Income Breakdown */}
                <div className="rounded-xl border bg-muted/10 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                      {t("আয়ের খাতসমূহ", "Income Breakdown")}
                    </h4>
                    <span className="text-xs font-bold text-emerald-700">
                      {formatBDT(data.summary.totalIncome)}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {data.incomeBreakdown.byCategory.map((cat) => (
                      <div key={cat.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium">
                            {getIncomeCategoryLabel(cat.category, cat.label)}{" "}
                            <span className="text-[10px] text-muted-foreground">
                              ({cat.count})
                            </span>
                          </span>
                          <span className="font-semibold">
                            {formatBDT(cat.amount)}{" "}
                            <span className="text-[10px] font-normal text-muted-foreground">
                              ({cat.percentage}%)
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{
                              width: `${Math.min(100, cat.percentage)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sheet-Wise + Payroll Expense Breakdown */}
                <div className="rounded-xl border bg-muted/10 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-rose-800">
                      {t("খরচের খাতভিত্তিক হিসাব", "Expense Breakdown")}
                    </h4>
                    <span className="text-xs font-bold text-rose-700">
                      {formatBDT(data.summary.totalExpense)}
                    </span>
                  </div>
                  {data.expenseBreakdown.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      {t(
                        `এই মাসে (${data.billingMonth}) কোনো খরচের রেকর্ড নেই।`,
                        `No expense records found for ${data.billingMonth}.`,
                      )}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.expenseBreakdown.map((item) => {
                        const isPayroll = item.sourceType === "TEACHER_PAYROLL";
                        return (
                          <div
                            key={`${item.sourceType ?? "SHEET"}-${item.sheetId}`}
                            className="space-y-1"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium">
                                {isPayroll ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <span>
                                      {t("শিক্ষক বেতন", "Teacher Payroll")}
                                    </span>
                                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-semibold text-rose-800">
                                      {t("বেতন", "PAYROLL")}
                                    </span>
                                  </span>
                                ) : (
                                  <Link
                                    href={`${customExpensesBase}?sheetId=${item.sheetId}&month=${data.billingMonth}`}
                                    className="hover:text-primary hover:underline"
                                  >
                                    {item.sheetName}
                                  </Link>
                                )}{" "}
                                <span className="text-[10px] text-muted-foreground">
                                  ({item.entryCount} {t("এন্ট্রি", "entries")})
                                </span>
                              </span>
                              <span className="font-semibold">
                                {formatBDT(item.totalAmount)}{" "}
                                <span className="text-[10px] font-normal text-muted-foreground">
                                  ({item.percentage}%)
                                </span>
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className={`h-full rounded-full ${
                                  isPayroll ? "bg-amber-600" : "bg-rose-500"
                                }`}
                                style={{
                                  width: `${Math.min(100, item.percentage)}%`,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Selected Month Daily Income vs Expense Comparison Chart */}
              <div className="rounded-xl border bg-muted/10 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("দৈনিক আয় বনাম খরচ", "Daily Income vs Expense")} —{" "}
                      {formatMonthLong(data.billingMonth, lang)}
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      {t(
                        `প্রতিদিনের আয় ও খরচের তুলনামূলক চিত্র (সর্বোচ্চ স্কেল: ${formatBDT(maxDailyValue)})`,
                        `Daily comparison of income and expenses (Max scale: ${formatBDT(maxDailyValue)})`,
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                      {t("আয়", "Income")}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                      {t("খরচ", "Expense")}
                    </span>
                  </div>
                </div>

                {maxDailyValue <= 0 ? (
                  <div className="flex h-28 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                    {t(
                      "এই মাসে কোনো আয় বা খরচের রেকর্ড নেই।",
                      "No income or expense records found for this month.",
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto pb-1">
                    <div className="flex h-36 min-w-[560px] items-end gap-1 border-b border-l px-2 pt-4">
                      {data.dailySeries.map((pt) => {
                        const incPct =
                          pt.income > 0
                            ? Math.max(
                                5,
                                Math.round((pt.income / maxDailyValue) * 100),
                              )
                            : 0;
                        const expPct =
                          pt.expense > 0
                            ? Math.max(
                                5,
                                Math.round((pt.expense / maxDailyValue) * 100),
                              )
                            : 0;
                        return (
                          <div
                            key={pt.date}
                            className="flex h-full flex-1 flex-col items-center justify-end"
                            title={`${pt.date} | ${t("আয়", "Income")}: ${formatBDT(pt.income)} | ${t("খরচ", "Expense")}: ${formatBDT(pt.expense)} | ${t("নিট", "Net")}: ${formatSignedBDT(pt.net)}`}
                          >
                            <div className="flex h-full w-full items-end justify-center gap-0.5">
                              <div
                                className={`w-1.5 rounded-t ${
                                  pt.income > 0
                                    ? "bg-emerald-500"
                                    : "bg-muted/30"
                                }`}
                                style={{
                                  height: pt.income > 0 ? `${incPct}%` : "2px",
                                }}
                              />
                              <div
                                className={`w-1.5 rounded-t ${
                                  pt.expense > 0 ? "bg-rose-500" : "bg-muted/30"
                                }`}
                                style={{
                                  height: pt.expense > 0 ? `${expPct}%` : "2px",
                                }}
                              />
                            </div>
                            <span className="mt-1 text-[9px] text-muted-foreground">
                              {pt.day}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* N-Month Trend Chart + Summary Table */}
              <div className="space-y-4 rounded-xl border bg-muted/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t(
                        `সর্বশেষ ${data.trendMonths} মাসের আয়-খরচ ট্রেন্ড`,
                        `Last ${data.trendMonths}-Month Income vs Expense Trend`,
                      )}
                    </h4>
                  </div>
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                      {t("আয়", "Income")}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                      {t("খরচ", "Expense")}
                    </span>
                  </div>
                </div>

                {maxTrendValue > 0 && (
                  <div className="overflow-x-auto pb-1">
                    <div className="flex h-44 min-w-[420px] items-end gap-4 border-b border-l px-4 pt-6">
                      {data.trend.map((trendItem) => {
                        const incPct =
                          trendItem.totalIncome > 0
                            ? Math.max(
                                6,
                                Math.round(
                                  (trendItem.totalIncome / maxTrendValue) * 100,
                                ),
                              )
                            : 0;
                        const expPct =
                          trendItem.totalExpense > 0
                            ? Math.max(
                                6,
                                Math.round(
                                  (trendItem.totalExpense / maxTrendValue) *
                                    100,
                                ),
                              )
                            : 0;
                        const isSelected =
                          trendItem.billingMonth === data.billingMonth;
                        return (
                          <div
                            key={trendItem.billingMonth}
                            className={`group flex h-full flex-1 flex-col items-center justify-end rounded-t px-1 ${
                              isSelected ? "bg-primary/5" : ""
                            }`}
                            title={`${trendItem.billingMonth} | ${t("আয়", "Income")}: ${formatBDT(trendItem.totalIncome)} | ${t("খরচ", "Expense")}: ${formatBDT(trendItem.totalExpense)} | ${t("নিট", "Net")}: ${formatSignedBDT(trendItem.netBalance)}`}
                          >
                            <div className="flex h-full items-end gap-1.5">
                              <div className="flex h-full flex-col items-center justify-end">
                                {trendItem.totalIncome > 0 && (
                                  <span className="print-show-value mb-0.5 text-[8px] font-semibold text-emerald-700">
                                    {Math.round(
                                      trendItem.totalIncome,
                                    ).toLocaleString()}
                                  </span>
                                )}
                                <div
                                  className={`w-5 rounded-t ${
                                    trendItem.totalIncome > 0
                                      ? "bg-emerald-500"
                                      : "bg-muted/40"
                                  }`}
                                  style={{
                                    height:
                                      trendItem.totalIncome > 0
                                        ? `${incPct}%`
                                        : "3px",
                                  }}
                                />
                              </div>
                              <div className="flex h-full flex-col items-center justify-end">
                                {trendItem.totalExpense > 0 && (
                                  <span className="print-show-value mb-0.5 text-[8px] font-semibold text-rose-700">
                                    {Math.round(
                                      trendItem.totalExpense,
                                    ).toLocaleString()}
                                  </span>
                                )}
                                <div
                                  className={`w-5 rounded-t ${
                                    trendItem.totalExpense > 0
                                      ? "bg-rose-500"
                                      : "bg-muted/40"
                                  }`}
                                  style={{
                                    height:
                                      trendItem.totalExpense > 0
                                        ? `${expPct}%`
                                        : "3px",
                                  }}
                                />
                              </div>
                            </div>
                            <span
                              className={`mt-1.5 text-[10px] ${
                                isSelected
                                  ? "font-bold text-primary"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {formatMonthShort(trendItem.billingMonth, lang)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Trend Data Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b bg-muted/40 uppercase text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">{t("মাস", "Month")}</th>
                        <th className="px-3 py-2 text-right">
                          {t("মোট আয় (৳)", "Total Income (BDT)")}
                        </th>
                        <th className="px-3 py-2 text-right">
                          {t("কাস্টম খরচ", "Custom Expense")}
                        </th>
                        <th className="px-3 py-2 text-right">
                          {t("শিক্ষক বেতন", "Teacher Payroll")}
                        </th>
                        <th className="px-3 py-2 text-right">
                          {t("মোট খরচ (৳)", "Total Expense (BDT)")}
                        </th>
                        <th className="px-3 py-2 text-right">
                          {t("নিট ব্যালেন্স", "Net Balance")}
                        </th>
                        <th className="px-3 py-2 text-right">
                          {t("অবস্থা", "Status")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {data.trend.map((tRow) => (
                        <tr
                          key={tRow.billingMonth}
                          className={
                            tRow.billingMonth === data.billingMonth
                              ? "bg-primary/5 font-semibold"
                              : undefined
                          }
                        >
                          <td className="px-3 py-2">
                            {formatMonthLong(tRow.billingMonth, lang)} (
                            {tRow.billingMonth})
                          </td>
                          <td className="px-3 py-2 text-right text-emerald-700">
                            {formatBDT(tRow.totalIncome)}
                          </td>
                          <td className="px-3 py-2 text-right text-muted-foreground">
                            {formatBDT(tRow.customExpense ?? 0)}
                          </td>
                          <td className="px-3 py-2 text-right text-muted-foreground">
                            {formatBDT(
                              data.includePayroll
                                ? (tRow.payrollExpense ?? 0)
                                : 0,
                            )}
                          </td>
                          <td className="px-3 py-2 text-right text-rose-700">
                            {formatBDT(tRow.totalExpense)}
                          </td>
                          <td
                            className={`px-3 py-2 text-right font-semibold ${
                              tRow.netBalance >= 0
                                ? "text-emerald-700"
                                : "text-red-700"
                            }`}
                          >
                            {formatSignedBDT(tRow.netBalance)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                tRow.status === "SURPLUS"
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-red-200 bg-red-50 text-red-700"
                              }`}
                            >
                              {tRow.status === "SURPLUS"
                                ? t("উদ্বৃত্ত", "SURPLUS")
                                : t("ঘাটতি", "DEFICIT")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t-2 bg-muted/30 font-semibold">
                      <tr>
                        <td className="px-3 py-2.5 uppercase">
                          {t(
                            `সর্বমোট / নিট (${data.trendMonths} মাস)`,
                            `TOTAL / NET (${data.trendMonths} Months)`,
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right text-emerald-700">
                          {formatBDT(trendTotals.income)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-muted-foreground">
                          {formatBDT(trendTotals.customExpense)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-muted-foreground">
                          {formatBDT(trendTotals.payrollExpense)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-rose-700">
                          {formatBDT(trendTotals.expense)}
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-bold ${
                            trendTotals.net >= 0
                              ? "text-emerald-700"
                              : "text-red-700"
                          }`}
                        >
                          {formatSignedBDT(trendTotals.net)}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {trendTotals.net >= 0
                            ? t("উদ্বৃত্ত", "SURPLUS")
                            : t("ঘাটতি", "DEFICIT")}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          </PrintableReportSheet>
        </>
      )}
    </div>
  );
}

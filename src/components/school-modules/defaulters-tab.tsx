"use client";

import {
  AlertTriangle,
  Copy,
  CreditCard,
  Phone,
  Search,
  UserX,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { PrintableReportSheet } from "@/components/shared/printable-report-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useClasses, useSections } from "@/features/admin/classes/hooks";
import { ALL_FEE_TYPES, type FeeType } from "@/features/fees/types";
import {
  type DefaulterListRow,
  useDefaulterListReport,
} from "@/features/reports/hooks";
import { useDebounce } from "@/hooks/use-debounce";
import { getApiErrorMessage } from "@/lib/api";
import { formatBDT, sanitizeFilenamePreservingUnicode } from "@/lib/dhaka-date";
import { useAuth } from "@/providers/auth-provider";
import { useLanguage } from "@/providers/language-provider";

const DEFAULTER_STATUS_LABELS: Record<
  "ALL_DUE" | "OVERDUE" | "PENDING" | "PARTIAL",
  [string, string]
> = {
  ALL_DUE: ["সব বকেয়া", "All Due"],
  OVERDUE: ["শুধু মেয়াদোত্তীর্ণ", "Overdue Only"],
  PARTIAL: ["আংশিক পরিশোধিত", "Partial Paid"],
  PENDING: ["অপরিশোধিত", "Pending"],
};

export function DefaultersTab({
  schoolId,
  generatedBy,
}: {
  schoolId: number;
  generatedBy?: string | null;
}) {
  const { user } = useAuth();
  const { isBn, t } = useLanguage();
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [feeType, setFeeType] = useState<"ALL" | FeeType>("ALL");
  const [status, setStatus] = useState<
    "ALL_DUE" | "OVERDUE" | "PENDING" | "PARTIAL"
  >("ALL_DUE");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [searchInput, setSearchInput] = useState("");

  const feesBasePath =
    user?.role === "MANAGER"
      ? "/dashboard/manager/fees"
      : "/dashboard/admin/fees";

  const debouncedSearch = useDebounce(searchInput.trim(), 300);
  const debouncedYear = useDebounce(academicYear.trim(), 350);
  const queryYear = debouncedYear.length >= 4 ? debouncedYear : undefined;

  const { data: classes = [] } = useClasses(schoolId);
  const { data: sections = [] } = useSections(
    schoolId,
    classId ? Number(classId) : undefined,
  );

  const query = useDefaulterListReport(schoolId, {
    ...(classId ? { classId: Number(classId) } : {}),
    ...(sectionId ? { sectionId: Number(sectionId) } : {}),
    ...(queryYear ? { academicYear: queryYear } : {}),
    feeType,
    status,
    includeInactive,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const data = query.data;
  const totalOverdueInvoices = data
    ? data.rows.reduce((sum, r) => sum + r.overdueFeeCount, 0)
    : 0;
  const selectedClassName = classes.find((c) => String(c.id) === classId)?.name;
  const selectedSectionName = sections.find(
    (s) => String(s.id) === sectionId,
  )?.name;
  const statusLabel = t(
    DEFAULTER_STATUS_LABELS[status][0],
    DEFAULTER_STATUS_LABELS[status][1],
  );

  const handleCopyReminder = async (row: DefaulterListRow) => {
    const schoolName = data?.school?.name ?? t("প্রতিষ্ঠান", "the institution");
    const feesList = row.feeTitles.slice(0, 4).join(", ");
    const extraCountBn =
      row.feeTitles.length > 4 ? ` ও আরও ${row.feeTitles.length - 4}টি` : "";
    const extraCountEn =
      row.feeTitles.length > 4 ? ` and ${row.feeTitles.length - 4} more` : "";
    const msg = isBn
      ? `আসসালামু আলাইকুম ${row.guardianName ?? "অভিভাবক"}, ${schoolName}-এর শিক্ষার্থী ${row.studentName} (শ্রেণি: ${row.className}${row.rollNumber ? `, রোল: ${row.rollNumber}` : ""})-এর ${row.unpaidFeeCount}টি ফি (${feesList}${extraCountBn}) বাবদ মোট ${formatBDT(row.totalDue)} বকেয়া রয়েছে${row.overdueFeeCount > 0 ? ` (যার মধ্যে ${formatBDT(row.overdueDue)} মেয়াদোত্তীর্ণ)` : ""}। অনুগ্রহ করে দ্রুত বকেয়া পরিশোধ করার অনুরোধ রইল। জাযাকাল্লাহু খাইরান।`
      : `Assalamu Alaikum ${row.guardianName ?? "Guardian"}, student ${row.studentName} (${row.className}${row.rollNumber ? `, Roll: ${row.rollNumber}` : ""}) at ${schoolName} has ${row.unpaidFeeCount} unpaid fee(s) (${feesList}${extraCountEn}) totaling ${formatBDT(row.totalDue)}${row.overdueFeeCount > 0 ? ` (${formatBDT(row.overdueDue)} overdue)` : ""}. Kindly clear the dues at your earliest convenience. Jazakallahu Khairan.`;

    try {
      await navigator.clipboard.writeText(msg);
      toast.success(
        t(
          `${row.studentName}-এর রিমাইন্ডার মেসেজ কপি হয়েছে`,
          `Reminder message copied for ${row.studentName}`,
        ),
      );
    } catch {
      toast.error(t("মেসেজ কপি করা যায়নি", "Failed to copy reminder message"));
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="no-print grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t(
              "ছাত্রের নাম, রোল, আইডি বা অভিভাবকের ফোন...",
              "Search student name, roll, ID or guardian phone...",
            )}
            className="h-9 pl-8 text-sm"
          />
        </div>
        <select
          value={classId}
          onChange={(e) => {
            setClassId(e.target.value);
            setSectionId("");
          }}
          className="h-9 rounded-md border bg-background px-2.5 text-sm"
        >
          <option value="">{t("সব শ্রেণি", "All Classes")}</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={sectionId}
          onChange={(e) => setSectionId(e.target.value)}
          disabled={!classId}
          className="h-9 rounded-md border bg-background px-2.5 text-sm disabled:opacity-50"
        >
          <option value="">{t("সব শাখা", "All Sections")}</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={feeType}
          onChange={(e) => setFeeType(e.target.value as "ALL" | FeeType)}
          className="h-9 rounded-md border bg-background px-2.5 text-sm"
        >
          <option value="ALL">{t("সব ফি ধরন", "All Fee Types")}</option>
          {ALL_FEE_TYPES.map((ft) => (
            <option key={ft.value} value={ft.value}>
              {isBn ? ft.labelBn : ft.label}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) =>
            setStatus(
              e.target.value as "ALL_DUE" | "OVERDUE" | "PENDING" | "PARTIAL",
            )
          }
          className="h-9 rounded-md border bg-background px-2.5 text-sm"
        >
          <option value="ALL_DUE">{t("সব বকেয়া", "All Due")}</option>
          <option value="OVERDUE">{t("শুধু মেয়াদোত্তীর্ণ", "Overdue Only")}</option>
          <option value="PARTIAL">{t("আংশিক পরিশোধিত", "Partial Paid")}</option>
          <option value="PENDING">{t("অপরিশোধিত", "Pending")}</option>
        </select>
        <Input
          value={academicYear}
          onChange={(e) => setAcademicYear(e.target.value)}
          placeholder={t("শিক্ষাবর্ষ (যেমন: 2026)", "Academic year (e.g. 2026)")}
          className="h-9 text-sm"
        />
        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-background px-2.5 text-xs font-medium lg:col-span-2">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(e) => setIncludeInactive(e.target.checked)}
            className="h-3.5 w-3.5 rounded border"
          />
          <span>
            {t(
              "নিষ্ক্রিয় / চলে যাওয়া শিক্ষার্থী অন্তর্ভুক্ত করুন",
              "Include inactive / former students",
            )}
          </span>
        </label>
      </div>

      {query.isLoading ? (
        <LoadingState
          message={t("বকেয়া তালিকা লোড হচ্ছে...", "Loading defaulter list...")}
        />
      ) : query.isError || !data ? (
        <ErrorState
          message={getApiErrorMessage(
            query.error,
            t("বকেয়া তালিকা লোড করা যায়নি", "Failed to load defaulter list"),
          )}
          onRetry={() => query.refetch()}
        />
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="no-print grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>{t("মোট বকেয়া শিক্ষার্থী", "Total Defaulters")}</span>
                <UserX className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-1.5 text-2xl font-bold">
                {data.summary.totalDefaulters}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {t(
                  `মোট ${data.summary.totalUnpaidInvoices}টি অপরিশোধিত ইনভয়েস`,
                  `${data.summary.totalUnpaidInvoices} unpaid invoices total`,
                )}
              </p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/50 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-red-800">
                <span>{t("মেয়াদোত্তীর্ণ শিক্ষার্থী", "Overdue Students")}</span>
                <AlertTriangle className="h-4 w-4 text-red-600" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-red-700">
                {data.summary.overdueStudentsCount}
              </p>
              <p className="mt-0.5 text-[11px] text-red-700">
                {t("মেয়াদোত্তীর্ণ বকেয়া", "Overdue amount")}:{" "}
                {formatBDT(data.summary.totalOverdueAmount)}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
              <p className="text-xs font-medium text-amber-900">
                {t("মোট বকেয়া টাকা", "Total Due Amount")}
              </p>
              <p className="mt-1.5 text-2xl font-bold text-amber-800">
                {formatBDT(data.summary.totalDueAmount)}
              </p>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">
                {t("অপরিশোধিত ইনভয়েস সংখ্যা", "Unpaid Invoices")}
              </p>
              <p className="mt-1.5 text-2xl font-bold">
                {data.summary.totalUnpaidInvoices}
              </p>
            </div>
          </div>

          <PrintableReportSheet
            school={data.school}
            title={t("শিক্ষার্থীভিত্তিক বকেয়া তালিকা", "Student-Wise Defaulter List")}
            subtitle={t(
              "অপরিশোধিত ও মেয়াদোত্তীর্ণ ফির সমন্বিত বকেয়া প্রতিবেদন",
              "Consolidated report of unpaid and overdue student fee balances",
            )}
            defaultOrientation="landscape"
            filterSummary={[
              selectedClassName
                ? `${t("শ্রেণি", "Class")}: ${selectedClassName}`
                : `${t("শ্রেণি", "Class")}: ${t("সকল", "All")}`,
              ...(selectedSectionName
                ? [`${t("শাখা", "Section")}: ${selectedSectionName}`]
                : []),
              `${t("স্ট্যাটাস", "Status")}: ${statusLabel}`,
              ...(includeInactive
                ? [t("নিষ্ক্রিয় শিক্ষার্থীসহ", "Including inactive students")]
                : []),
              `${t("বকেয়া ছাত্র", "Defaulters")}: ${data.summary.totalDefaulters}`,
              `${t("মোট বকেয়া", "Total Due")}: ${formatBDT(data.summary.totalDueAmount)}`,
            ]}
            generatedBy={generatedBy}
            csvExport={{
              filename: `${isBn ? "বকেয়া-তালিকা" : "defaulter-list"}-${sanitizeFilenamePreservingUnicode(selectedClassName || "all", "all")}`,
              headers: [
                t("ক্রমিক", "Serial"),
                t("রোল", "Roll"),
                t("শিক্ষার্থী আইডি", "Student ID"),
                t("শিক্ষার্থীর নাম", "Student Name"),
                t("শ্রেণি", "Class"),
                t("শাখা", "Section"),
                t("অভিভাবকের নাম", "Guardian Name"),
                t("অভিভাবকের ফোন", "Guardian Phone"),
                t("অপরিশোধিত ইনভয়েস", "Unpaid Invoices"),
                t("মেয়াদোত্তীর্ণ ইনভয়েস", "Overdue Invoices"),
                t("মোট বকেয়া (৳)", "Total Due (BDT)"),
                t("মেয়াদোত্তীর্ণ বকেয়া (৳)", "Overdue Due (BDT)"),
                t("সর্বশেষ পরিশোধ", "Last Payment Date"),
                t("বকেয়া ফির বিবরণ", "Unpaid Fee Details"),
              ],
              rows: [
                ...data.rows.map((r) => [
                  r.serial,
                  r.rollNumber ?? "",
                  r.studentCode,
                  r.studentName,
                  r.className,
                  r.sectionName ?? "",
                  r.guardianName ?? "",
                  r.guardianPhone ?? "",
                  r.unpaidFeeCount,
                  r.overdueFeeCount,
                  r.totalDue,
                  r.overdueDue,
                  r.lastPaymentDate ?? t("কখনো হয়নি", "Never"),
                  r.feeTitles.join(" | "),
                ]),
                [
                  t("সর্বমোট", "TOTAL"),
                  "",
                  t(
                    `${data.summary.totalDefaulters} জন শিক্ষার্থী`,
                    `${data.summary.totalDefaulters} students`,
                  ),
                  "",
                  "",
                  "",
                  "",
                  "",
                  data.summary.totalUnpaidInvoices,
                  totalOverdueInvoices,
                  data.summary.totalDueAmount,
                  data.summary.totalOverdueAmount,
                  "",
                  "",
                ],
              ],
            }}
            footerTotals={
              <div className="grid gap-3 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-muted-foreground">
                    {t("বকেয়া শিক্ষার্থী", "Defaulter Students")}
                  </span>
                  <p className="text-sm font-bold">
                    {data.summary.totalDefaulters}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t("মেয়াদোত্তীর্ণ", "Overdue")}
                  </span>
                  <p className="text-sm font-bold text-red-700">
                    {data.summary.overdueStudentsCount} {t("জন", "students")} (
                    {formatBDT(data.summary.totalOverdueAmount)})
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t("অপরিশোধিত ফি", "Unpaid Invoices")}
                  </span>
                  <p className="text-sm font-bold">
                    {data.summary.totalUnpaidInvoices}
                    {t("টি", "")}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t("মোট বকেয়া (BDT)", "Total Due (BDT)")}
                  </span>
                  <p className="text-base font-bold text-amber-700">
                    {formatBDT(data.summary.totalDueAmount)}
                  </p>
                </div>
              </div>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-muted/40 uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">{t("রোল", "Roll")}</th>
                    <th className="px-3 py-2">{t("শিক্ষার্থী", "Student")}</th>
                    <th className="px-3 py-2">
                      {t("শ্রেণি / শাখা", "Class / Section")}
                    </th>
                    <th className="px-3 py-2">
                      {t("অভিভাবক ও ফোন", "Guardian & Phone")}
                    </th>
                    <th className="px-3 py-2 text-center">
                      {t("বকেয়া ফি", "Unpaid Fees")}
                    </th>
                    <th className="px-3 py-2 text-right">
                      {t("মোট বকেয়া (৳)", "Total Due (৳)")}
                    </th>
                    <th className="px-3 py-2">
                      {t("সর্বশেষ পরিশোধ", "Last Payment")}
                    </th>
                    <th className="no-print px-3 py-2 text-right">
                      {t("রিমাইন্ডার", "Reminder")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-3 py-8 text-center text-muted-foreground"
                      >
                        {t(
                          "এই ফিল্টারে কোনো বকেয়া শিক্ষার্থী পাওয়া যায়নি।",
                          "No defaulter students found for these filters.",
                        )}
                      </td>
                    </tr>
                  ) : (
                    data.rows.map((row) => (
                      <tr
                        key={row.studentId}
                        className={row.isOverdue ? "bg-red-50/30" : undefined}
                      >
                        <td className="px-3 py-2 font-mono">{row.serial}</td>
                        <td className="px-3 py-2 font-mono font-semibold">
                          {row.rollNumber ?? "—"}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex flex-wrap items-center gap-1.5 font-medium">
                            <span>{row.studentName}</span>
                            {row.isActive === false && (
                              <span className="inline-flex rounded-full border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                                {t("নিষ্ক্রিয়", "Inactive")}
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[10px] text-muted-foreground">
                            {row.studentCode}
                            {row.nameBangla ? ` • ${row.nameBangla}` : ""}
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          {row.className}
                          {row.sectionName ? ` (${row.sectionName})` : ""}
                        </td>
                        <td className="px-3 py-2">
                          <div>{row.guardianName ?? "—"}</div>
                          <div className="font-mono text-[11px] text-muted-foreground">
                            {row.guardianPhone ? (
                              <a
                                href={`tel:${row.guardianPhone.replace(/\s+/g, "")}`}
                                className="inline-flex items-center gap-1 text-primary hover:underline"
                                title={t("অভিভাবককে কল করুন", "Call guardian")}
                              >
                                <Phone className="no-print h-3 w-3" />
                                {row.guardianPhone}
                              </a>
                            ) : (
                              "—"
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className="font-semibold">
                            {row.unpaidFeeCount}
                            {t("টি", "")}
                          </span>
                          {row.overdueFeeCount > 0 && (
                            <span className="ml-1 inline-flex rounded-full border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                              {row.overdueFeeCount} {t("মেয়াদোত্তীর্ণ", "Overdue")}
                            </span>
                          )}
                          <div className="mt-0.5 max-w-[180px] truncate text-[10px] text-muted-foreground">
                            {row.feeTitles.join(", ")}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-bold text-amber-700">
                          {formatBDT(row.totalDue)}
                          {row.overdueDue > 0 && (
                            <div className="text-[10px] font-medium text-red-600">
                              {t("মেয়াদোত্তীর্ণ", "Overdue")}:{" "}
                              {formatBDT(row.overdueDue)}
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-muted-foreground">
                          {row.lastPaymentDate ?? t("কখনো হয়নি", "Never")}
                        </td>
                        <td className="no-print whitespace-nowrap px-3 py-2 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`${feesBasePath}?studentId=${row.studentId}`}
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
                              title={t(
                                "এই শিক্ষার্থীর ফি আদায় করুন",
                                "Collect fee for this student",
                              )}
                            >
                              <CreditCard className="h-3 w-3" />
                              {t("ফি নিন", "Collect Fee")}
                            </Link>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void handleCopyReminder(row)}
                              className="h-7 gap-1 px-2 text-[11px]"
                              title={t(
                                "অভিভাবকের জন্য রিমাইন্ডার মেসেজ কপি করুন",
                                "Copy guardian reminder message",
                              )}
                            >
                              <Copy className="h-3 w-3" />
                              {t("রিমাইন্ডার কপি", "Copy Reminder")}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </PrintableReportSheet>
        </>
      )}
    </div>
  );
}

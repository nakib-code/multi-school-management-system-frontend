"use client";

import {
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Scale,
  TrendingUp,
  Users,
  UserX,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { DefaultersTab } from "@/components/school-modules/defaulters-tab";
import { MonthlyNetTab } from "@/components/school-modules/monthly-net-tab";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { PrintableReportSheet } from "@/components/shared/printable-report-sheet";
import { Input } from "@/components/ui/input";
import { useClasses, useSections } from "@/features/admin/classes/hooks";
import { useExams } from "@/features/exams/hooks";
import {
  ALL_FEE_TYPES,
  type FeeType,
  getFeeTypeLabel,
} from "@/features/fees/types";
import {
  useAdmissionChartReport,
  useFeeChartReport,
  useSchoolReportOverview,
  useStudentRosterChartReport,
} from "@/features/reports/hooks";
import { useDebounce } from "@/hooks/use-debounce";
import { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { useLanguage } from "@/providers/language-provider";

const formatBDT = (amount: number) =>
  `৳${Number(amount || 0).toLocaleString("en-BD")}`;

const sanitizeFilenamePart = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "all";

type ReportTab =
  | "overview"
  | "monthly-net"
  | "defaulters"
  | "admissions"
  | "fees"
  | "roster";

const VALID_REPORT_TABS: ReportTab[] = [
  "overview",
  "monthly-net",
  "defaulters",
  "admissions",
  "fees",
  "roster",
];

const STATUS_LABELS: Record<string, [string, string]> = {
  PENDING: ["অপেক্ষমাণ", "Pending"],
  APPROVED: ["অনুমোদিত", "Approved"],
  REJECTED: ["বাতিল", "Rejected"],
  PAID: ["পরিশোধিত", "Paid"],
  PARTIAL: ["আংশিক", "Partial"],
  OVERDUE: ["মেয়াদোত্তীর্ণ", "Overdue"],
  WAIVED: ["মওকুফ", "Waived"],
  FAILED: ["ব্যর্থ", "Failed"],
  CANCELLED: ["বাতিল", "Cancelled"],
  ACTIVE: ["সক্রিয়", "Active"],
  COMPLETED: ["সম্পন্ন", "Completed"],
  TRANSFERRED: ["বদলি", "Transferred"],
  DROPPED: ["ঝরে পড়া", "Dropped"],
  RESIDENTIAL: ["আবাসিক", "Residential"],
  NON_RESIDENTIAL: ["অনাবাসিক", "Non-Residential"],
  DAY_CARE: ["ডে-কেয়ার", "Day-Care"],
};

function SchoolReportsWorkspaceInner() {
  const { user } = useAuth();
  const { lang, isBn, t } = useLanguage();
  const schoolId = user?.schoolId ?? 0;
  const searchParams = useSearchParams();

  const statusLabel = (val: string | null | undefined) => {
    if (!val) return "—";
    const pair = STATUS_LABELS[val];
    return pair ? t(pair[0], pair[1]) : val;
  };

  const initialTab = (searchParams.get("tab") as ReportTab) || "overview";
  const [activeTab, setActiveTab] = useState<ReportTab>(
    VALID_REPORT_TABS.includes(initialTab) ? initialTab : "overview",
  );

  useEffect(() => {
    const t = searchParams.get("tab") as ReportTab | null;
    if (t && VALID_REPORT_TABS.includes(t)) {
      setActiveTab(t);
    }
  }, [searchParams]);

  // Shared lookup lists
  const { data: classes = [] } = useClasses(schoolId);
  const { data: exams = [] } = useExams(schoolId);

  // Admission Chart Filters
  const [admClassId, setAdmClassId] = useState("");
  const [admSectionId, setAdmSectionId] = useState("");
  const [admYear, setAdmYear] = useState("");
  const [admStatus, setAdmStatus] = useState("");
  const [admPayStatus, setAdmPayStatus] = useState("");

  // Fee Chart Filters
  const [feeType, setFeeType] = useState<"ALL" | FeeType>("ALL");
  const [feeClassId, setFeeClassId] = useState("");
  const [feeSectionId, setFeeSectionId] = useState("");
  const [feeYear, setFeeYear] = useState("");
  const [feeMonth, setFeeMonth] = useState("");
  const [feeExamId, setFeeExamId] = useState("");
  const [feeStatus, setFeeStatus] = useState("");

  // Roster Chart Filters
  const [rosterClassId, setRosterClassId] = useState("");
  const [rosterSectionId, setRosterSectionId] = useState("");
  const [rosterYear, setRosterYear] = useState("");
  const [rosterStatus, setRosterStatus] = useState("ACTIVE");

  const { data: admSections = [] } = useSections(
    schoolId,
    admClassId ? Number(admClassId) : undefined,
  );
  const { data: feeSections = [] } = useSections(
    schoolId,
    feeClassId ? Number(feeClassId) : undefined,
  );
  const { data: rosterSections = [] } = useSections(
    schoolId,
    rosterClassId ? Number(rosterClassId) : undefined,
  );

  const debouncedAdmYear = useDebounce(admYear.trim(), 350);
  const debouncedFeeYear = useDebounce(feeYear.trim(), 350);
  const debouncedRosterYear = useDebounce(rosterYear.trim(), 350);

  const queryAdmYear =
    debouncedAdmYear.length >= 4 ? debouncedAdmYear : undefined;
  const queryFeeYear =
    debouncedFeeYear.length >= 4 ? debouncedFeeYear : undefined;
  const queryRosterYear =
    debouncedRosterYear.length >= 4 ? debouncedRosterYear : undefined;

  // Queries
  const overviewQuery = useSchoolReportOverview(schoolId);
  const admissionChartQuery = useAdmissionChartReport(
    schoolId,
    {
      ...(admClassId ? { classId: Number(admClassId) } : {}),
      ...(admSectionId ? { sectionId: Number(admSectionId) } : {}),
      ...(queryAdmYear ? { academicYear: queryAdmYear } : {}),
      ...(admStatus ? { status: admStatus } : {}),
      ...(admPayStatus ? { paymentStatus: admPayStatus } : {}),
    },
    activeTab === "admissions",
  );
  const feeChartQuery = useFeeChartReport(
    schoolId,
    {
      feeType,
      ...(feeClassId ? { classId: Number(feeClassId) } : {}),
      ...(feeSectionId ? { sectionId: Number(feeSectionId) } : {}),
      ...(queryFeeYear ? { academicYear: queryFeeYear } : {}),
      ...(feeMonth ? { billingMonth: feeMonth } : {}),
      ...(feeExamId ? { examId: Number(feeExamId) } : {}),
      ...(feeStatus ? { status: feeStatus } : {}),
    },
    activeTab === "fees",
  );
  const rosterChartQuery = useStudentRosterChartReport(
    schoolId,
    {
      ...(rosterClassId ? { classId: Number(rosterClassId) } : {}),
      ...(rosterSectionId ? { sectionId: Number(rosterSectionId) } : {}),
      ...(queryRosterYear ? { academicYear: queryRosterYear } : {}),
      ...(rosterStatus ? { status: rosterStatus } : {}),
    },
    activeTab === "roster",
  );

  const selectedAdmClassName = classes.find(
    (c) => String(c.id) === admClassId,
  )?.name;
  const selectedAdmSectionName = admSections.find(
    (s) => String(s.id) === admSectionId,
  )?.name;
  const selectedFeeClassName = classes.find(
    (c) => String(c.id) === feeClassId,
  )?.name;
  const selectedFeeSectionName = feeSections.find(
    (s) => String(s.id) === feeSectionId,
  )?.name;
  const selectedFeeExamName = exams.find(
    (ex) => String(ex.id) === feeExamId,
  )?.name;
  const selectedRosterClassName = classes.find(
    (c) => String(c.id) === rosterClassId,
  )?.name;
  const selectedRosterSectionName = rosterSections.find(
    (s) => String(s.id) === rosterSectionId,
  )?.name;

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {t(
              "প্রতিষ্ঠানের রিপোর্ট ও শ্রেণিভিত্তিক চার্ট",
              "Institution Reports & Class-Wise Charts",
            )}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              "আর্থিক সারসংক্ষেপ, আয়-খরচ নিট হিসাব, বকেয়া তালিকা, ভর্তি ও ফি চার্ট এবং এক-ক্লিকে PDF এক্সপোর্ট।",
              "Accounting overview, monthly net report, defaulter list, class-wise admission & fee charts, student rosters, and one-click PDF export.",
            )}
          </p>
        </div>
        <Link
          href={
            user?.role === "MANAGER"
              ? "/dashboard/manager/income"
              : "/dashboard/admin/income"
          }
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border bg-background px-3.5 text-sm font-medium hover:bg-muted sm:self-auto"
        >
          <TrendingUp className="h-4 w-4 text-emerald-600" />
          {t("আয়ের হিসাব", "Income Hub")}
        </Link>
      </div>

      {/* Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b">
        {(
          [
            {
              id: "overview",
              label: t("সারসংক্ষেপ", "Overview"),
              icon: LayoutDashboard,
            },
            {
              id: "monthly-net",
              label: t("আয় বনাম খরচ (নিট)", "Income vs Expense (Net)"),
              icon: Scale,
            },
            {
              id: "defaulters",
              label: t("বকেয়া তালিকা", "Defaulter List"),
              icon: UserX,
            },
            {
              id: "admissions",
              label: t("ভর্তি চার্ট ও হিসাব", "Admission Chart & Accounting"),
              icon: GraduationCap,
            },
            {
              id: "fees",
              label: t("ফি চার্ট ও হিসাব", "Fee Chart & Accounting"),
              icon: FileSpreadsheet,
            },
            {
              id: "roster",
              label: t("শিক্ষার্থী রোল তালিকা", "Student Roll Roster"),
              icon: Users,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <OverviewTab
          data={overviewQuery.data}
          isLoading={overviewQuery.isLoading}
          isError={overviewQuery.isError}
          error={overviewQuery.error}
          onRetry={() => overviewQuery.refetch()}
        />
      )}

      {/* TAB 1B: MONTHLY NET INCOME VS EXPENSE */}
      {activeTab === "monthly-net" && (
        <MonthlyNetTab schoolId={schoolId} generatedBy={user?.name} />
      )}

      {/* TAB 1C: STUDENT-WISE DEFAULTER LIST */}
      {activeTab === "defaulters" && (
        <DefaultersTab schoolId={schoolId} generatedBy={user?.name} />
      )}

      {/* TAB 2: ADMISSION CHART & ACCOUNTING */}
      {activeTab === "admissions" && (
        <div className="space-y-4">
          <div className="no-print grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
            <select
              value={admClassId}
              onChange={(e) => {
                setAdmClassId(e.target.value);
                setAdmSectionId("");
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
              value={admSectionId}
              onChange={(e) => setAdmSectionId(e.target.value)}
              disabled={!admClassId}
              className="h-9 rounded-md border bg-background px-2.5 text-sm disabled:opacity-50"
            >
              <option value="">{t("সব শাখা", "All Sections")}</option>
              {admSections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <Input
              value={admYear}
              onChange={(e) => setAdmYear(e.target.value)}
              placeholder={t(
                "শিক্ষাবর্ষ (যেমন: 2026)",
                "Academic Year (e.g. 2026)",
              )}
              className="h-9 text-sm"
            />
            <select
              value={admStatus}
              onChange={(e) => setAdmStatus(e.target.value)}
              className="h-9 rounded-md border bg-background px-2.5 text-sm"
            >
              <option value="">
                {t("সব ভর্তি স্ট্যাটাস", "All Admission Status")}
              </option>
              <option value="PENDING">{t("অপেক্ষমাণ", "Pending")}</option>
              <option value="APPROVED">{t("অনুমোদিত", "Approved")}</option>
              <option value="REJECTED">{t("বাতিল", "Rejected")}</option>
            </select>
            <select
              value={admPayStatus}
              onChange={(e) => setAdmPayStatus(e.target.value)}
              className="h-9 rounded-md border bg-background px-2.5 text-sm"
            >
              <option value="">
                {t("সব পেমেন্ট স্ট্যাটাস", "All Payment Status")}
              </option>
              <option value="PAID">{t("পরিশোধিত", "Paid")}</option>
              <option value="PENDING">{t("অপেক্ষমাণ", "Pending")}</option>
              <option value="FAILED">{t("ব্যর্থ", "Failed")}</option>
              <option value="CANCELLED">{t("বাতিল", "Cancelled")}</option>
            </select>
          </div>

          {admissionChartQuery.isLoading ? (
            <LoadingState
              message={t("ভর্তি চার্ট লোড হচ্ছে...", "Loading admission chart...")}
            />
          ) : admissionChartQuery.isError || !admissionChartQuery.data ? (
            <ErrorState
              message={getApiErrorMessage(
                admissionChartQuery.error,
                t("ভর্তি চার্ট লোড করা যায়নি", "Failed to load admission chart"),
              )}
              onRetry={() => admissionChartQuery.refetch()}
            />
          ) : (
            <PrintableReportSheet
              school={admissionChartQuery.data.school}
              title={t(
                "শ্রেণিভিত্তিক ভর্তি চার্ট ও হিসাব শিট",
                "Class-Wise Admission Chart & Accounting Sheet",
              )}
              csvExport={{
                filename: `admission-chart-${sanitizeFilenamePart(selectedAdmClassName || "all")}-${sanitizeFilenamePart(queryAdmYear || "all")}`,
                headers: [
                  t("ক্রমিক", "Serial"),
                  t("আবেদন নং", "Application No"),
                  t("আবেদনকারীর নাম", "Applicant Name"),
                  t("বাংলা নাম", "Bangla Name"),
                  t("অভিভাবকের নাম", "Guardian Name"),
                  t("অভিভাবকের ফোন", "Guardian Phone"),
                  t("শ্রেণি", "Class"),
                  t("শাখা", "Section"),
                  t("শিক্ষাবর্ষ", "Academic Year"),
                  t("ভর্তি ফি (৳)", "Admission Fee (BDT)"),
                  t("পেমেন্ট মাধ্যম", "Payment Method"),
                  "TrxID",
                  t("পেমেন্ট স্ট্যাটাস", "Payment Status"),
                  t("ভর্তি স্ট্যাটাস", "Admission Status"),
                ],
                rows: [
                  ...admissionChartQuery.data.rows.map((r) => [
                    r.serial,
                    r.applicationNo,
                    r.studentName,
                    r.nameBangla,
                    r.guardianName,
                    r.guardianPhone,
                    r.className,
                    r.sectionName,
                    r.academicYear,
                    r.admissionFee,
                    r.paymentMethod,
                    r.trxId,
                    statusLabel(r.paymentStatus),
                    statusLabel(r.admissionStatus),
                  ]),
                  [
                    t("সর্বমোট", "TOTAL"),
                    t(
                      `${admissionChartQuery.data.summary.totalApplicants} জন আবেদনকারী`,
                      `${admissionChartQuery.data.summary.totalApplicants} applicants`,
                    ),
                    `${t("অনুমোদিত", "Approved")}: ${admissionChartQuery.data.summary.approvedCount}`,
                    `${t("অপেক্ষমাণ", "Pending")}: ${admissionChartQuery.data.summary.pendingCount}`,
                    `${t("বাতিল", "Rejected")}: ${admissionChartQuery.data.summary.rejectedCount}`,
                    "",
                    "",
                    "",
                    "",
                    admissionChartQuery.data.summary.totalExpected,
                    `${t("আদায়কৃত", "Collected")}: ${admissionChartQuery.data.summary.totalCollected}`,
                    `${t("বকেয়া", "Pending")}: ${admissionChartQuery.data.summary.totalPending}`,
                    "",
                    "",
                  ],
                ],
              }}
              filterSummary={[
                selectedAdmClassName
                  ? `${t("শ্রেণি", "Class")}: ${selectedAdmClassName}`
                  : `${t("শ্রেণি", "Class")}: ${t("সকল", "All")}`,
                ...(selectedAdmSectionName
                  ? [`${t("শাখা", "Section")}: ${selectedAdmSectionName}`]
                  : []),
                queryAdmYear
                  ? `${t("শিক্ষাবর্ষ", "Year")}: ${queryAdmYear}`
                  : `${t("শিক্ষাবর্ষ", "Year")}: ${t("সকল", "All")}`,
                admStatus
                  ? `${t("স্ট্যাটাস", "Status")}: ${statusLabel(admStatus)}`
                  : `${t("স্ট্যাটাস", "Status")}: ${t("সকল", "All")}`,
                admPayStatus
                  ? `${t("পেমেন্ট", "Payment")}: ${statusLabel(admPayStatus)}`
                  : `${t("পেমেন্ট", "Payment")}: ${t("সকল", "All")}`,
              ]}
              generatedBy={user?.name}
              footerTotals={
                <div className="grid gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
                  <div>
                    <span className="text-muted-foreground">
                      {t("আবেদনকারী", "Applicants")}
                    </span>
                    <p className="text-sm font-bold">
                      {admissionChartQuery.data.summary.totalApplicants}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("অনুমোদিত", "Approved")}
                    </span>
                    <p className="text-sm font-bold text-emerald-700">
                      {admissionChartQuery.data.summary.approvedCount}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("অপেক্ষমাণ", "Pending")}
                    </span>
                    <p className="text-sm font-bold text-amber-700">
                      {admissionChartQuery.data.summary.pendingCount}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("প্রত্যাশিত ফি", "Expected Fee")}
                    </span>
                    <p className="text-sm font-bold">
                      {formatBDT(
                        admissionChartQuery.data.summary.totalExpected,
                      )}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("আদায়কৃত", "Collected")}
                    </span>
                    <p className="text-sm font-bold text-emerald-700">
                      {formatBDT(
                        admissionChartQuery.data.summary.totalCollected,
                      )}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("বকেয়া ফি", "Pending Fee")}
                    </span>
                    <p className="text-sm font-bold text-amber-700">
                      {formatBDT(admissionChartQuery.data.summary.totalPending)}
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
                      <th className="px-3 py-2">{t("আবেদন নং", "App No")}</th>
                      <th className="px-3 py-2">
                        {t("আবেদনকারী", "Applicant")}
                      </th>
                      <th className="px-3 py-2">
                        {t("অভিভাবক ও ফোন", "Guardian & Phone")}
                      </th>
                      <th className="px-3 py-2">{t("শ্রেণি", "Class")}</th>
                      <th className="px-3 py-2 text-right">{t("ফি", "Fee")}</th>
                      <th className="px-3 py-2">
                        {t("মাধ্যম / TrxID", "Method / TrxID")}
                      </th>
                      <th className="px-3 py-2">{t("পেমেন্ট", "Payment")}</th>
                      <th className="px-3 py-2">{t("অবস্থা", "Status")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {admissionChartQuery.data.rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="px-3 py-8 text-center text-muted-foreground"
                        >
                          {t(
                            "এই ফিল্টারে কোনো ভর্তি আবেদন পাওয়া যায়নি।",
                            "No matching admissions found.",
                          )}
                        </td>
                      </tr>
                    ) : (
                      admissionChartQuery.data.rows.map((row) => (
                        <tr key={row.id}>
                          <td className="px-3 py-2">{row.serial}</td>
                          <td className="px-3 py-2 font-mono">
                            {row.applicationNo}
                          </td>
                          <td className="px-3 py-2 font-medium">
                            {row.studentName}
                            {row.nameBangla && (
                              <div className="text-[11px] text-muted-foreground">
                                {row.nameBangla}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <div>{row.guardianName ?? "—"}</div>
                            <div className="font-mono text-[11px] text-muted-foreground">
                              {row.guardianPhone ?? "—"}
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            {row.className}
                            {row.sectionName ? ` (${row.sectionName})` : ""}
                          </td>
                          <td className="px-3 py-2 text-right font-medium">
                            {formatBDT(row.admissionFee)}
                          </td>
                          <td className="px-3 py-2">
                            <div>{row.paymentMethod ?? "—"}</div>
                            {row.trxId && (
                              <div className="font-mono text-[10px]">
                                {row.trxId}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2 font-medium">
                            {statusLabel(row.paymentStatus)}
                          </td>
                          <td className="px-3 py-2 font-medium">
                            {statusLabel(row.admissionStatus)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </PrintableReportSheet>
          )}
        </div>
      )}

      {/* TAB 3: FEE CHART & ACCOUNTING */}
      {activeTab === "fees" && (
        <div className="space-y-4">
          <div className="no-print grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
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
              value={feeClassId}
              onChange={(e) => {
                setFeeClassId(e.target.value);
                setFeeSectionId("");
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
              value={feeSectionId}
              onChange={(e) => setFeeSectionId(e.target.value)}
              disabled={!feeClassId}
              className="h-9 rounded-md border bg-background px-2.5 text-sm disabled:opacity-50"
            >
              <option value="">{t("সব শাখা", "All Sections")}</option>
              {feeSections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <Input
              value={feeYear}
              onChange={(e) => setFeeYear(e.target.value)}
              placeholder={t(
                "শিক্ষাবর্ষ (যেমন: 2026)",
                "Academic Year (e.g. 2026)",
              )}
              className="h-9 text-sm"
            />
            <Input
              type="month"
              value={feeMonth}
              onChange={(e) => setFeeMonth(e.target.value)}
              className="h-9 text-sm"
              title={t("বিল মাস", "Billing Month")}
            />
            <select
              value={feeExamId}
              onChange={(e) => setFeeExamId(e.target.value)}
              className="h-9 rounded-md border bg-background px-2.5 text-sm"
            >
              <option value="">{t("সব পরীক্ষা", "All Exams")}</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
            <select
              value={feeStatus}
              onChange={(e) => setFeeStatus(e.target.value)}
              className="h-9 rounded-md border bg-background px-2.5 text-sm"
            >
              <option value="">{t("সব স্ট্যাটাস", "All Statuses")}</option>
              <option value="PENDING">{t("অপেক্ষমাণ", "Pending")}</option>
              <option value="PARTIAL">{t("আংশিক", "Partial")}</option>
              <option value="OVERDUE">{t("মেয়াদোত্তীর্ণ", "Overdue")}</option>
              <option value="PAID">{t("পরিশোধিত", "Paid")}</option>
              <option value="WAIVED">{t("মওকুফ", "Waived")}</option>
            </select>
          </div>

          {feeChartQuery.isLoading ? (
            <LoadingState
              message={t(
                "ফি হিসাব চার্ট লোড হচ্ছে...",
                "Loading fee accounting chart...",
              )}
            />
          ) : feeChartQuery.isError || !feeChartQuery.data ? (
            <ErrorState
              message={getApiErrorMessage(
                feeChartQuery.error,
                t("ফি চার্ট লোড করা যায়নি", "Failed to load fee chart"),
              )}
              onRetry={() => feeChartQuery.refetch()}
            />
          ) : (
            <PrintableReportSheet
              school={feeChartQuery.data.school}
              title={t(
                `শ্রেণিভিত্তিক ${feeType === "ALL" ? "সকল শিক্ষার্থী ফি" : getFeeTypeLabel(feeType, lang)} হিসাব শিট`,
                `Class-Wise ${feeType === "ALL" ? "All Student Fees" : getFeeTypeLabel(feeType, lang)} Accounting Sheet`,
              )}
              csvExport={{
                filename: `fee-chart-${sanitizeFilenamePart(feeType)}-${sanitizeFilenamePart(selectedFeeClassName || "all")}`,
                headers: [
                  t("ক্রমিক", "Serial"),
                  t("রোল", "Roll"),
                  t("শিক্ষার্থী আইডি", "Student ID"),
                  t("শিক্ষার্থীর নাম", "Student Name"),
                  t("শ্রেণি", "Class"),
                  t("শাখা", "Section"),
                  t("শিক্ষাবর্ষ", "Academic Year"),
                  t("ফির ধরন", "Fee Type"),
                  t("শিরোনাম", "Title"),
                  t("বিল মাস", "Billing Month"),
                  t("পরীক্ষা", "Exam"),
                  t("ধার্যকৃত (৳)", "Billed (BDT)"),
                  t("পরিশোধিত (৳)", "Paid (BDT)"),
                  t("বকেয়া (৳)", "Due (BDT)"),
                  t("অবস্থা", "Status"),
                ],
                rows: [
                  ...feeChartQuery.data.rows.map((r) => [
                    r.serial,
                    r.rollNumber,
                    r.studentCode,
                    r.studentName,
                    r.className,
                    r.sectionName,
                    r.academicYear,
                    getFeeTypeLabel(r.feeType, lang),
                    r.title,
                    r.billingMonth,
                    r.examName,
                    r.billed,
                    r.paid,
                    r.due,
                    statusLabel(r.status),
                  ]),
                  [
                    t("সর্বমোট", "TOTAL"),
                    "",
                    "",
                    t(
                      `${feeChartQuery.data.summary.totalInvoices}টি ইনভয়েস`,
                      `${feeChartQuery.data.summary.totalInvoices} invoices`,
                    ),
                    "",
                    "",
                    "",
                    "",
                    "",
                    "",
                    `${t("মওকুফ", "Waived")}: ${feeChartQuery.data.summary.totalWaived}`,
                    feeChartQuery.data.summary.totalBilled,
                    feeChartQuery.data.summary.totalCollected,
                    feeChartQuery.data.summary.totalDue,
                    "",
                  ],
                ],
              }}
              filterSummary={[
                `${t("ফির ধরন", "Fee Type")}: ${feeType === "ALL" ? t("সকল", "All") : getFeeTypeLabel(feeType, lang)}`,
                selectedFeeClassName
                  ? `${t("শ্রেণি", "Class")}: ${selectedFeeClassName}`
                  : `${t("শ্রেণি", "Class")}: ${t("সকল", "All")}`,
                ...(selectedFeeSectionName
                  ? [`${t("শাখা", "Section")}: ${selectedFeeSectionName}`]
                  : []),
                queryFeeYear
                  ? `${t("শিক্ষাবর্ষ", "Year")}: ${queryFeeYear}`
                  : `${t("শিক্ষাবর্ষ", "Year")}: ${t("সকল", "All")}`,
                ...(feeMonth ? [`${t("মাস", "Month")}: ${feeMonth}`] : []),
                ...(selectedFeeExamName
                  ? [`${t("পরীক্ষা", "Exam")}: ${selectedFeeExamName}`]
                  : []),
                ...(feeStatus
                  ? [`${t("স্ট্যাটাস", "Status")}: ${statusLabel(feeStatus)}`]
                  : []),
              ]}
              generatedBy={user?.name}
              footerTotals={
                <div className="space-y-3">
                  <div className="grid gap-3 text-xs sm:grid-cols-5">
                    <div>
                      <span className="text-muted-foreground">
                        {t("ইনভয়েস", "Invoices")}
                      </span>
                      <p className="text-sm font-bold">
                        {feeChartQuery.data.summary.totalInvoices}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">
                        {feeChartQuery.data.summary.totalWaived > 0
                          ? t(
                              "মোট ধার্যকৃত (মওকুফ বাদে)",
                              "Total Billed (excl. waived)",
                            )
                          : t("মোট ধার্যকৃত", "Total Billed")}
                      </span>
                      <p className="text-sm font-bold">
                        {formatBDT(feeChartQuery.data.summary.totalBilled)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">
                        {t("আদায়কৃত", "Collected")}
                      </span>
                      <p className="text-sm font-bold text-emerald-700">
                        {formatBDT(feeChartQuery.data.summary.totalCollected)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">
                        {t("বকেয়া", "Due")}
                      </span>
                      <p className="text-sm font-bold text-amber-700">
                        {formatBDT(feeChartQuery.data.summary.totalDue)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">
                        {t("মওকুফ", "Waived")}
                      </span>
                      <p className="text-sm font-bold text-slate-600">
                        {formatBDT(feeChartQuery.data.summary.totalWaived)}
                      </p>
                    </div>
                  </div>
                  {feeChartQuery.data.summary.byFeeType.length > 1 && (
                    <div className="flex flex-wrap gap-2 border-t pt-2 text-[11px]">
                      {feeChartQuery.data.summary.byFeeType.map((b) => (
                        <span
                          key={b.feeType}
                          className="rounded border bg-background px-2 py-0.5"
                        >
                          <strong>{getFeeTypeLabel(b.feeType, lang)}</strong>:{" "}
                          {t("ধার্য", "Billed")} {formatBDT(b.billed)} ·{" "}
                          {t("আদায়", "Paid")} {formatBDT(b.collected)} ·{" "}
                          {t("বকেয়া", "Due")} {formatBDT(b.due)}
                        </span>
                      ))}
                    </div>
                  )}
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
                        {t("শ্রেণি / শাখা", "Class / Sec")}
                      </th>
                      <th className="px-3 py-2">
                        {t("ফির ধরন ও শিরোনাম", "Fee Type & Title")}
                      </th>
                      <th className="px-3 py-2 text-right">
                        {t("ধার্যকৃত", "Billed")}
                      </th>
                      <th className="px-3 py-2 text-right">
                        {t("পরিশোধিত", "Paid")}
                      </th>
                      <th className="px-3 py-2 text-right">
                        {t("বকেয়া", "Due")}
                      </th>
                      <th className="px-3 py-2">{t("অবস্থা", "Status")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {feeChartQuery.data.rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="px-3 py-8 text-center text-muted-foreground"
                        >
                          {t(
                            "এই ফিল্টারে কোনো ফি ইনভয়েস পাওয়া যায়নি।",
                            "No matching fee invoices found.",
                          )}
                        </td>
                      </tr>
                    ) : (
                      feeChartQuery.data.rows.map((row) => (
                        <tr key={row.id}>
                          <td className="px-3 py-2">{row.serial}</td>
                          <td className="px-3 py-2 font-mono">
                            {row.rollNumber ?? "—"}
                          </td>
                          <td className="px-3 py-2 font-medium">
                            {row.studentName}
                            <div className="font-mono text-[10px] text-muted-foreground">
                              {row.studentCode}
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            {row.className}
                            {row.sectionName ? ` (${row.sectionName})` : ""}
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-medium">{row.title}</div>
                            <div className="text-[10px] text-muted-foreground">
                              {getFeeTypeLabel(row.feeType, lang)}
                              {row.billingMonth ? ` • ${row.billingMonth}` : ""}
                              {row.examName ? ` • ${row.examName}` : ""}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right">
                            {formatBDT(row.billed)}
                          </td>
                          <td className="px-3 py-2 text-right text-emerald-700">
                            {formatBDT(row.paid)}
                            {(row.waived ?? 0) > 0 && (
                              <div className="text-[10px] text-slate-600">
                                {t("মওকুফ", "Waived")}:{" "}
                                {formatBDT(row.waived ?? 0)}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right text-amber-700">
                            {formatBDT(row.due)}
                          </td>
                          <td className="px-3 py-2 font-medium">
                            {statusLabel(row.status)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </PrintableReportSheet>
          )}
        </div>
      )}

      {/* TAB 4: STUDENT ROLL ROSTER CHART */}
      {activeTab === "roster" && (
        <div className="space-y-4">
          <div className="no-print grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={rosterClassId}
              onChange={(e) => {
                setRosterClassId(e.target.value);
                setRosterSectionId("");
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
              value={rosterSectionId}
              onChange={(e) => setRosterSectionId(e.target.value)}
              disabled={!rosterClassId}
              className="h-9 rounded-md border bg-background px-2.5 text-sm disabled:opacity-50"
            >
              <option value="">{t("সব শাখা", "All Sections")}</option>
              {rosterSections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <Input
              value={rosterYear}
              onChange={(e) => setRosterYear(e.target.value)}
              placeholder={t(
                "শিক্ষাবর্ষ (যেমন: 2026)",
                "Academic Year (e.g. 2026)",
              )}
              className="h-9 text-sm"
            />
            <select
              value={rosterStatus}
              onChange={(e) => setRosterStatus(e.target.value)}
              className="h-9 rounded-md border bg-background px-2.5 text-sm"
            >
              <option value="">{t("সব স্ট্যাটাস", "All Statuses")}</option>
              <option value="ACTIVE">{t("সক্রিয়", "Active")}</option>
              <option value="COMPLETED">{t("সম্পন্ন", "Completed")}</option>
              <option value="TRANSFERRED">{t("বদলি", "Transferred")}</option>
              <option value="DROPPED">{t("ঝরে পড়া", "Dropped")}</option>
            </select>
          </div>

          {rosterChartQuery.isLoading ? (
            <LoadingState
              message={t(
                "শিক্ষার্থী রোল রোস্টার লোড হচ্ছে...",
                "Loading student roster...",
              )}
            />
          ) : rosterChartQuery.isError || !rosterChartQuery.data ? (
            <ErrorState
              message={getApiErrorMessage(
                rosterChartQuery.error,
                t("শিক্ষার্থী রোস্টার লোড করা যায়নি", "Failed to load student roster"),
              )}
              onRetry={() => rosterChartQuery.refetch()}
            />
          ) : (
            <PrintableReportSheet
              school={rosterChartQuery.data.school}
              title={t(
                "শ্রেণিভিত্তিক শিক্ষার্থী রোল ও রোস্টার চার্ট",
                "Class-Wise Student Roll / Roster Chart",
              )}
              csvExport={{
                filename: `student-roster-${sanitizeFilenamePart(selectedRosterClassName || "all")}-${sanitizeFilenamePart(queryRosterYear || "all")}`,
                headers: [
                  t("ক্রমিক", "Serial"),
                  t("রোল", "Roll"),
                  t("শিক্ষার্থী আইডি", "Student ID"),
                  t("শিক্ষার্থীর নাম", "Student Name"),
                  t("বাংলা নাম", "Bangla Name"),
                  t("শ্রেণি", "Class"),
                  t("শাখা", "Section"),
                  t("শিক্ষাবর্ষ", "Academic Year"),
                  t("আবাসিক ধরন", "Residential Type"),
                  t("অভিভাবকের নাম", "Guardian Name"),
                  t("অভিভাবকের ফোন", "Guardian Phone"),
                  t("অবস্থা", "Status"),
                ],
                rows: [
                  ...rosterChartQuery.data.rows.map((r) => [
                    r.serial,
                    r.rollNumber,
                    r.studentId,
                    r.studentName,
                    r.nameBangla,
                    r.className,
                    r.sectionName,
                    r.academicYear,
                    statusLabel(r.residentialType),
                    r.guardianName,
                    r.guardianPhone,
                    statusLabel(r.status),
                  ]),
                  [
                    t("সর্বমোট", "TOTAL"),
                    "",
                    t(
                      `${rosterChartQuery.data.summary.totalStudents} জন শিক্ষার্থী`,
                      `${rosterChartQuery.data.summary.totalStudents} students`,
                    ),
                    `${t("সক্রিয়", "Active")}: ${rosterChartQuery.data.summary.activeCount}`,
                    `${t("আবাসিক", "Residential")}: ${rosterChartQuery.data.summary.residentialCount}`,
                    `${t("অনাবাসিক", "Non-Residential")}: ${rosterChartQuery.data.summary.nonResidentialCount}`,
                    `${t("ডে-কেয়ার", "Day-Care")}: ${rosterChartQuery.data.summary.dayCareCount}`,
                    "",
                    "",
                    "",
                    "",
                    "",
                  ],
                ],
              }}
              filterSummary={[
                selectedRosterClassName
                  ? `${t("শ্রেণি", "Class")}: ${selectedRosterClassName}`
                  : `${t("শ্রেণি", "Class")}: ${t("সকল", "All")}`,
                ...(selectedRosterSectionName
                  ? [`${t("শাখা", "Section")}: ${selectedRosterSectionName}`]
                  : []),
                queryRosterYear
                  ? `${t("শিক্ষাবর্ষ", "Year")}: ${queryRosterYear}`
                  : `${t("শিক্ষাবর্ষ", "Year")}: ${t("সকল", "All")}`,
                rosterStatus
                  ? `${t("স্ট্যাটাস", "Status")}: ${statusLabel(rosterStatus)}`
                  : `${t("স্ট্যাটাস", "Status")}: ${t("সকল", "All")}`,
              ]}
              generatedBy={user?.name}
              footerTotals={
                <div className="grid gap-3 text-xs sm:grid-cols-5 lg:grid-cols-6">
                  <div>
                    <span className="text-muted-foreground">
                      {t("মোট শিক্ষার্থী", "Total Students")}
                    </span>
                    <p className="text-sm font-bold">
                      {rosterChartQuery.data.summary.totalStudents}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("সক্রিয়", "Active")}
                    </span>
                    <p className="text-sm font-bold text-emerald-700">
                      {rosterChartQuery.data.summary.activeCount}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("আবাসিক", "Residential")}
                    </span>
                    <p className="text-sm font-bold">
                      {rosterChartQuery.data.summary.residentialCount}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("অনাবাসিক", "Non-Residential")}
                    </span>
                    <p className="text-sm font-bold">
                      {rosterChartQuery.data.summary.nonResidentialCount}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      {t("ডে-কেয়ার", "Day-Care")}
                    </span>
                    <p className="text-sm font-bold">
                      {rosterChartQuery.data.summary.dayCareCount}
                    </p>
                  </div>
                  {(rosterChartQuery.data.summary.transferredCount ?? 0) >
                    0 && (
                    <div>
                      <span className="text-muted-foreground">
                        {t("বদলি", "Transferred")}
                      </span>
                      <p className="text-sm font-bold text-amber-700">
                        {rosterChartQuery.data.summary.transferredCount}
                      </p>
                    </div>
                  )}
                </div>
              }
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b bg-muted/40 uppercase text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">{t("রোল", "Roll")}</th>
                      <th className="px-3 py-2">
                        {t("শিক্ষার্থী আইডি", "Student ID")}
                      </th>
                      <th className="px-3 py-2">
                        {t("শিক্ষার্থীর নাম", "Student Name")}
                      </th>
                      <th className="px-3 py-2">
                        {t("শ্রেণি / শাখা", "Class / Sec")}
                      </th>
                      <th className="px-3 py-2">
                        {t("অভিভাবক ও ফোন", "Guardian & Phone")}
                      </th>
                      <th className="px-3 py-2">{t("অবস্থা", "Status")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rosterChartQuery.data.rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-3 py-8 text-center text-muted-foreground"
                        >
                          {t(
                            "নির্বাচিত ফিল্টারে কোনো নিবন্ধিত শিক্ষার্থী পাওয়া যায়নি।",
                            "No enrolled students found for the selected filter.",
                          )}
                        </td>
                      </tr>
                    ) : (
                      rosterChartQuery.data.rows.map((row) => (
                        <tr key={row.enrollmentId}>
                          <td className="px-3 py-2">{row.serial}</td>
                          <td className="px-3 py-2 font-mono font-semibold">
                            {row.rollNumber ?? "—"}
                          </td>
                          <td className="px-3 py-2 font-mono">
                            {row.studentId}
                          </td>
                          <td className="px-3 py-2 font-medium">
                            {row.studentName}
                            {row.nameBangla && (
                              <div className="text-[11px] text-muted-foreground">
                                {row.nameBangla}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            {row.className}
                            {row.sectionName ? ` (${row.sectionName})` : ""}
                          </td>
                          <td className="px-3 py-2">
                            <div>{row.guardianName ?? "—"}</div>
                            <div className="font-mono text-[11px] text-muted-foreground">
                              {row.guardianPhone ?? "—"}
                            </div>
                          </td>
                          <td className="px-3 py-2 font-medium">
                            {statusLabel(row.status)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </PrintableReportSheet>
          )}
        </div>
      )}
    </div>
  );
}

export function SchoolReportsWorkspace() {
  const { t } = useLanguage();
  return (
    <Suspense
      fallback={
        <LoadingState
          message={t(
            "প্রতিষ্ঠানের রিপোর্ট লোড হচ্ছে...",
            "Loading institution reports...",
          )}
        />
      }
    >
      <SchoolReportsWorkspaceInner />
    </Suspense>
  );
}

function OverviewTab({
  data,
  isLoading,
  isError,
  error,
  onRetry,
}: {
  data: ReturnType<typeof useSchoolReportOverview>["data"];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const { lang, t } = useLanguage();

  if (isLoading)
    return (
      <LoadingState
        message={t(
          "প্রতিষ্ঠানের রিপোর্ট লোড হচ্ছে...",
          "Loading institution reports...",
        )}
      />
    );
  if (isError || !data) {
    return (
      <ErrorState
        message={getApiErrorMessage(
          error,
          t(
            "প্রতিষ্ঠানের রিপোর্ট লোড করা যায়নি",
            "Failed to load institution reports",
          ),
        )}
        onRetry={onRetry}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Fee Collection */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          <Wallet className="h-4 w-4 text-primary" />
          {t(
            "ফি আদায় ও বকেয়া (সমন্বিত খাতা)",
            "Fee Collection & Dues (Unified Ledger)",
          )}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label={t("মোট ধার্যকৃত", "Total Billed")}
            value={formatBDT(data.fees.totalBilled)}
          />
          <StatCard
            label={t("মোট আদায়কৃত", "Total Collected")}
            value={formatBDT(data.fees.totalCollected)}
            sub={t(
              `${data.fees.paidCount} পরিশোধিত • ${data.fees.partialCount} আংশিক`,
              `${data.fees.paidCount} paid • ${data.fees.partialCount} partial`,
            )}
          />
          <StatCard
            label={t("মোট বকেয়া", "Outstanding Dues")}
            value={formatBDT(data.fees.totalDue)}
            sub={t(
              `${data.fees.unpaidCount}টি অপরিশোধিত ইনভয়েস`,
              `${data.fees.unpaidCount} unpaid invoices`,
            )}
          />
          <StatCard
            label={t("অপেক্ষমাণ TrxID যাচাই", "Pending TrxID Verifications")}
            value={String(data.fees.pendingVerifications)}
            sub={t("স্টাফ পর্যালোচনার অপেক্ষায়", "Awaiting staff review")}
          />
        </div>

        {data.fees.byFeeType && data.fees.byFeeType.length > 0 && (
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-muted/40 uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">{t("ফির খাত", "Fee Category")}</th>
                  <th className="px-4 py-2.5 text-right">
                    {t("ইনভয়েস", "Invoices")}
                  </th>
                  <th className="px-4 py-2.5 text-right">
                    {t("ধার্যকৃত", "Billed")}
                  </th>
                  <th className="px-4 py-2.5 text-right">
                    {t("আদায়কৃত", "Collected")}
                  </th>
                  <th className="px-4 py-2.5 text-right">{t("বকেয়া", "Due")}</th>
                  <th className="px-4 py-2.5 text-right">
                    {t("মওকুফ", "Waived")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.fees.byFeeType.map((bucket) => (
                  <tr key={bucket.feeType}>
                    <td className="px-4 py-2.5 font-medium">
                      {getFeeTypeLabel(bucket.feeType, lang)}
                    </td>
                    <td className="px-4 py-2.5 text-right">{bucket.count}</td>
                    <td className="px-4 py-2.5 text-right">
                      {formatBDT(bucket.billed)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-emerald-700">
                      {formatBDT(bucket.collected)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-amber-700">
                      {formatBDT(bucket.due)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-muted-foreground">
                      {formatBDT(bucket.waived)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Admissions Pipeline & Revenue */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          <GraduationCap className="h-4 w-4 text-primary" />
          {t("ভর্তি কার্যক্রম ও আয়", "Admissions Pipeline & Revenue")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label={t("ভর্তি আবেদন", "Applications")}
            value={String(data.admissions.total)}
            sub={t(
              `${data.admissions.pending} অপেক্ষমাণ • ${data.admissions.approved} অনুমোদিত • ${data.admissions.rejected} বাতিল`,
              `${data.admissions.pending} pending • ${data.admissions.approved} approved • ${data.admissions.rejected} rejected`,
            )}
          />
          <StatCard
            label={t("প্রত্যাশিত ভর্তি ফি", "Expected Admission Fee")}
            value={formatBDT(data.admissions.totalExpected ?? 0)}
          />
          <StatCard
            label={t("আদায়কৃত ভর্তি ফি", "Admission Fee Collected")}
            value={formatBDT(data.admissions.collectedVerified ?? 0)}
            sub={
              (data.admissions.unlinkedCollected ?? 0) > 0
                ? t(
                    `${formatBDT(data.admissions.unlinkedCollected ?? 0)} অনুমোদন সিঙ্কের অপেক্ষায়`,
                    `${formatBDT(data.admissions.unlinkedCollected ?? 0)} awaiting approval sync`,
                  )
                : t("সবগুলো ফি খাতায় যুক্ত", "All synced to fee ledger")
            }
          />
          <StatCard
            label={t("বকেয়া ভর্তি ফি", "Admission Fee Pending")}
            value={formatBDT(data.admissions.pendingPayment ?? 0)}
          />
        </div>
      </section>

      {/* Payroll */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          <Users className="h-4 w-4 text-primary" />
          {t("শিক্ষক বেতন সারসংক্ষেপ", "Teacher Payroll Summary")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label={t("মোট ধার্যকৃত বেতন", "Total Gross Payroll")}
            value={formatBDT(data.payroll.totalGross)}
            sub={t(
              `${data.payroll.totalRecords}টি বেতন রেকর্ড`,
              `${data.payroll.totalRecords} salary records`,
            )}
          />
          <StatCard
            label={t("মোট পরিশোধিত", "Total Disbursed")}
            value={formatBDT(data.payroll.totalPaid)}
            sub={t(
              `${data.payroll.paidCount}টি পরিশোধিত`,
              `${data.payroll.paidCount} paid`,
            )}
          />
          <StatCard
            label={t("পরিশোধের অপেক্ষায়", "Pending Disbursement")}
            value={formatBDT(data.payroll.totalPending)}
            sub={t(
              `${data.payroll.unpaidCount}টি অপরিশোধিত`,
              `${data.payroll.unpaidCount} unpaid`,
            )}
          />
        </div>
      </section>

      {/* Academics & Attendance */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          <BookOpen className="h-4 w-4 text-primary" />
          {t("একাডেমিক ও ৩০ দিনের হাজিরা", "Academics & 30-Day Attendance")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label={t("সক্রিয় শিক্ষার্থী", "Active Students")}
            value={String(data.academics.activeStudents)}
            sub={t(
              `${data.academics.activeClasses}টি সক্রিয় শ্রেণি`,
              `${data.academics.activeClasses} active classes`,
            )}
          />
          <StatCard
            label={t("সক্রিয় শিক্ষক", "Active Teachers")}
            value={String(data.academics.activeTeachers)}
          />
          <StatCard
            label={t("৩০ দিনের হাজিরার হার", "30-Day Attendance Rate")}
            value={`${data.academics.attendanceRate30d}%`}
            sub={t(
              `${data.academics.presentAttendance30d} / ${data.academics.totalAttendance30d} উপস্থিত`,
              `${data.academics.presentAttendance30d} / ${data.academics.totalAttendance30d} present`,
            )}
          />
          <StatCard
            label={t("পরীক্ষা ও ফলাফল", "Exams & Results")}
            value={String(data.academics.totalExams)}
            sub={t(
              `${data.academics.totalResults}টি ফলাফল এন্ট্রি`,
              `${data.academics.totalResults} result entries`,
            )}
          />
        </div>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between text-xs font-medium uppercase text-muted-foreground">
        <span>{label}</span>
        <ClipboardCheck className="h-4 w-4 text-muted-foreground/60" />
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

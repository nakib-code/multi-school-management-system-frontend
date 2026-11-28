"use client";

import {
  Copy,
  Eye,
  FileDown,
  GraduationCap,
  LockKeyhole,
  Search,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/modals/modal";
import {
  type GuardianCredentialsData,
  GuardianCredentialsModal,
} from "@/components/school-modules/guardian-credentials-modal";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useClasses, useSections } from "@/features/admin/classes/hooks";
import type {
  AcademicGroup,
  HefzWing,
  ResidentialType,
} from "@/features/admissions/types";
import {
  type ResetStudentPasswordResponse,
  useActivateStudent,
  useCreateStudent,
  useDeactivateStudent,
  useResetStudentPassword,
  useStudents,
} from "@/features/students/hooks";
import type {
  DiscountMode,
  StudentConcessionType,
} from "@/features/students/types";
import { useTeachers } from "@/features/teachers/hooks";
import { useDebounce } from "@/hooks/use-debounce";
import { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { useLanguage } from "@/providers/language-provider";

const CONCESSION_SHORT: Record<
  StudentConcessionType,
  { bn: string; en: string }
> = {
  ORPHAN: { bn: "এতিম", en: "Orphan" },
  LILLAH: { bn: "লিল্লাহ", en: "Lillah" },
  SIBLING: { bn: "ভাই-বোন", en: "Sibling" },
  SCHOLARSHIP: { bn: "বৃত্তি", en: "Scholarship" },
  CUSTOM: { bn: "বিশেষ ছাড়", en: "Custom" },
};

const isSeniorClass = (name?: string, code?: string) => {
  const text = `${name ?? ""} ${code ?? ""}`.toLowerCase();
  return /\b(9|10|nine|ten|ssc|dakhil)\b/.test(text);
};

export function StudentsWorkspace() {
  const { user } = useAuth();
  const { t, isBn } = useLanguage();
  const schoolId = user?.schoolId ?? 0;
  const isAdmin = user?.role === "ADMIN";
  const canAdmit = user?.role === "ADMIN" || user?.role === "MANAGER";
  const profileBasePath =
    user?.role === "TEACHER"
      ? "/dashboard/teacher/students"
      : user?.role === "MANAGER"
        ? "/dashboard/manager/students"
        : "/dashboard/admin/students";

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [quickAdmitOpen, setQuickAdmitOpen] = useState(false);
  const [guardianCredentials, setGuardianCredentials] =
    useState<GuardianCredentialsData | null>(null);
  const [resetTarget, setResetTarget] = useState<{
    id: number;
    name: string;
    studentId: string;
  } | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState("");
  const [resetResult, setResetResult] =
    useState<ResetStudentPasswordResponse | null>(null);
  const [admitForm, setAdmitForm] = useState({
    academicYear: String(new Date().getFullYear()),
    classId: "",
    sectionId: "",
    shift: "MORNING" as "MORNING" | "DAY" | "EVENING",
    residentialType: "NON_RESIDENTIAL" as ResidentialType,
    studentName: "",
    dateOfBirth: "",
    gender: "MALE" as "MALE" | "FEMALE" | "OTHER",
    guardianName: "",
    guardianPhone: "",
    guardianRelation: "FATHER",
    guardianEmail: "",
    academicGroup: "" as "" | AcademicGroup,
    quranWing: "" as "" | HefzWing,
    ustadId: "",
    rollNumber: "",
    concessionType: "" as "" | StudentConcessionType,
    concessionMode: "PERCENTAGE" as DiscountMode,
    concessionValue: "",
    concessionReason: "",
  });

  const { data, isLoading, isError, error, refetch } = useStudents(schoolId, {
    page,
    limit: 15,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const { data: classes = [] } = useClasses(canAdmit ? schoolId : 0);
  const { data: sections = [] } = useSections(canAdmit ? schoolId : 0);
  const { data: teachers = [] } = useTeachers(canAdmit ? schoolId : 0);

  const createMutation = useCreateStudent(schoolId);
  const deactivateMutation = useDeactivateStudent(schoolId);
  const activateMutation = useActivateStudent(schoolId);
  const resetPasswordMutation = useResetStudentPassword(schoolId);

  const selectedClass = classes.find((c) => c.id === Number(admitForm.classId));
  const filteredSections = sections.filter(
    (sec) => admitForm.classId && sec.classId === Number(admitForm.classId),
  );
  const showAcademicGroup = isSeniorClass(
    selectedClass?.name,
    selectedClass?.code,
  );

  const handleQuickAdmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await createMutation.mutateAsync({
        academicYear: admitForm.academicYear.trim(),
        classId: Number(admitForm.classId),
        ...(admitForm.sectionId
          ? { sectionId: Number(admitForm.sectionId) }
          : {}),
        shift: admitForm.shift,
        residentialType: admitForm.residentialType,
        studentName: admitForm.studentName.trim(),
        dateOfBirth: admitForm.dateOfBirth,
        gender: admitForm.gender,
        guardianName: admitForm.guardianName.trim(),
        guardianPhone: admitForm.guardianPhone.trim(),
        guardianRelation: admitForm.guardianRelation,
        ...(admitForm.guardianEmail.trim()
          ? { guardianEmail: admitForm.guardianEmail.trim() }
          : {}),
        ...(showAcademicGroup && admitForm.academicGroup
          ? { academicGroup: admitForm.academicGroup }
          : {}),
        ...(admitForm.quranWing ? { quranWing: admitForm.quranWing } : {}),
        ...(admitForm.quranWing && admitForm.ustadId
          ? { ustadId: Number(admitForm.ustadId) }
          : {}),
        ...(admitForm.rollNumber
          ? { rollNumber: Number(admitForm.rollNumber) }
          : {}),
        ...(isAdmin && admitForm.concessionType
          ? {
              concessionType: admitForm.concessionType,
              concessionMode: admitForm.concessionMode,
              ...(admitForm.concessionValue.trim() !== ""
                ? { concessionValue: Number(admitForm.concessionValue) }
                : {}),
              ...(admitForm.concessionReason.trim()
                ? { concessionReason: admitForm.concessionReason.trim() }
                : {}),
            }
          : {}),
      });

      const guardianPassword =
        res.guardian?.temporaryPassword ?? res.guardian?.defaultPassword;
      if (res.guardian?.isExistingGuardian) {
        toast.info(
          t(
            `বিদ্যমান অভিভাবক ${res.guardian.name} (${res.guardian.phone})-এর সাথে সংযুক্ত হয়েছে`,
            `Linked to existing guardian ${res.guardian.name} (${res.guardian.phone})`,
          ),
        );
      } else if (res.guardian && guardianPassword) {
        setGuardianCredentials({
          name: res.guardian.name,
          phone: res.guardian.phone,
          temporaryPassword: guardianPassword,
          studentName: admitForm.studentName.trim(),
        });
      }

      setQuickAdmitOpen(false);
      setAdmitForm((prev) => ({
        ...prev,
        studentName: "",
        dateOfBirth: "",
        guardianName: "",
        guardianPhone: "",
        guardianEmail: "",
        academicGroup: "",
        quranWing: "",
        ustadId: "",
        rollNumber: "",
        concessionType: "",
        concessionMode: "PERCENTAGE",
        concessionValue: "",
        concessionReason: "",
      }));
    } catch {
      // Handled via mutation toast
    }
  };

  const handleResetStudentPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    try {
      const res = await resetPasswordMutation.mutateAsync({
        studentId: resetTarget.id,
        ...(resetPasswordVal.trim()
          ? { newPassword: resetPasswordVal.trim() }
          : {}),
      });
      setResetTarget(null);
      setResetPasswordVal("");
      setResetResult(res);
    } catch {
      // Handled via mutation toast
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t(`${label} কপি হয়েছে`, `${label} copied`));
    } catch {
      toast.error(t("ক্লিপবোর্ডে কপি করা যায়নি", "Could not copy to clipboard"));
    }
  };

  if (isLoading)
    return (
      <LoadingState
        message={t("শিক্ষার্থীদের তালিকা লোড হচ্ছে...", "Loading students...")}
      />
    );
  if (isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(
          error,
          t("শিক্ষার্থী তালিকা লোড করা যায়নি", "Failed to load students"),
        )}
        onRetry={() => refetch()}
      />
    );
  }

  const students = data?.students ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {t("শিক্ষার্থী তালিকা", "Students")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              `প্রতিষ্ঠানে ভর্তি সক্রিয় শিক্ষার্থী (মোট ${pagination?.total ?? students.length} জন)।`,
              `Active students enrolled in your institution (${pagination?.total ?? students.length} total).`,
            )}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t(
                "নাম, আইডি বা ফোন খুঁজুন...",
                "Search name, ID, phone...",
              )}
              className="h-10 rounded-[11px] pl-9 sm:h-9"
            />
          </div>

          {canAdmit && (
            <>
              <Link
                href={`${user?.role === "MANAGER" ? "/dashboard/manager/reports" : "/dashboard/admin/reports"}?tab=roster`}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[11px] border bg-background px-3.5 text-sm font-medium hover:bg-muted sm:min-h-0 sm:h-9"
              >
                <FileDown className="h-4 w-4 text-primary" />
                {t("তালিকা / PDF", "Roster / PDF")}
              </Link>
              <Button
                onClick={() => setQuickAdmitOpen(true)}
                className="min-h-[44px] w-full gap-1.5 rounded-[11px] sm:min-h-0 sm:w-auto"
              >
                <UserPlus className="h-4 w-4" />
                {t("দ্রুত ভর্তি", "Quick Admit Student")}
              </Button>
            </>
          )}
        </div>
      </div>

      {students.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title={t("কোনো শিক্ষার্থী পাওয়া যায়নি", "No students found")}
          description={t(
            "তাৎক্ষণিক সরাসরি ভর্তির জন্য 'দ্রুত ভর্তি' ব্যবহার করুন অথবা অনলাইন ভর্তি আবেদন অনুমোদন করুন।",
            "Use Quick Admit Student for instant walk-in onboarding, or approve online admissions.",
          )}
        />
      ) : (
        <>
          {/* Mobile Student Cards */}
          <div className="space-y-2.5 md:hidden">
            {students.map((s) => {
              const activeEnroll = s.enrollments?.[0];
              const primaryGuardian =
                s.guardians?.find((g) => g.isPrimary)?.guardian ??
                s.guardians?.[0]?.guardian;

              return (
                <div key={s.id} className="mobile-card space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`${profileBasePath}/${s.id}`}
                        className="block truncate text-sm font-semibold text-primary hover:underline"
                      >
                        {s.firstName} {s.lastName ?? ""}
                      </Link>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {s.studentId}
                      </p>
                      {s.concessionType && (
                        <span className="mt-1 inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                          {isBn
                            ? CONCESSION_SHORT[s.concessionType].bn
                            : CONCESSION_SHORT[s.concessionType].en}
                          {s.concessionValue != null &&
                          Number(s.concessionValue) > 0
                            ? s.concessionMode === "FIXED"
                              ? ` · ৳${Number(s.concessionValue)}`
                              : ` · ${Number(s.concessionValue)}%`
                            : ""}
                        </span>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        s.isActive
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-slate-100 text-slate-600"
                      }`}
                    >
                      {s.isActive
                        ? t("সক্রিয়", "ACTIVE")
                        : t("নিষ্ক্রিয়", "INACTIVE")}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div>
                      <span className="block text-[10px] uppercase">
                        {t("শ্রেণি", "Class")}
                      </span>
                      <span className="font-medium text-foreground">
                        {activeEnroll?.class?.name ??
                          t("নির্ধারিত নয়", "Unassigned")}
                        {activeEnroll?.section
                          ? ` • ${activeEnroll.section.name}`
                          : ""}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase">
                        {t("অভিভাবক", "Guardian")}
                      </span>
                      <span className="font-medium text-foreground">
                        {primaryGuardian?.user.phone ??
                          s.phone ??
                          s.user?.phone ??
                          "—"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t pt-2.5">
                    <Link
                      href={`${profileBasePath}/${s.id}`}
                      className="flex-1"
                    >
                      <Button
                        size="sm"
                        variant="outline"
                        className="min-h-[40px] w-full gap-1 rounded-[11px]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {t("প্রোফাইল", "Open Profile")}
                      </Button>
                    </Link>
                    {isAdmin && s.user && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setResetTarget({
                            id: s.id,
                            name: `${s.firstName} ${s.lastName ?? ""}`.trim(),
                            studentId: s.studentId,
                          })
                        }
                        className="min-h-[40px] gap-1 rounded-[11px]"
                        title={t("পাসওয়ার্ড রিসেট", "Reset Password")}
                      >
                        <LockKeyhole className="h-3.5 w-3.5" />
                        {t("রিসেট", "Reset Password")}
                      </Button>
                    )}
                    {isAdmin &&
                      (s.isActive ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deactivateMutation.mutate(s.id)}
                          disabled={deactivateMutation.isPending}
                          className="min-h-[40px] gap-1 rounded-[11px] text-destructive hover:text-destructive"
                        >
                          <UserX className="h-3.5 w-3.5" />
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => activateMutation.mutate(s.id)}
                          disabled={activateMutation.isPending}
                          className="min-h-[40px] gap-1 rounded-[11px]"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                        </Button>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Students Table */}
          <div className="surface-panel hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">
                    {t("শিক্ষার্থী আইডি", "Student ID")}
                  </th>
                  <th className="px-4 py-3">{t("শিক্ষার্থী", "Student")}</th>
                  <th className="px-4 py-3">
                    {t("শ্রেণি ও ধরন", "Class & Type")}
                  </th>
                  <th className="px-4 py-3">{t("অভিভাবক", "Guardian")}</th>
                  <th className="px-4 py-3">{t("অবস্থা", "Status")}</th>
                  <th className="px-4 py-3 text-right">
                    {t("কার্যক্রম", "Actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {students.map((s) => {
                  const activeEnroll = s.enrollments?.[0];
                  const primaryGuardian =
                    s.guardians?.find((g) => g.isPrimary)?.guardian ??
                    s.guardians?.[0]?.guardian;

                  return (
                    <tr key={s.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        {s.studentId}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`${profileBasePath}/${s.id}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {s.firstName} {s.lastName ?? ""}
                        </Link>
                        {s.nameBangla && (
                          <p className="text-xs text-muted-foreground">
                            {s.nameBangla}
                          </p>
                        )}
                        {s.concessionType && (
                          <span className="mt-1 inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                            {isBn
                              ? CONCESSION_SHORT[s.concessionType].bn
                              : CONCESSION_SHORT[s.concessionType].en}
                            {s.concessionValue != null &&
                            Number(s.concessionValue) > 0
                              ? s.concessionMode === "FIXED"
                                ? ` · ৳${Number(s.concessionValue)}`
                                : ` · ${Number(s.concessionValue)}%`
                              : ""}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium">
                          {activeEnroll?.class?.name ??
                            t("নির্ধারিত নয়", "Unassigned")}
                          {activeEnroll?.section
                            ? ` • ${activeEnroll.section.name}`
                            : ""}
                        </p>
                        <p className="text-muted-foreground">
                          {(s.residentialType ?? "NON_RESIDENTIAL").replace(
                            "_",
                            " ",
                          )}
                          {s.quranWing ? ` • ${s.quranWing}` : ""}
                          {s.academicGroup ? ` • ${s.academicGroup}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        <p className="font-medium text-foreground">
                          {primaryGuardian?.user.name ?? "—"}
                        </p>
                        <p>
                          {primaryGuardian?.user.phone ??
                            s.phone ??
                            s.user?.phone ??
                            "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            s.isActive
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-100 text-slate-600"
                          }`}
                        >
                          {s.isActive
                            ? t("সক্রিয়", "ACTIVE")
                            : t("নিষ্ক্রিয়", "INACTIVE")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link href={`${profileBasePath}/${s.id}`}>
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              {t("প্রোফাইল", "Profile")}
                            </Button>
                          </Link>
                          {isAdmin && s.user && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setResetTarget({
                                  id: s.id,
                                  name: `${s.firstName} ${s.lastName ?? ""}`.trim(),
                                  studentId: s.studentId,
                                })
                              }
                              className="gap-1"
                            >
                              <LockKeyhole className="h-3.5 w-3.5" />
                              {t("পাসওয়ার্ড রিসেট", "Reset Password")}
                            </Button>
                          )}
                          {isAdmin &&
                            (s.isActive ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => deactivateMutation.mutate(s.id)}
                                disabled={deactivateMutation.isPending}
                                className="gap-1 text-destructive hover:text-destructive"
                              >
                                <UserX className="h-3.5 w-3.5" />
                                {t("নিষ্ক্রিয়", "Deactivate")}
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => activateMutation.mutate(s.id)}
                                disabled={activateMutation.isPending}
                                className="gap-1"
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                {t("সক্রিয় করুন", "Activate")}
                              </Button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {t(
              `পৃষ্ঠা ${pagination.page} / ${pagination.totalPages}`,
              `Page ${pagination.page} of ${pagination.totalPages}`,
            )}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              {t("পূর্ববর্তী", "Previous")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              {t("পরবর্তী", "Next")}
            </Button>
          </div>
        </div>
      )}

      {/* Stage 1 — Quick Admission Modal */}
      <Modal
        open={quickAdmitOpen}
        onClose={() => setQuickAdmitOpen(false)}
        title={t("দ্রুত শিক্ষার্থী ভর্তি", "Quick Admit Student (Stage 1)")}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleQuickAdmit} className="space-y-4">
          <p className="text-xs text-muted-foreground">
            {t(
              "দ্রুত সরাসরি ভর্তি: শিক্ষার্থী তৈরি, শ্রেণিতে ভর্তি এবং ফোন নম্বর দিয়ে অভিভাবক অ্যাকাউন্ট সংযুক্ত বা তৈরি করে। পূর্ণ প্রোফাইল পরে যেকোনো সময় হালনাগাদ করা যাবে।",
              "Fast walk-in admission: creates Student, Class Enrollment, and links or creates the Guardian account by phone. Full profile details can be completed anytime later.",
            )}
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>{t("সেশন / শিক্ষাবর্ষ *", "Session / Year *")}</Label>
              <Input
                required
                value={admitForm.academicYear}
                onChange={(e) =>
                  setAdmitForm({ ...admitForm, academicYear: e.target.value })
                }
                placeholder="2026"
              />
            </div>
            <div className="space-y-1">
              <Label>{t("শ্রেণি *", "Class *")}</Label>
              <select
                required
                value={admitForm.classId}
                onChange={(e) =>
                  setAdmitForm({
                    ...admitForm,
                    classId: e.target.value,
                    sectionId: "",
                  })
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">
                  {t("শ্রেণি নির্বাচন করুন...", "Select class...")}
                </option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>{t("শাখা (ঐচ্ছিক)", "Section (Optional)")}</Label>
              <select
                value={admitForm.sectionId}
                disabled={!admitForm.classId}
                onChange={(e) =>
                  setAdmitForm({ ...admitForm, sectionId: e.target.value })
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-60"
              >
                <option value="">{t("নেই", "None")}</option>
                {filteredSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name} ({sec.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1 sm:col-span-2">
              <Label>{t("শিক্ষার্থীর পূর্ণ নাম *", "Student Full Name *")}</Label>
              <Input
                required
                value={admitForm.studentName}
                onChange={(e) =>
                  setAdmitForm({ ...admitForm, studentName: e.target.value })
                }
                placeholder={t("যেমন: আব্দুল্লাহ আল মামুন", "e.g. Abdullah Al Mamun")}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("লিঙ্গ *", "Gender *")}</Label>
              <select
                required
                value={admitForm.gender}
                onChange={(e) =>
                  setAdmitForm({
                    ...admitForm,
                    gender: e.target.value as "MALE" | "FEMALE" | "OTHER",
                  })
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="MALE">{t("ছাত্র (পুরুষ)", "Male")}</option>
                <option value="FEMALE">{t("ছাত্রী (মহিলা)", "Female")}</option>
                <option value="OTHER">{t("অন্যান্য", "Other")}</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>{t("জন্ম তারিখ *", "Date of Birth *")}</Label>
              <Input
                required
                type="date"
                value={admitForm.dateOfBirth}
                onChange={(e) =>
                  setAdmitForm({ ...admitForm, dateOfBirth: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>{t("আবাসিক ধরন *", "Residential Type *")}</Label>
              <select
                required
                value={admitForm.residentialType}
                onChange={(e) =>
                  setAdmitForm({
                    ...admitForm,
                    residentialType: e.target.value as ResidentialType,
                  })
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="NON_RESIDENTIAL">
                  {t("অনাবাসিক (ডে)", "Non-Residential (Day)")}
                </option>
                <option value="RESIDENTIAL">
                  {t("আবাসিক (হোস্টেল)", "Residential (Hostel)")}
                </option>
                <option value="DAY_CARE">{t("ডে-কেয়ার", "Day-Care")}</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>{t("শিফট", "Shift")}</Label>
              <select
                value={admitForm.shift}
                onChange={(e) =>
                  setAdmitForm({
                    ...admitForm,
                    shift: e.target.value as "MORNING" | "DAY" | "EVENING",
                  })
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="MORNING">
                  {t("প্রভাতী (Morning)", "Morning")}
                </option>
                <option value="DAY">{t("দিবা (Day)", "Day")}</option>
                <option value="EVENING">
                  {t("বৈকালিক (Evening)", "Evening")}
                </option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 border-t pt-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>{t("অভিভাবকের নাম *", "Guardian Name *")}</Label>
              <Input
                required
                value={admitForm.guardianName}
                onChange={(e) =>
                  setAdmitForm({ ...admitForm, guardianName: e.target.value })
                }
                placeholder={t(
                  "পিতা / মাতা / অভিভাবক",
                  "Father / Mother / Guardian",
                )}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("অভিভাবকের ফোন *", "Guardian Phone *")}</Label>
              <Input
                required
                value={admitForm.guardianPhone}
                onChange={(e) =>
                  setAdmitForm({ ...admitForm, guardianPhone: e.target.value })
                }
                placeholder="01XXXXXXXXX"
              />
            </div>
            <div className="space-y-1">
              <Label>{t("সম্পর্ক", "Relation")}</Label>
              <select
                value={admitForm.guardianRelation}
                onChange={(e) =>
                  setAdmitForm({
                    ...admitForm,
                    guardianRelation: e.target.value,
                  })
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="FATHER">{t("পিতা", "Father")}</option>
                <option value="MOTHER">{t("মাতা", "Mother")}</option>
                <option value="LOCAL_GUARDIAN">
                  {t("স্থানীয় অভিভাবক", "Local Guardian")}
                </option>
                <option value="OTHER">{t("অন্যান্য", "Other")}</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 border-t pt-3 sm:grid-cols-3">
            {showAcademicGroup && (
              <div className="space-y-1">
                <Label>{t("বিভাগ (৯ম–১০ম শ্রেণি)", "Group (Class 9–10)")}</Label>
                <select
                  value={admitForm.academicGroup}
                  onChange={(e) =>
                    setAdmitForm({
                      ...admitForm,
                      academicGroup: e.target.value as "" | AcademicGroup,
                    })
                  }
                  className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="">
                    {t("বিভাগ নির্বাচন...", "Select group...")}
                  </option>
                  <option value="SCIENCE">{t("বিজ্ঞান", "Science")}</option>
                  <option value="ARTS">{t("মানবিক", "Arts")}</option>
                  <option value="COMMERCE">
                    {t("ব্যবসায় শিক্ষা", "Commerce")}
                  </option>
                </select>
              </div>
            )}

            <div className="space-y-1">
              <Label>
                {t("কুরআন / হিফজ বিভাগ (ঐচ্ছিক)", "Quran / Hefz Wing (Optional)")}
              </Label>
              <select
                value={admitForm.quranWing}
                onChange={(e) =>
                  setAdmitForm({
                    ...admitForm,
                    quranWing: e.target.value as "" | HefzWing,
                  })
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">{t("সাধারণ / নেই", "None / General")}</option>
                <option value="NOORANI">{t("নূরানী", "Noorani")}</option>
                <option value="QAIDA">{t("কায়দা", "Qaida")}</option>
                <option value="AMPARA">{t("আমপারা", "Ampara")}</option>
                <option value="NAJERA">{t("নাজেরা", "Najera")}</option>
                <option value="HEFZ">{t("হিফজ", "Hefz")}</option>
              </select>
            </div>

            {admitForm.quranWing && (
              <div className="space-y-1">
                <Label>
                  {t("উস্তাদ নির্ধারণ (ঐচ্ছিক)", "Assign Ustad (Optional)")}
                </Label>
                <select
                  value={admitForm.ustadId}
                  onChange={(e) =>
                    setAdmitForm({ ...admitForm, ustadId: e.target.value })
                  }
                  className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="">
                    {t("পরে নির্ধারণ করুন...", "Assign later...")}
                  </option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.firstName} {teacher.lastName ?? ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1">
              <Label>{t("রোল নং (ঐচ্ছিক)", "Roll No. (Optional)")}</Label>
              <Input
                type="number"
                min={1}
                value={admitForm.rollNumber}
                onChange={(e) =>
                  setAdmitForm({ ...admitForm, rollNumber: e.target.value })
                }
                placeholder={t("স্বয়ংক্রিয় / পরে", "Auto / later")}
              />
            </div>
          </div>

          {isAdmin ? (
            <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-3">
              <p className="mb-2 text-xs font-semibold text-emerald-900">
                {t(
                  "বৃত্তি / এতিম / লিল্লাহ ছাড় (ঐচ্ছিক)",
                  "Optional Fee Concession (Orphan / Lillah / Scholarship)",
                )}
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-xs">
                    {t("ছাড়ের ধরন", "Concession Type")}
                  </Label>
                  <select
                    value={admitForm.concessionType}
                    onChange={(e) => {
                      const val = e.target.value as "" | StudentConcessionType;
                      setAdmitForm((prev) => ({
                        ...prev,
                        concessionType: val,
                        concessionValue:
                          val && !prev.concessionValue
                            ? val === "ORPHAN" || val === "LILLAH"
                              ? "100"
                              : "25"
                            : prev.concessionValue,
                      }));
                    }}
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="">{t("কোনো ছাড় নেই", "None")}</option>
                    <option value="ORPHAN">{t("এতিম", "Orphan")}</option>
                    <option value="LILLAH">{t("লিল্লাহ", "Lillah")}</option>
                    <option value="SIBLING">{t("ভাই-বোন", "Sibling")}</option>
                    <option value="SCHOLARSHIP">
                      {t("বৃত্তি", "Scholarship")}
                    </option>
                    <option value="CUSTOM">{t("বিশেষ ছাড়", "Custom")}</option>
                  </select>
                </div>
                {admitForm.concessionType && (
                  <>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("পদ্ধতি", "Mode")}</Label>
                      <select
                        value={admitForm.concessionMode}
                        onChange={(e) =>
                          setAdmitForm({
                            ...admitForm,
                            concessionMode: e.target.value as DiscountMode,
                          })
                        }
                        className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                      >
                        <option value="PERCENTAGE">
                          {t("শতাংশ (%)", "Percentage (%)")}
                        </option>
                        <option value="FIXED">
                          {t("নির্দিষ্ট টাকা (৳)", "Fixed (৳)")}
                        </option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">
                        {admitForm.concessionMode === "FIXED"
                          ? t("পরিমাণ (৳)", "Amount (৳)")
                          : t("শতকরা (%)", "Percent (%)")}
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        max={
                          admitForm.concessionMode === "FIXED" ? 999999 : 100
                        }
                        step="0.01"
                        value={admitForm.concessionValue}
                        onChange={(e) =>
                          setAdmitForm({
                            ...admitForm,
                            concessionValue: e.target.value,
                          })
                        }
                        placeholder={
                          admitForm.concessionMode === "FIXED" ? "500" : "100"
                        }
                      />
                    </div>
                  </>
                )}
              </div>
              {admitForm.concessionType && (
                <div className="mt-2 space-y-1">
                  <Label className="text-xs">
                    {t("ছাড়ের নোট (ঐচ্ছিক)", "Concession Note (Optional)")}
                  </Label>
                  <Input
                    value={admitForm.concessionReason}
                    onChange={(e) =>
                      setAdmitForm({
                        ...admitForm,
                        concessionReason: e.target.value,
                      })
                    }
                    placeholder={t(
                      "যেমন: এতিম শিক্ষার্থী — সম্পূর্ণ ফ্রি",
                      "e.g. Orphan student — full waiver",
                    )}
                  />
                </div>
              )}
            </div>
          ) : (
            <p className="rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900">
              {t(
                "ফি ছাড় (এতিম / লিল্লাহ / বৃত্তি) শুধু অ্যাডমিন বা মুহতামিম ভর্তির পর শিক্ষার্থীর প্রোফাইল থেকে নির্ধারণ করতে পারবেন।",
                "Fee concessions (Orphan / Lillah / Scholarship) can be configured by the Admin/Principal from the student profile after admission.",
              )}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setQuickAdmitOpen(false)}
            >
              {t("বাতিল", "Cancel")}
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending
                ? t("ভর্তি হচ্ছে...", "Admitting...")
                : t("দ্রুত ভর্তি সম্পন্ন করুন", "Complete Quick Admission")}
            </Button>
          </div>
        </form>
      </Modal>

      <GuardianCredentialsModal
        credentials={guardianCredentials}
        onClose={() => setGuardianCredentials(null)}
      />

      {/* Reset Student Password Modal */}
      <Modal
        open={!!resetTarget}
        onClose={() => {
          setResetTarget(null);
          setResetPasswordVal("");
        }}
        title={
          resetTarget
            ? t(
                `পাসওয়ার্ড রিসেট — ${resetTarget.name}`,
                `Reset Password — ${resetTarget.name}`,
              )
            : t("শিক্ষার্থীর পাসওয়ার্ড রিসেট", "Reset Student Password")
        }
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handleResetStudentPassword} className="space-y-4">
          <div className="space-y-1.5">
            <Label>
              {t(
                "নতুন পাসওয়ার্ড (ঐচ্ছিক — খালি রাখলে স্বয়ংক্রিয় তৈরি হবে)",
                "New Password (Optional — leave blank to auto-generate)",
              )}
            </Label>
            <Input
              type="password"
              minLength={6}
              value={resetPasswordVal}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              placeholder={t(
                "স্বয়ংক্রিয় তৈরির জন্য খালি রাখুন",
                "Leave blank to auto-generate",
              )}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setResetTarget(null);
                setResetPasswordVal("");
              }}
            >
              {t("বাতিল", "Cancel")}
            </Button>
            <Button type="submit" disabled={resetPasswordMutation.isPending}>
              {resetPasswordMutation.isPending
                ? t("রিসেট হচ্ছে...", "Resetting...")
                : t("পাসওয়ার্ড রিসেট করুন", "Reset Password")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Student Temporary Password Confirmation Modal */}
      <Modal
        open={!!resetResult}
        onClose={() => setResetResult(null)}
        title={t(
          "পাসওয়ার্ড রিসেট সম্পন্ন — অস্থায়ী পাসওয়ার্ড সংরক্ষণ করুন",
          "Student Password Reset — Save Temporary Password",
        )}
        maxWidthClass="max-w-md"
      >
        {resetResult && (
          <div className="space-y-4 text-sm">
            <p className="text-xs text-muted-foreground">
              {t(
                "নিচের লগইন তথ্য নিরাপদে সংরক্ষণ ও প্রদান করুন:",
                "Share these credentials securely with",
              )}{" "}
              <strong className="text-foreground">{resetResult.name}</strong>.{" "}
              {t(
                "এই অস্থায়ী পাসওয়ার্ডটি শুধুমাত্র একবার দেখানো হবে।",
                "This temporary password is shown only once.",
              )}
            </p>

            <div className="space-y-2.5 rounded-[11px] border bg-muted/30 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                  {t("শিক্ষার্থী আইডি", "Student ID")}
                </span>
                <span className="font-mono font-semibold">
                  {resetResult.studentCode}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                  {t("ইমেইল", "Email")}
                </span>
                <span className="font-medium">{resetResult.email}</span>
              </div>
              {resetResult.phone && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">
                    {t("ফোন", "Phone")}
                  </span>
                  <span className="font-medium">{resetResult.phone}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 border-t pt-2">
                <span className="text-muted-foreground">
                  {t("অস্থায়ী পাসওয়ার্ড", "Temp Password")}
                </span>
                <div className="flex items-center gap-1.5">
                  <code className="rounded bg-background px-2 py-0.5 font-mono text-sm font-bold text-primary">
                    {resetResult.temporaryPassword}
                  </code>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      copyText(
                        resetResult.temporaryPassword,
                        t("অস্থায়ী পাসওয়ার্ড", "Temporary password"),
                      )
                    }
                    className="h-7 px-2"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="button" onClick={() => setResetResult(null)}>
                {t("সম্পন্ন", "Done")}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

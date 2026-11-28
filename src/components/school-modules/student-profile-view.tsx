"use client";

import {
  ArrowLeft,
  BookOpenCheck,
  ExternalLink,
  FileText,
  GraduationCap,
  HeartPulse,
  MapPin,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FileUpload } from "@/components/shared/file-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  AcademicGroup,
  HefzWing,
  ResidentialType,
} from "@/features/admissions/types";
import { useUpdateStudent } from "@/features/students/hooks";
import type {
  DiscountMode,
  StudentConcessionType,
  StudentRecord,
  UpdateStudentInput,
} from "@/features/students/types";
import { useLanguage } from "@/providers/language-provider";

const CONCESSION_LABELS: Record<
  StudentConcessionType,
  { bn: string; en: string }
> = {
  ORPHAN: { bn: "এতিম", en: "Orphan" },
  LILLAH: { bn: "লিল্লাহ", en: "Lillah" },
  SIBLING: { bn: "ভাই-বোন", en: "Sibling" },
  SCHOLARSHIP: { bn: "বৃত্তি", en: "Scholarship" },
  CUSTOM: { bn: "বিশেষ ছাড়", en: "Custom" },
};

interface StudentProfileViewProps {
  schoolId: number;
  student: StudentRecord;
  canEdit?: boolean;
  canEditConcession?: boolean;
  backHref?: string;
}

type ProfileTab =
  | "identity"
  | "parents"
  | "address"
  | "academic"
  | "health"
  | "hefz"
  | "documents";

const toDateInput = (iso?: string | null) =>
  iso ? new Date(iso).toISOString().slice(0, 10) : "";

export function StudentProfileView({
  schoolId,
  student,
  canEdit = false,
  canEditConcession = false,
  backHref,
}: StudentProfileViewProps) {
  const { t, isBn } = useLanguage();
  const [tab, setTab] = useState<ProfileTab>("identity");
  const updateMut = useUpdateStudent(schoolId);

  const [form, setForm] = useState<UpdateStudentInput>({});

  useEffect(() => {
    setForm({
      firstName: student.firstName,
      lastName: student.lastName ?? "",
      nameBangla: student.nameBangla ?? "",
      dateOfBirth: toDateInput(student.dateOfBirth),
      gender: student.gender ?? "",
      phone: student.phone ?? "",
      residentialType: student.residentialType ?? "NON_RESIDENTIAL",
      shift: student.shift ?? "MORNING",
      quranWing: student.quranWing ?? null,
      birthRegNo: student.birthRegNo ?? "",
      bloodGroup: student.bloodGroup ?? "",
      religion: student.religion ?? "",
      nationality: student.nationality ?? "Bangladeshi",
      studentPhotoUrl: student.studentPhotoUrl ?? "",
      fatherName: student.fatherName ?? "",
      fatherPhone: student.fatherPhone ?? "",
      fatherOccupation: student.fatherOccupation ?? "",
      fatherNid: student.fatherNid ?? "",
      motherName: student.motherName ?? "",
      motherPhone: student.motherPhone ?? "",
      motherOccupation: student.motherOccupation ?? "",
      motherNid: student.motherNid ?? "",
      emergencyContactName: student.emergencyContactName ?? "",
      emergencyContactPhone: student.emergencyContactPhone ?? "",
      presentAddress: student.presentAddress ?? student.address ?? "",
      permanentAddress: student.permanentAddress ?? "",
      authorizedPickupName: student.authorizedPickupName ?? "",
      authorizedPickupRelation: student.authorizedPickupRelation ?? "",
      authorizedPickupPhone: student.authorizedPickupPhone ?? "",
      authorizedPickupNid: student.authorizedPickupNid ?? "",
      pickupPersonPhotoUrl: student.pickupPersonPhotoUrl ?? "",
      academicGroup: student.academicGroup ?? null,
      boardName: student.boardName ?? "",
      boardRollNo: student.boardRollNo ?? "",
      boardRegNo: student.boardRegNo ?? "",
      fourthSubject: student.fourthSubject ?? "",
      previousSchool: student.previousSchool ?? "",
      previousClass: student.previousClass ?? "",
      tcNumber: student.tcNumber ?? "",
      tcDate: toDateInput(student.tcDate),
      allergies: student.allergies ?? "",
      medicalConditions: student.medicalConditions ?? "",
      medications: student.medications ?? "",
      healthNotes: student.healthNotes ?? "",
      birthCertificateUrl: student.birthCertificateUrl ?? "",
      guardianNidUrl: student.guardianNidUrl ?? "",
      previousTcUrl: student.previousTcUrl ?? "",
      marksheetUrl: student.marksheetUrl ?? "",
      concessionType: student.concessionType ?? null,
      concessionMode: student.concessionMode ?? null,
      concessionValue:
        student.concessionValue != null
          ? Number(student.concessionValue)
          : null,
      concessionReason: student.concessionReason ?? "",
    });
  }, [student]);

  const setField = <K extends keyof UpdateStudentInput>(
    key: K,
    value: UpdateStudentInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    const {
      concessionType,
      concessionMode,
      concessionValue,
      concessionReason,
      ...baseForm
    } = form;
    const payload: UpdateStudentInput = {
      ...baseForm,
      ...(canEditConcession
        ? {
            concessionType: concessionType || null,
            concessionMode: concessionType
              ? (concessionMode ?? "PERCENTAGE")
              : null,
            concessionValue:
              concessionType &&
              concessionValue !== null &&
              concessionValue !== undefined &&
              Number.isFinite(Number(concessionValue))
                ? Number(concessionValue)
                : null,
            concessionReason: concessionType
              ? concessionReason?.trim() || null
              : null,
          }
        : {}),
    };
    await updateMut.mutateAsync({ id: student.id, payload });
  };

  const activeEnrollment = student.enrollments?.[0];
  const tabs: { id: ProfileTab; label: string; icon: typeof User }[] = [
    { id: "identity", label: t("পরিচিতি", "Identity"), icon: User },
    {
      id: "parents",
      label: t("অভিভাবক ও পিকআপ", "Parents & Pickup"),
      icon: ShieldCheck,
    },
    { id: "address", label: t("ঠিকানা ও টিসি", "Address & TC"), icon: MapPin },
    {
      id: "academic",
      label: t("একাডেমিক ও বোর্ড", "Academic & Board"),
      icon: GraduationCap,
    },
    {
      id: "health",
      label: t("স্বাস্থ্য ও যত্ন", "Health & Care"),
      icon: HeartPulse,
    },
    {
      id: "hefz",
      label: t("হিফজ অগ্রগতি", "Hefz Progress"),
      icon: BookOpenCheck,
    },
    { id: "documents", label: t("নথিপত্র", "Documents"), icon: FileText },
  ];

  return (
    <div className="space-y-6">
      {backHref && (
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("শিক্ষার্থী তালিকায় ফিরুন", "Back to Students")}
        </Link>
      )}

      {/* Header Card */}
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {student.studentPhotoUrl ? (
            // biome-ignore lint/performance/noImgElement: direct student photo preview
            <img
              src={student.studentPhotoUrl}
              alt={student.firstName}
              className="h-16 w-16 rounded-xl border object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary/10 text-lg font-bold text-primary">
              {student.firstName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {student.firstName} {student.lastName ?? ""}
            </h1>
            {student.nameBangla && (
              <p className="text-sm text-muted-foreground">
                {student.nameBangla}
              </p>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="rounded bg-muted px-2 py-0.5 font-mono font-semibold text-foreground">
                {student.studentId}
              </span>
              {activeEnrollment && (
                <span>
                  {activeEnrollment.class.name}
                  {activeEnrollment.section
                    ? ` • ${activeEnrollment.section.name}`
                    : ""}{" "}
                  ({activeEnrollment.academicYear})
                </span>
              )}
              <span>
                •{" "}
                {(student.residentialType ?? "NON_RESIDENTIAL").replace(
                  "_",
                  " ",
                )}
              </span>
              {student.quranWing && <span>• {student.quranWing}</span>}
              {student.concessionType && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  {isBn
                    ? CONCESSION_LABELS[student.concessionType].bn
                    : CONCESSION_LABELS[student.concessionType].en}
                  {student.concessionValue != null &&
                  Number(student.concessionValue) > 0
                    ? student.concessionMode === "FIXED"
                      ? ` · ৳${Number(student.concessionValue).toLocaleString("en-BD")}`
                      : ` · ${Number(student.concessionValue)}%`
                    : ""}
                </span>
              )}
            </div>
          </div>
        </div>

        {canEdit && (
          <Button
            onClick={handleSave}
            disabled={updateMut.isPending}
            className="min-h-[44px] w-full gap-1.5 rounded-[11px] sm:min-h-0 sm:w-auto"
          >
            <Save className="h-4 w-4" />
            {updateMut.isPending
              ? t("সংরক্ষণ হচ্ছে...", "Saving...")
              : t("প্রোফাইল সংরক্ষণ করুন", "Save Profile")}
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="no-scrollbar flex gap-1 overflow-x-auto border-b">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border bg-card p-6">
        {tab === "identity" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label={t("নামের প্রথম অংশ", "First Name")}>
              <Input
                disabled={!canEdit}
                value={form.firstName ?? ""}
                onChange={(e) => setField("firstName", e.target.value)}
              />
            </Field>
            <Field label={t("নামের শেষ অংশ", "Last Name")}>
              <Input
                disabled={!canEdit}
                value={form.lastName ?? ""}
                onChange={(e) => setField("lastName", e.target.value)}
              />
            </Field>
            <Field label={t("বাংলা নাম", "Name in Bangla")}>
              <Input
                disabled={!canEdit}
                value={form.nameBangla ?? ""}
                onChange={(e) => setField("nameBangla", e.target.value)}
              />
            </Field>
            <Field label={t("জন্ম তারিখ", "Date of Birth")}>
              <Input
                type="date"
                disabled={!canEdit}
                value={form.dateOfBirth ?? ""}
                onChange={(e) => setField("dateOfBirth", e.target.value)}
              />
            </Field>
            <Field label={t("লিঙ্গ", "Gender")}>
              <select
                disabled={!canEdit}
                value={form.gender ?? ""}
                onChange={(e) => setField("gender", e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-70"
              >
                <option value="">{t("নির্বাচন করুন", "Select")}</option>
                <option value="MALE">{t("ছাত্র (পুরুষ)", "Male")}</option>
                <option value="FEMALE">{t("ছাত্রী (মহিলা)", "Female")}</option>
                <option value="OTHER">{t("অন্যান্য", "Other")}</option>
              </select>
            </Field>
            <Field label={t("রক্তের গ্রুপ", "Blood Group")}>
              <select
                disabled={!canEdit}
                value={form.bloodGroup ?? ""}
                onChange={(e) => setField("bloodGroup", e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-70"
              >
                <option value="">{t("নির্বাচন করুন", "Select")}</option>
                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(
                  (bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ),
                )}
              </select>
            </Field>
            <Field
              label={t("১৭ সংখ্যার জন্ম নিবন্ধন নম্বর", "17-Digit Birth Reg. No.")}
            >
              <Input
                disabled={!canEdit}
                value={form.birthRegNo ?? ""}
                onChange={(e) => setField("birthRegNo", e.target.value)}
                placeholder={t("১৭ সংখ্যার নম্বর", "17-digit number")}
              />
            </Field>
            <Field label={t("আবাসিক / কেয়ার ধরন", "Residential / Care Type")}>
              <select
                disabled={!canEdit}
                value={form.residentialType ?? "NON_RESIDENTIAL"}
                onChange={(e) =>
                  setField("residentialType", e.target.value as ResidentialType)
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-70"
              >
                <option value="NON_RESIDENTIAL">
                  {t("অনাবাসিক (ডে)", "Non-Residential (Day)")}
                </option>
                <option value="RESIDENTIAL">
                  {t("আবাসিক (হোস্টেল)", "Residential (Hostel)")}
                </option>
                <option value="DAY_CARE">{t("ডে-কেয়ার", "Day-Care")}</option>
              </select>
            </Field>
            <Field label={t("শিফট", "Shift")}>
              <select
                disabled={!canEdit}
                value={form.shift ?? "MORNING"}
                onChange={(e) => setField("shift", e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-70"
              >
                <option value="MORNING">
                  {t("প্রভাতী (Morning)", "Morning")}
                </option>
                <option value="DAY">{t("দিবা (Day)", "Day")}</option>
                <option value="EVENING">
                  {t("বৈকালিক (Evening)", "Evening")}
                </option>
              </select>
            </Field>
            <Field label={t("কুরআন / হিফজ বিভাগ", "Quran / Hefz Wing")}>
              <select
                disabled={!canEdit}
                value={form.quranWing ?? ""}
                onChange={(e) =>
                  setField(
                    "quranWing",
                    (e.target.value || null) as HefzWing | null,
                  )
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-70"
              >
                <option value="">{t("সাধারণ / নেই", "General / None")}</option>
                <option value="NOORANI">{t("নূরানী", "Noorani")}</option>
                <option value="QAIDA">{t("কায়দা", "Qaida")}</option>
                <option value="AMPARA">{t("আমপারা", "Ampara")}</option>
                <option value="NAJERA">{t("নাজেরা", "Najera")}</option>
                <option value="HEFZ">{t("হিফজ", "Hefz")}</option>
              </select>
            </Field>
            <Field label={t("ধর্ম", "Religion")}>
              <Input
                disabled={!canEdit}
                value={form.religion ?? ""}
                onChange={(e) => setField("religion", e.target.value)}
                placeholder={t("ইসলাম", "Islam")}
              />
            </Field>
            <Field label={t("জাতীয়তা", "Nationality")}>
              <Input
                disabled={!canEdit}
                value={form.nationality ?? ""}
                onChange={(e) => setField("nationality", e.target.value)}
              />
            </Field>

            {canEditConcession && (
              <div className="mt-2 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 sm:col-span-2 lg:col-span-3">
                <div className="mb-3">
                  <h3 className="text-sm font-semibold text-emerald-900">
                    {t("বৃত্তি / এতিম / লিল্লাহ ছাড়", "Fee Concession Profile")}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      "এই শিক্ষার্থীর জন্য নতুন মাসিক বা অন্যান্য ফি তৈরি হলে স্বয়ংক্রিয় ছাড় নির্ধারণ করুন।",
                      "Set an automatic fee discount applied whenever new monthly or other fees are generated for this student.",
                    )}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Field label={t("ছাড়ের ধরন", "Concession Category")}>
                    <select
                      disabled={!canEdit || !canEditConcession}
                      value={form.concessionType ?? ""}
                      onChange={(e) => {
                        const val = (e.target.value ||
                          null) as StudentConcessionType | null;
                        setForm((prev) => ({
                          ...prev,
                          concessionType: val,
                          concessionMode: val
                            ? (prev.concessionMode ?? "PERCENTAGE")
                            : null,
                          concessionValue: val
                            ? (prev.concessionValue ??
                              (val === "ORPHAN" || val === "LILLAH" ? 100 : 25))
                            : null,
                        }));
                      }}
                      className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-70"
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
                  </Field>
                  <Field label={t("ছাড়ের পদ্ধতি", "Discount Mode")}>
                    <select
                      disabled={
                        !canEdit || !canEditConcession || !form.concessionType
                      }
                      value={form.concessionMode ?? "PERCENTAGE"}
                      onChange={(e) =>
                        setField(
                          "concessionMode",
                          e.target.value as DiscountMode,
                        )
                      }
                      className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-60"
                    >
                      <option value="PERCENTAGE">
                        {t("শতাংশ (%)", "Percentage (%)")}
                      </option>
                      <option value="FIXED">
                        {t("নির্দিষ্ট টাকা (৳)", "Fixed Amount (৳)")}
                      </option>
                    </select>
                  </Field>
                  <Field
                    label={
                      form.concessionMode === "FIXED"
                        ? t("ছাড়ের পরিমাণ (৳)", "Discount Amount (৳)")
                        : t("ছাড়ের শতকরা হার (%)", "Discount Percent (%)")
                    }
                  >
                    <Input
                      type="number"
                      min={0}
                      max={form.concessionMode === "FIXED" ? 999999 : 100}
                      step="0.01"
                      disabled={
                        !canEdit || !canEditConcession || !form.concessionType
                      }
                      value={
                        form.concessionValue != null
                          ? String(form.concessionValue)
                          : ""
                      }
                      onChange={(e) =>
                        setField(
                          "concessionValue",
                          e.target.value === "" ? null : Number(e.target.value),
                        )
                      }
                      placeholder={
                        form.concessionMode === "FIXED"
                          ? t("যেমন: ৫০০", "e.g. 500")
                          : t("যেমন: ৫০", "e.g. 50")
                      }
                    />
                  </Field>
                  <Field
                    label={t("অনুমোদন / কারণের নোট", "Approval / Reason Note")}
                  >
                    <Input
                      disabled={
                        !canEdit || !canEditConcession || !form.concessionType
                      }
                      value={form.concessionReason ?? ""}
                      onChange={(e) =>
                        setField("concessionReason", e.target.value)
                      }
                      placeholder={t(
                        "যেমন: মুহতামিম অনুমোদিত এতিম ছাড়",
                        "e.g. Principal approved orphan concession",
                      )}
                    />
                  </Field>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "parents" && (
          <div className="space-y-6">
            <div>
              <h3 className="mb-3 font-semibold">
                {t("পিতার তথ্য", "Father's Details")}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label={t("পিতার নাম", "Father Name")}>
                  <Input
                    disabled={!canEdit}
                    value={form.fatherName ?? ""}
                    onChange={(e) => setField("fatherName", e.target.value)}
                  />
                </Field>
                <Field label={t("পিতার ফোন", "Father Phone")}>
                  <Input
                    disabled={!canEdit}
                    value={form.fatherPhone ?? ""}
                    onChange={(e) => setField("fatherPhone", e.target.value)}
                  />
                </Field>
                <Field label={t("পেশা", "Occupation")}>
                  <Input
                    disabled={!canEdit}
                    value={form.fatherOccupation ?? ""}
                    onChange={(e) =>
                      setField("fatherOccupation", e.target.value)
                    }
                  />
                </Field>
                <Field label={t("পিতার এনআইডি", "Father NID")}>
                  <Input
                    disabled={!canEdit}
                    value={form.fatherNid ?? ""}
                    onChange={(e) => setField("fatherNid", e.target.value)}
                  />
                </Field>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="mb-3 font-semibold">
                {t("মাতার তথ্য", "Mother's Details")}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label={t("মাতার নাম", "Mother Name")}>
                  <Input
                    disabled={!canEdit}
                    value={form.motherName ?? ""}
                    onChange={(e) => setField("motherName", e.target.value)}
                  />
                </Field>
                <Field label={t("মাতার ফোন", "Mother Phone")}>
                  <Input
                    disabled={!canEdit}
                    value={form.motherPhone ?? ""}
                    onChange={(e) => setField("motherPhone", e.target.value)}
                  />
                </Field>
                <Field label={t("পেশা", "Occupation")}>
                  <Input
                    disabled={!canEdit}
                    value={form.motherOccupation ?? ""}
                    onChange={(e) =>
                      setField("motherOccupation", e.target.value)
                    }
                  />
                </Field>
                <Field label={t("মাতার এনআইডি", "Mother NID")}>
                  <Input
                    disabled={!canEdit}
                    value={form.motherNid ?? ""}
                    onChange={(e) => setField("motherNid", e.target.value)}
                  />
                </Field>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="mb-3 font-semibold">
                {t(
                  "অনুমোদিত পিকআপ ব্যক্তি (শিশু / প্লে – ৫ম শ্রেণি নিরাপত্তা)",
                  "Authorized Pickup Person (Kindergarten / Play – Class 5 Safety)",
                )}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label={t("পিকআপ ব্যক্তির নাম", "Pickup Person Name")}>
                  <Input
                    disabled={!canEdit}
                    value={form.authorizedPickupName ?? ""}
                    onChange={(e) =>
                      setField("authorizedPickupName", e.target.value)
                    }
                  />
                </Field>
                <Field label={t("সম্পর্ক", "Relation")}>
                  <Input
                    disabled={!canEdit}
                    value={form.authorizedPickupRelation ?? ""}
                    onChange={(e) =>
                      setField("authorizedPickupRelation", e.target.value)
                    }
                    placeholder={t(
                      "চাচা / দাদা / ড্রাইভার",
                      "Uncle / Grandfather / Driver",
                    )}
                  />
                </Field>
                <Field label={t("ফোন", "Phone")}>
                  <Input
                    disabled={!canEdit}
                    value={form.authorizedPickupPhone ?? ""}
                    onChange={(e) =>
                      setField("authorizedPickupPhone", e.target.value)
                    }
                  />
                </Field>
                <Field label={t("এনআইডি", "NID")}>
                  <Input
                    disabled={!canEdit}
                    value={form.authorizedPickupNid ?? ""}
                    onChange={(e) =>
                      setField("authorizedPickupNid", e.target.value)
                    }
                  />
                </Field>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="mb-3 font-semibold">
                {t("জরুরি যোগাযোগ", "Emergency Contact")}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("জরুরি যোগাযোগের নাম", "Emergency Contact Name")}>
                  <Input
                    disabled={!canEdit}
                    value={form.emergencyContactName ?? ""}
                    onChange={(e) =>
                      setField("emergencyContactName", e.target.value)
                    }
                  />
                </Field>
                <Field
                  label={t("জরুরি যোগাযোগের ফোন", "Emergency Contact Phone")}
                >
                  <Input
                    disabled={!canEdit}
                    value={form.emergencyContactPhone ?? ""}
                    onChange={(e) =>
                      setField("emergencyContactPhone", e.target.value)
                    }
                  />
                </Field>
              </div>
            </div>

            {student.guardians && student.guardians.length > 0 && (
              <div className="border-t pt-4">
                <h3 className="mb-2 font-semibold">
                  {t("সংযুক্ত অভিভাবক অ্যাকাউন্ট", "Linked Guardian Accounts")}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {student.guardians.map((g) => (
                    <div
                      key={g.guardian.id}
                      className="rounded-xl border bg-muted/20 p-3 text-xs"
                    >
                      <p className="font-semibold">
                        {g.guardian.user.name}{" "}
                        {g.isPrimary && (
                          <span className="ml-1 rounded bg-primary/10 px-1.5 py-0.5 text-primary">
                            {t("প্রাথমিক", "Primary")}
                          </span>
                        )}
                      </p>
                      <p className="text-muted-foreground">
                        {g.guardian.relation ?? t("অভিভাবক", "Guardian")} •{" "}
                        {g.guardian.user.phone ?? "—"}
                      </p>
                      {g.guardian.nid && (
                        <p className="text-muted-foreground">
                          NID: {g.guardian.nid}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "address" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("বর্তমান ঠিকানা", "Present Address")}>
                <textarea
                  disabled={!canEdit}
                  rows={3}
                  value={form.presentAddress ?? ""}
                  onChange={(e) => setField("presentAddress", e.target.value)}
                  className="w-full rounded-md border bg-background p-2.5 text-sm disabled:opacity-70"
                />
              </Field>
              <Field label={t("স্থায়ী ঠিকানা", "Permanent Address")}>
                <textarea
                  disabled={!canEdit}
                  rows={3}
                  value={form.permanentAddress ?? ""}
                  onChange={(e) => setField("permanentAddress", e.target.value)}
                  className="w-full rounded-md border bg-background p-2.5 text-sm disabled:opacity-70"
                />
              </Field>
            </div>

            <div className="border-t pt-4">
              <h3 className="mb-3 font-semibold">
                {t(
                  "পূর্ববর্তী প্রতিষ্ঠান ও ছাড়পত্র (TC)",
                  "Previous Institution & Transfer Certificate (TC)",
                )}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field
                  label={t("পূর্ববর্তী স্কুল / মাদ্রাসা", "Previous School / Madrasa")}
                >
                  <Input
                    disabled={!canEdit}
                    value={form.previousSchool ?? ""}
                    onChange={(e) => setField("previousSchool", e.target.value)}
                  />
                </Field>
                <Field label={t("পূর্ববর্তী শ্রেণি", "Previous Class")}>
                  <Input
                    disabled={!canEdit}
                    value={form.previousClass ?? ""}
                    onChange={(e) => setField("previousClass", e.target.value)}
                  />
                </Field>
                <Field label={t("টিসি নম্বর", "TC Number")}>
                  <Input
                    disabled={!canEdit}
                    value={form.tcNumber ?? ""}
                    onChange={(e) => setField("tcNumber", e.target.value)}
                  />
                </Field>
                <Field label={t("টিসি তারিখ", "TC Date")}>
                  <Input
                    type="date"
                    disabled={!canEdit}
                    value={form.tcDate ?? ""}
                    onChange={(e) => setField("tcDate", e.target.value)}
                  />
                </Field>
              </div>
            </div>
          </div>
        )}

        {tab === "academic" && (
          <div className="space-y-6">
            <div>
              <h3 className="mb-3 font-semibold">
                {t(
                  "৯ম–১০ম শ্রেণি / বোর্ড পরীক্ষার তথ্য (ঐচ্ছিক)",
                  "Class 9–10 / Board Exam Details (Optional)",
                )}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <Field label={t("একাডেমিক বিভাগ", "Academic Group")}>
                  <select
                    disabled={!canEdit}
                    value={form.academicGroup ?? ""}
                    onChange={(e) =>
                      setField(
                        "academicGroup",
                        (e.target.value || null) as AcademicGroup | null,
                      )
                    }
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-70"
                  >
                    <option value="">{t("নেই", "None")}</option>
                    <option value="SCIENCE">{t("বিজ্ঞান", "Science")}</option>
                    <option value="ARTS">{t("মানবিক", "Arts")}</option>
                    <option value="COMMERCE">
                      {t("ব্যবসায় শিক্ষা", "Commerce")}
                    </option>
                  </select>
                </Field>
                <Field label={t("বোর্ডের নাম", "Board Name")}>
                  <Input
                    disabled={!canEdit}
                    value={form.boardName ?? ""}
                    onChange={(e) => setField("boardName", e.target.value)}
                    placeholder={t("ঢাকা / মাদ্রাসা বোর্ড", "Dhaka / Madrasah Board")}
                  />
                </Field>
                <Field label={t("বোর্ড রোল নং", "Board Roll No.")}>
                  <Input
                    disabled={!canEdit}
                    value={form.boardRollNo ?? ""}
                    onChange={(e) => setField("boardRollNo", e.target.value)}
                  />
                </Field>
                <Field label={t("বোর্ড রেজি. নং", "Board Reg. No.")}>
                  <Input
                    disabled={!canEdit}
                    value={form.boardRegNo ?? ""}
                    onChange={(e) => setField("boardRegNo", e.target.value)}
                  />
                </Field>
                <Field label={t("৪র্থ বিষয়", "4th Subject")}>
                  <Input
                    disabled={!canEdit}
                    value={form.fourthSubject ?? ""}
                    onChange={(e) => setField("fourthSubject", e.target.value)}
                    placeholder={t(
                      "উচ্চতর গণিত / জীববিজ্ঞান",
                      "Higher Math / Biology",
                    )}
                  />
                </Field>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="mb-3 font-semibold">
                {t("ভর্তি ইতিহাস", "Enrollment History")}
              </h3>
              {student.enrollments && student.enrollments.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {student.enrollments.map((en) => (
                    <div
                      key={en.id}
                      className="rounded-xl border bg-muted/20 p-3 text-xs"
                    >
                      <p className="font-semibold">
                        {en.class.name}
                        {en.section ? ` — ${en.section.name}` : ""}
                      </p>
                      <p className="text-muted-foreground">
                        {t("সেশন:", "Session:")} {en.academicYear} •{" "}
                        {t("রোল:", "Roll:")} {en.rollNumber ?? "—"} •{" "}
                        {en.status}
                      </p>
                      {(en.academicGroup || en.shift) && (
                        <p className="text-muted-foreground">
                          {en.shift ?? ""}{" "}
                          {en.academicGroup ? `• ${en.academicGroup}` : ""}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t(
                    "এখনো কোনো শ্রেণিতে ভর্তি রেকর্ড করা হয়নি।",
                    "No class enrollments recorded yet.",
                  )}
                </p>
              )}
            </div>
          </div>
        )}

        {tab === "health" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={t("অ্যালার্জি (খাবার / ওষুধ)", "Allergies (Food / Medicine)")}
            >
              <textarea
                disabled={!canEdit}
                rows={3}
                value={form.allergies ?? ""}
                onChange={(e) => setField("allergies", e.target.value)}
                placeholder={t(
                  "যেমন: বাদাম, ধুলা, পেনিসিলিন...",
                  "e.g. Peanuts, dust, penicillin...",
                )}
                className="w-full rounded-md border bg-background p-2.5 text-sm disabled:opacity-70"
              />
            </Field>
            <Field label={t("স্বাস্থ্যগত অবস্থা", "Medical Conditions")}>
              <textarea
                disabled={!canEdit}
                rows={3}
                value={form.medicalConditions ?? ""}
                onChange={(e) => setField("medicalConditions", e.target.value)}
                placeholder={t(
                  "যেমন: অ্যাজমা, চশমা প্রয়োজন...",
                  "e.g. Asthma, glasses required...",
                )}
                className="w-full rounded-md border bg-background p-2.5 text-sm disabled:opacity-70"
              />
            </Field>
            <Field label={t("নিয়মিত ওষুধ", "Regular Medications")}>
              <textarea
                disabled={!canEdit}
                rows={3}
                value={form.medications ?? ""}
                onChange={(e) => setField("medications", e.target.value)}
                className="w-full rounded-md border bg-background p-2.5 text-sm disabled:opacity-70"
              />
            </Field>
            <Field
              label={t(
                "সাধারণ যত্ন / হোস্টেল / ডে-কেয়ার নোট",
                "General Care / Hostel / Day-Care Notes",
              )}
            >
              <textarea
                disabled={!canEdit}
                rows={3}
                value={form.healthNotes ?? ""}
                onChange={(e) => setField("healthNotes", e.target.value)}
                className="w-full rounded-md border bg-background p-2.5 text-sm disabled:opacity-70"
              />
            </Field>
          </div>
        )}

        {tab === "hefz" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">
                {t("কুরআন / হিফজ ভর্তি", "Quran / Hefz Enrollments")}
              </h3>
              {student.quranWing && (
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  {t("ভর্তি বিভাগ:", "Intake Wing:")} {student.quranWing}
                </span>
              )}
            </div>

            {student.hefzEnrollments && student.hefzEnrollments.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {student.hefzEnrollments.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border bg-muted/20 p-4 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">
                        {h.wing} {t("বিভাগ", "Wing")}
                      </span>
                      <span className="rounded-full border px-2 py-0.5 text-xs">
                        {h.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {t("উস্তাদ:", "Ustad:")} {h.ustad.firstName}{" "}
                      {h.ustad.lastName ?? ""} ({h.ustad.employeeId})
                    </p>
                    <p className="mt-1 text-xs">
                      {t("বর্তমান পারা:", "Current Para:")}{" "}
                      <strong>{h.currentPara ?? "—"}</strong>{" "}
                      {h.currentSurah
                        ? `• ${t("সূরা", "Surah")} ${h.currentSurah}`
                        : ""}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t(
                  "এখনো কোনো সক্রিয় হিফজ/নাজেরা ভর্তি নেই। দৈনিক সবক ও মঞ্জিল ট্র্যাক করতে হিফজ ও নাজেরা মডিউলে যুক্ত করুন।",
                  "No active Hefz/Najera enrollment yet. Enroll this student in the Hefz & Najera module to track daily Sobok and Manzil.",
                )}
              </p>
            )}
          </div>
        )}

        {tab === "documents" && (
          <div className="grid gap-6 sm:grid-cols-2">
            {canEdit ? (
              <>
                <FileUpload
                  category="STUDENT_PHOTO"
                  label={t("শিক্ষার্থীর ছবি", "Student Photo")}
                  currentUrl={form.studentPhotoUrl}
                  onUploaded={(file) => setField("studentPhotoUrl", file.url)}
                />
                <FileUpload
                  category="DOCUMENT"
                  label={t("জন্ম নিবন্ধন সনদ", "Birth Certificate")}
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  currentUrl={form.birthCertificateUrl}
                  onUploaded={(file) =>
                    setField("birthCertificateUrl", file.url)
                  }
                />
                <FileUpload
                  category="DOCUMENT"
                  label={t("অভিভাবকের এনআইডি", "Guardian NID")}
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  currentUrl={form.guardianNidUrl}
                  onUploaded={(file) => setField("guardianNidUrl", file.url)}
                />
                <FileUpload
                  category="DOCUMENT"
                  label={t("পূর্ববর্তী ছাড়পত্র (TC)", "Previous TC")}
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  currentUrl={form.previousTcUrl}
                  onUploaded={(file) => setField("previousTcUrl", file.url)}
                />
                <FileUpload
                  category="DOCUMENT"
                  label={t("পূর্ববর্তী মার্কশিট", "Previous Marksheet")}
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  currentUrl={form.marksheetUrl}
                  onUploaded={(file) => setField("marksheetUrl", file.url)}
                />
                <FileUpload
                  category="GUARDIAN_PHOTO"
                  label={t(
                    "অনুমোদিত পিকআপ ব্যক্তির ছবি",
                    "Authorized Pickup Person Photo",
                  )}
                  currentUrl={form.pickupPersonPhotoUrl}
                  onUploaded={(file) =>
                    setField("pickupPersonPhotoUrl", file.url)
                  }
                />
              </>
            ) : (
              [
                {
                  label: t("শিক্ষার্থীর ছবি", "Student Photo"),
                  url: student.studentPhotoUrl,
                },
                {
                  label: t("জন্ম নিবন্ধন সনদ", "Birth Certificate"),
                  url: student.birthCertificateUrl,
                },
                {
                  label: t("অভিভাবকের এনআইডি", "Guardian NID"),
                  url: student.guardianNidUrl,
                },
                {
                  label: t("পূর্ববর্তী ছাড়পত্র (TC)", "Previous TC"),
                  url: student.previousTcUrl,
                },
                {
                  label: t("পূর্ববর্তী মার্কশিট", "Previous Marksheet"),
                  url: student.marksheetUrl,
                },
                {
                  label: t("পিকআপ ব্যক্তির ছবি", "Authorized Pickup Photo"),
                  url: student.pickupPersonPhotoUrl,
                },
              ].map((doc) => (
                <div
                  key={doc.label}
                  className="flex items-center justify-between rounded-xl border p-4 text-sm"
                >
                  <span className="font-medium">{doc.label}</span>
                  {doc.url ? (
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      {t("দেখুন", "View")}{" "}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {t("আপলোড করা হয়নি", "Not uploaded")}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </form>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

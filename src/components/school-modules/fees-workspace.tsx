"use client";

import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  FileDown,
  Layers,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Smartphone,
  Trash2,
  UserX,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/modals/modal";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { triggerSheetPdfPrint } from "@/components/shared/printable-report-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useActiveClasses,
  useActiveSections,
  useClassFeeStructures,
} from "@/features/admin/classes/hooks";
import { useEnrollments } from "@/features/enrollments/hooks";
import { useExams } from "@/features/exams/hooks";
import {
  useBulkCreateStudentFees,
  useCreateStudentFee,
  useDeleteStudentFee,
  useRejectStudentPayment,
  useStudentFees,
  useStudentPayments,
  useSubmitStudentPayment,
  useUpdateStudentFee,
  useVerifyStudentPayment,
} from "@/features/fees/hooks";
import {
  ALL_FEE_TYPES,
  CONCESSION_TYPE_LABELS_I18N,
  type FeeStatus,
  type FeeType,
  getFeeTypeLabel,
  type StudentFeeRecord,
  type StudentPaymentMethod,
  type StudentPaymentRecord,
} from "@/features/fees/types";
import { useSchoolPaymentMethods } from "@/features/school-settings/hooks";
import { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { useLanguage } from "@/providers/language-provider";

const ACCOUNT_TYPE_LABEL: Record<string, { bn: string; en: string }> = {
  PERSONAL: { bn: "সেন্ড মানি", en: "Send Money" },
  MERCHANT: { bn: "মেক পেমেন্ট", en: "Make Payment" },
  AGENT: { bn: "ক্যাশ আউট", en: "Cash Out" },
};

const FEE_STATUS_LABELS: Record<string, { bn: string; en: string }> = {
  PENDING: { bn: "অপরিশোধিত", en: "PENDING" },
  PARTIAL: { bn: "আংশিক", en: "PARTIAL" },
  OVERDUE: { bn: "মেয়াদোত্তীর্ণ", en: "OVERDUE" },
  PAID: { bn: "পরিশোধিত", en: "PAID" },
  WAIVED: { bn: "মওকুফ", en: "WAIVED" },
  VERIFIED: { bn: "যাচাইকৃত", en: "VERIFIED" },
  REJECTED: { bn: "বাতিল", en: "REJECTED" },
};

const getFeeBadgeClass = (status: string) => {
  switch (status) {
    case "PAID":
    case "VERIFIED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "PARTIAL":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "PENDING":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "OVERDUE":
    case "REJECTED":
      return "border-red-200 bg-red-50 text-red-700";
    case "WAIVED":
      return "border-slate-200 bg-slate-100 text-slate-600";
    default:
      return "border-slate-200 bg-slate-50 text-slate-700";
  }
};

export function FeesWorkspace() {
  const { user } = useAuth();
  const { t, isBn } = useLanguage();
  const schoolId = user?.schoolId ?? 0;
  const canManage = user?.role === "ADMIN" || user?.role === "MANAGER";
  const isAdmin = user?.role === "ADMIN";
  const isGuardian = user?.role === "GUARDIAN";
  const isStudent = user?.role === "STUDENT";

  const [tab, setTab] = useState<"fees" | "payments">("fees");
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [feeTypeFilter, setFeeTypeFilter] = useState<string>("ALL");
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [sectionFilter, setSectionFilter] = useState<string>("ALL");
  const [studentFilter, setStudentFilter] = useState<string>("ALL");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sid = params.get("studentId");
    if (sid && /^\d+$/.test(sid)) {
      setStudentFilter(sid);
    }
  }, []);

  const [createOpen, setCreateOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editFee, setEditFee] = useState<StudentFeeRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudentFeeRecord | null>(
    null,
  );
  const [payFee, setPayFee] = useState<StudentFeeRecord | null>(null);
  const [rejectId, setRejectId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [receiptPayment, setReceiptPayment] =
    useState<StudentPaymentRecord | null>(null);

  const [feeForm, setFeeForm] = useState({
    enrollmentId: "",
    feeType: "MONTHLY" as FeeType,
    title: "",
    amount: "",
    dueDate: "",
    billingMonth: "",
    examId: "",
    description: "",
  });

  const [bulkForm, setBulkForm] = useState({
    classId: "",
    sectionId: "",
    academicYear: String(new Date().getFullYear()),
    feeType: "MONTHLY" as FeeType,
    title: "",
    amount: "",
    dueDate: "",
    billingMonth: "",
    examId: "",
    description: "",
  });

  const [editFeeForm, setEditFeeForm] = useState({
    title: "",
    amount: "",
    dueDate: "",
    status: "PENDING" as FeeStatus,
    waivedAmount: "",
    waiverReason: "",
    description: "",
  });

  const [payForm, setPayForm] = useState({
    paymentMethod: "BKASH" as StudentPaymentMethod,
    senderNumber: "",
    trxId: "",
    paidAmount: "",
    remarks: "",
  });

  const feesQuery = useStudentFees(schoolId);
  const paymentsQuery = useStudentPayments(schoolId);
  const { data: schoolPaymentMethods } = useSchoolPaymentMethods(
    schoolId > 0 ? schoolId : undefined,
  );
  const { data: enrollments = [] } = useEnrollments(canManage ? schoolId : 0);
  const { data: activeClasses = [] } = useActiveClasses(
    canManage ? schoolId : 0,
  );
  const selectedBulkClassId = Number(bulkForm.classId) || undefined;
  const { data: activeSections = [] } = useActiveSections(
    canManage ? schoolId : 0,
    selectedBulkClassId,
  );
  const { data: filterSections = [] } = useActiveSections(
    canManage ? schoolId : 0,
    classFilter !== "ALL" ? Number(classFilter) : undefined,
  );
  const { data: classFeeStructures } = useClassFeeStructures(
    canManage ? schoolId : 0,
  );
  const { data: exams = [] } = useExams(canManage ? schoolId : 0);

  const resolveClassDefaultFee = useCallback(
    (
      classId: number | undefined,
      ft: FeeType,
      academicYear?: string,
    ): number | null => {
      if (!classId || !classFeeStructures) return null;
      const cls = classFeeStructures.classes.find((c) => c.id === classId);
      if (!cls) return null;
      const year = academicYear?.trim() || null;
      const exact = year
        ? cls.feeStructures.find(
            (s) => s.feeType === ft && s.academicYear === year,
          )
        : undefined;
      const fallback = cls.feeStructures.find(
        (s) => s.feeType === ft && s.academicYear === null,
      );
      const hit = exact ?? fallback;
      if (hit) return hit.amount;
      if (ft === "ADMISSION") return cls.resolvedAdmissionFee;
      return null;
    },
    [classFeeStructures],
  );

  // Auto-fill amount in Bulk modal when class or feeType changes (clear if no default)
  useEffect(() => {
    if (!bulkOpen || !bulkForm.classId) return;
    const resolved = resolveClassDefaultFee(
      Number(bulkForm.classId),
      bulkForm.feeType,
      bulkForm.academicYear,
    );
    setBulkForm((prev) => ({
      ...prev,
      amount: resolved !== null && resolved > 0 ? String(resolved) : "",
    }));
  }, [
    bulkOpen,
    bulkForm.classId,
    bulkForm.feeType,
    bulkForm.academicYear,
    resolveClassDefaultFee,
  ]);

  // Auto-fill amount in Single modal when enrollment or feeType changes (clear if no default)
  useEffect(() => {
    if (!createOpen || !feeForm.enrollmentId) return;
    const en = enrollments.find((e) => e.id === Number(feeForm.enrollmentId));
    if (!en) return;
    const resolved = resolveClassDefaultFee(
      en.classId,
      feeForm.feeType,
      en.academicYear,
    );
    setFeeForm((prev) => ({
      ...prev,
      amount: resolved !== null && resolved > 0 ? String(resolved) : "",
    }));
  }, [
    createOpen,
    feeForm.enrollmentId,
    feeForm.feeType,
    enrollments,
    resolveClassDefaultFee,
  ]);

  const createFeeMut = useCreateStudentFee(schoolId);
  const bulkCreateFeeMut = useBulkCreateStudentFees(schoolId);
  const updateFeeMut = useUpdateStudentFee(schoolId);
  const deleteFeeMut = useDeleteStudentFee(schoolId);
  const submitPayMut = useSubmitStudentPayment(schoolId);
  const verifyPayMut = useVerifyStudentPayment(schoolId);
  const rejectPayMut = useRejectStudentPayment(schoolId);

  const fees = feesQuery.data ?? [];
  const payments = paymentsQuery.data ?? [];

  const nowStart = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  // Compute paid, waived, remaining, pending & overdue metadata per fee
  // (never wipes out already-verified payments when a partial or full waiver is applied)
  const enrichedFees = useMemo(() => {
    return fees.map((f) => {
      const feeAmount = Number(f.amount);
      const feePayments = f.payments ?? [];
      const verifiedPaid =
        f.computedPaid !== undefined
          ? f.computedPaid
          : feePayments
              .filter((p) => p.status === "VERIFIED")
              .reduce((sum, p) => sum + Number(p.paidAmount), 0);
      const effectivePaid =
        f.status === "PAID" && verifiedPaid === 0
          ? feeAmount
          : Math.min(feeAmount, verifiedPaid);
      const waivedAmount =
        f.computedWaived !== undefined
          ? f.computedWaived
          : f.status === "WAIVED"
            ? Math.max(
                Number(f.waivedAmount ?? 0),
                Math.max(0, feeAmount - effectivePaid),
              )
            : Math.min(
                Math.max(0, feeAmount - effectivePaid),
                Number(f.waivedAmount ?? 0),
              );
      const hasPendingPayment = feePayments.some((p) => p.status === "PENDING");
      const remaining =
        f.computedDue !== undefined
          ? f.computedDue
          : Math.max(0, feeAmount - effectivePaid - waivedAmount);
      const isOverdue =
        f.isOverdue !== undefined
          ? f.isOverdue
          : f.status !== "PAID" &&
            f.status !== "WAIVED" &&
            remaining > 0 &&
            new Date(f.dueDate).getTime() < nowStart;

      return {
        ...f,
        feeAmount,
        verifiedPaid: effectivePaid,
        waivedAmountNum: waivedAmount,
        concessionAmountNum: Number(f.concessionAmount ?? 0),
        grossAmountNum:
          f.grossAmount !== null && f.grossAmount !== undefined
            ? Number(f.grossAmount)
            : null,
        remaining,
        hasPendingPayment,
        isOverdue,
        displayStatus: isOverdue ? "OVERDUE" : f.status,
      };
    });
  }, [fees, nowStart]);

  const studentOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const f of fees) {
      if (f.student && !map.has(f.studentId)) {
        map.set(
          f.studentId,
          `${f.student.firstName} ${f.student.lastName ?? ""}`.trim(),
        );
      }
    }
    return [...map.entries()];
  }, [fees]);

  const kpis = useMemo(() => {
    let totalBilled = 0;
    let totalPaid = 0;
    let totalDue = 0;
    let overdueCount = 0;
    for (const f of enrichedFees) {
      const fullyWaivedUnpaid = f.status === "WAIVED" && f.verifiedPaid === 0;
      if (!fullyWaivedUnpaid) {
        totalBilled += f.feeAmount;
        totalPaid += Math.min(f.feeAmount, f.verifiedPaid);
        totalDue += f.remaining;
      }
      if (f.isOverdue) overdueCount += 1;
    }
    const pendingPaymentsCount = payments.filter(
      (p) => p.status === "PENDING",
    ).length;
    return {
      totalBilled,
      totalPaid,
      totalDue,
      overdueCount,
      pendingPaymentsCount,
    };
  }, [enrichedFees, payments]);

  const filteredFees = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return enrichedFees.filter((f) => {
      if (studentFilter !== "ALL" && String(f.studentId) !== studentFilter) {
        return false;
      }
      if (feeTypeFilter !== "ALL" && f.feeType !== feeTypeFilter) {
        return false;
      }
      if (
        classFilter !== "ALL" &&
        String(f.enrollment?.classId ?? f.enrollment?.class?.id ?? "") !==
          classFilter
      ) {
        return false;
      }
      if (
        sectionFilter !== "ALL" &&
        String(f.enrollment?.sectionId ?? f.enrollment?.section?.id ?? "") !==
          sectionFilter
      ) {
        return false;
      }
      if (statusFilter === "OVERDUE" && !f.isOverdue) return false;
      if (
        statusFilter !== "ALL" &&
        statusFilter !== "OVERDUE" &&
        f.status !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      const studentName = f.student
        ? `${f.student.firstName} ${f.student.lastName ?? ""} ${f.student.studentId}`.toLowerCase()
        : "";
      return (
        f.title.toLowerCase().includes(q) ||
        f.feeType.toLowerCase().includes(q) ||
        studentName.includes(q)
      );
    });
  }, [
    enrichedFees,
    searchText,
    statusFilter,
    feeTypeFilter,
    classFilter,
    sectionFilter,
    studentFilter,
  ]);

  const filteredPayments = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return payments.filter((p) => {
      if (studentFilter !== "ALL" && String(p.studentId) !== studentFilter) {
        return false;
      }
      if (!q) return true;
      const studentName = p.student
        ? `${p.student.firstName} ${p.student.lastName ?? ""}`.toLowerCase()
        : "";
      return (
        p.trxId.toLowerCase().includes(q) ||
        p.senderNumber.toLowerCase().includes(q) ||
        p.paymentMethod.toLowerCase().includes(q) ||
        (p.fee?.title ?? "").toLowerCase().includes(q) ||
        studentName.includes(q)
      );
    });
  }, [payments, searchText, studentFilter]);

  const mfsProviders = useMemo(
    () => [
      {
        method: "BKASH" as const,
        label: "bKash",
        number: schoolPaymentMethods?.bkashNumber ?? null,
        type: schoolPaymentMethods?.bkashType ?? "PERSONAL",
      },
      {
        method: "NAGAD" as const,
        label: "Nagad",
        number: schoolPaymentMethods?.nagadNumber ?? null,
        type: schoolPaymentMethods?.nagadType ?? "PERSONAL",
      },
      {
        method: "ROCKET" as const,
        label: "Rocket",
        number: schoolPaymentMethods?.rocketNumber ?? null,
        type: schoolPaymentMethods?.rocketType ?? "PERSONAL",
      },
    ],
    [schoolPaymentMethods],
  );

  if (feesQuery.isLoading)
    return (
      <LoadingState
        message={t("ফি ও পেমেন্ট তথ্য লোড হচ্ছে...", "Loading fees & payments...")}
      />
    );
  if (feesQuery.isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(
          feesQuery.error,
          t("ফির তথ্য লোড করা যায়নি", "Failed to load fees"),
        )}
        onRetry={() => feesQuery.refetch()}
      />
    );
  }

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t(`${label} কপি হয়েছে`, `${label} copied`));
    } catch {
      toast.error(
        t(`${label} কপি করা যায়নি`, `Failed to copy ${label.toLowerCase()}`),
      );
    }
  };

  const openPayModal = (
    fee: StudentFeeRecord,
    remainingBalance: number,
    defaultMethod?: StudentPaymentMethod,
  ) => {
    const firstConfigured =
      mfsProviders.find((p) => Boolean(p.number))?.method ??
      (canManage ? "CASH" : "BKASH");
    setPayFee(fee);
    setPayForm({
      paymentMethod: defaultMethod ?? firstConfigured,
      senderNumber: "",
      trxId: "",
      paidAmount: String(
        remainingBalance > 0 ? remainingBalance : Number(fee.amount),
      ),
      remarks: "",
    });
  };

  const hasConfiguredMfs = mfsProviders.some((p) => Boolean(p.number));

  const resetFeeForm = () => {
    setFeeForm({
      enrollmentId: "",
      feeType: "MONTHLY",
      title: "",
      amount: "",
      dueDate: "",
      billingMonth: "",
      examId: "",
      description: "",
    });
  };

  const resetBulkForm = () => {
    setBulkForm({
      classId: "",
      sectionId: "",
      academicYear: String(new Date().getFullYear()),
      feeType: "MONTHLY",
      title: "",
      amount: "",
      dueDate: "",
      billingMonth: "",
      examId: "",
      description: "",
    });
  };

  const closeCreateModal = () => {
    setCreateOpen(false);
    resetFeeForm();
  };

  const closeBulkModal = () => {
    setBulkOpen(false);
    resetBulkForm();
  };

  const handleCreateFee = async (e: React.FormEvent) => {
    e.preventDefault();
    const en = enrollments.find(
      (item) => item.id === Number(feeForm.enrollmentId),
    );
    if (!en) return;
    try {
      await createFeeMut.mutateAsync({
        studentId: en.studentId,
        enrollmentId: en.id,
        feeType: feeForm.feeType,
        title: feeForm.title.trim(),
        amount: Number(feeForm.amount),
        dueDate: feeForm.dueDate,
        ...(feeForm.feeType === "MONTHLY" && feeForm.billingMonth
          ? { billingMonth: feeForm.billingMonth }
          : {}),
        ...(feeForm.feeType === "EXAM" && feeForm.examId
          ? { examId: Number(feeForm.examId) }
          : {}),
        ...(feeForm.description.trim()
          ? { description: feeForm.description.trim() }
          : {}),
      });
      closeCreateModal();
    } catch {
      // Handled by mutation toast
    }
  };

  const handleBulkCreateFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkForm.classId) return;
    try {
      await bulkCreateFeeMut.mutateAsync({
        classId: Number(bulkForm.classId),
        ...(bulkForm.sectionId
          ? { sectionId: Number(bulkForm.sectionId) }
          : {}),
        ...(bulkForm.academicYear.trim()
          ? { academicYear: bulkForm.academicYear.trim() }
          : {}),
        feeType: bulkForm.feeType,
        title: bulkForm.title.trim(),
        amount: Number(bulkForm.amount),
        dueDate: bulkForm.dueDate,
        ...(bulkForm.feeType === "MONTHLY" && bulkForm.billingMonth
          ? { billingMonth: bulkForm.billingMonth }
          : {}),
        ...(bulkForm.feeType === "EXAM" && bulkForm.examId
          ? { examId: Number(bulkForm.examId) }
          : {}),
        ...(bulkForm.description.trim()
          ? { description: bulkForm.description.trim() }
          : {}),
      });
      closeBulkModal();
    } catch {
      // Handled by mutation toast
    }
  };

  const openEditFee = (fee: StudentFeeRecord) => {
    setEditFee(fee);
    setEditFeeForm({
      title: fee.title,
      amount: String(fee.amount),
      dueDate: fee.dueDate
        ? new Date(fee.dueDate).toISOString().slice(0, 10)
        : "",
      status: fee.storedStatus ?? fee.status,
      waivedAmount:
        Number(fee.waivedAmount ?? 0) > 0 ? String(fee.waivedAmount) : "",
      waiverReason: fee.waiverReason ?? "",
      description: fee.description ?? "",
    });
  };

  const handleUpdateFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editFee) return;
    const hadExistingWaiver = Number(editFee.waivedAmount ?? 0) > 0;
    const parsedWaived =
      editFeeForm.waivedAmount.trim() !== ""
        ? Number(editFeeForm.waivedAmount)
        : hadExistingWaiver && editFeeForm.status !== "WAIVED"
          ? 0
          : undefined;
    try {
      await updateFeeMut.mutateAsync({
        id: editFee.id,
        payload: {
          title: editFeeForm.title.trim(),
          amount: Number(editFeeForm.amount),
          dueDate: editFeeForm.dueDate,
          ...(isAdmin
            ? {
                status: editFeeForm.status,
                ...(parsedWaived !== undefined && Number.isFinite(parsedWaived)
                  ? { waivedAmount: parsedWaived }
                  : {}),
                waiverReason: editFeeForm.waiverReason.trim() || null,
              }
            : {}),
          description: editFeeForm.description.trim() || null,
        },
      });
      setEditFee(null);
    } catch {
      // Handled by mutation toast
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteFeeMut.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      // Handled by mutation toast
    }
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payFee) return;
    const isCash = payForm.paymentMethod === "CASH";
    try {
      await submitPayMut.mutateAsync({
        studentId: payFee.studentId,
        feeId: payFee.id,
        paymentMethod: payForm.paymentMethod,
        ...(!isCash
          ? {
              ...(payForm.senderNumber.trim()
                ? { senderNumber: payForm.senderNumber.trim() }
                : {}),
              trxId: payForm.trxId.trim().toUpperCase(),
            }
          : {}),
        paidAmount: Number(payForm.paidAmount || payFee.amount),
        ...(payForm.remarks.trim() ? { remarks: payForm.remarks.trim() } : {}),
      });
      setPayFee(null);
    } catch {
      // Handled by mutation toast
    }
  };

  const handleReject = async () => {
    if (!rejectId || rejectReason.trim().length < 3) return;
    try {
      await rejectPayMut.mutateAsync({
        id: rejectId,
        rejectionReason: rejectReason.trim(),
      });
      setRejectId(null);
      setRejectReason("");
    } catch {
      // Handled by mutation toast
    }
  };

  const heading = isGuardian
    ? t("সন্তানের ফি ও পেমেন্ট", "My Children's Fees & Payments")
    : isStudent
      ? t("আমার ফি ও পেমেন্ট", "My Fees & Payments")
      : t("শিক্ষার্থী ফি ও আদায়", "Student Fees & Collections");
  const subheading = isGuardian
    ? t(
        "টিউশন ইনভয়েস দেখুন, বিকাশ/নগদ/রকেট পেমেন্ট জমা দিন এবং যাচাইকৃত রসিদ প্রিন্ট করুন।",
        "View tuition invoices, submit bKash/Nagad/Rocket payments, and print verified receipts.",
      )
    : isStudent
      ? t(
          "আপনার ফি ইনভয়েস, বকেয়া এবং পেমেন্ট যাচাইয়ের অবস্থা দেখুন।",
          "Track your fee invoices, remaining balance, and payment verification status.",
        )
      : t(
          "একক বা শ্রেণিভিত্তিক ফি ইনভয়েস তৈরি করুন, ক্যাশ আদায় লিপিবদ্ধ করুন এবং মোবাইল ব্যাংকিং পেমেন্ট যাচাই করুন।",
          "Issue individual or class-wide invoices, record counter cash, and verify mobile banking payments.",
        );

  const statusText = (status: string) => {
    const entry = FEE_STATUS_LABELS[status];
    return entry ? (isBn ? entry.bn : entry.en) : status;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{heading}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subheading}</p>
        </div>
        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`${user?.role === "MANAGER" ? "/dashboard/manager/reports" : "/dashboard/admin/reports"}?tab=defaulters`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border bg-background px-3 text-sm font-medium hover:bg-muted"
            >
              <UserX className="h-4 w-4 text-amber-600" />
              {t("বকেয়া তালিকা", "Defaulters")}
            </Link>
            <Link
              href={`${user?.role === "MANAGER" ? "/dashboard/manager/reports" : "/dashboard/admin/reports"}?tab=fees`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border bg-background px-3 text-sm font-medium hover:bg-muted"
            >
              <FileDown className="h-4 w-4 text-primary" />
              {t("ক্লাস চার্ট / PDF", "Class Chart / PDF")}
            </Link>
            <Button
              variant="outline"
              onClick={() => setBulkOpen(true)}
              className="gap-1.5"
            >
              <Layers className="h-4 w-4" />
              {t("একসাথে ক্লাস ফি তৈরি", "Bulk Generate Class Fees")}
            </Button>
            <Button onClick={() => setCreateOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              {t("নতুন ফি ইনভয়েস", "Create Fee Invoice")}
            </Button>
          </div>
        )}
      </div>

      {/* KPI Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium uppercase text-muted-foreground">
            {t("মোট বিল", "Total Billed")}
          </p>
          <p className="mt-1 text-2xl font-bold">
            ৳{kpis.totalBilled.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium uppercase text-muted-foreground">
            {t("মোট আদায়", "Total Paid")}
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            ৳{kpis.totalPaid.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium uppercase text-muted-foreground">
            {t("মোট বকেয়া", "Remaining Due")}
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-700">
            ৳{kpis.totalDue.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium uppercase text-muted-foreground">
            {canManage
              ? t("পেন্ডিং যাচাই / মেয়াদোত্তীর্ণ", "Pending Reviews / Overdue")
              : t("মেয়াদোত্তীর্ণ / পেন্ডিং", "Overdue / Pending")}
          </p>
          <p className="mt-1 text-2xl font-bold">
            {canManage ? (
              <>
                <span
                  className={
                    kpis.pendingPaymentsCount > 0 ? "text-amber-600" : ""
                  }
                >
                  {kpis.pendingPaymentsCount}
                </span>
                <span className="mx-1.5 text-sm font-normal text-muted-foreground">
                  /
                </span>
                <span className={kpis.overdueCount > 0 ? "text-red-600" : ""}>
                  {kpis.overdueCount}
                </span>
              </>
            ) : (
              <>
                <span className={kpis.overdueCount > 0 ? "text-red-600" : ""}>
                  {kpis.overdueCount}
                </span>
                <span className="mx-1.5 text-sm font-normal text-muted-foreground">
                  /
                </span>
                <span
                  className={
                    kpis.pendingPaymentsCount > 0 ? "text-amber-600" : ""
                  }
                >
                  {kpis.pendingPaymentsCount}
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* Tabs + Search & Filters */}
      <div className="flex flex-col gap-3 border-b pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("fees")}
            className={`border-b-2 px-4 py-2 text-sm font-medium ${
              tab === "fees"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground"
            }`}
          >
            {t("ফি ইনভয়েস", "Fee Invoices")} ({filteredFees.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("payments")}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
              tab === "payments"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground"
            }`}
          >
            {t("পেমেন্ট তালিকা", "Payment Submissions")} ({filteredPayments.length}
            )
            {kpis.pendingPaymentsCount > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                {kpis.pendingPaymentsCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={
                tab === "fees"
                  ? t("শিক্ষার্থী বা ফি খুঁজুন...", "Search student or fee...")
                  : t("TrxID বা শিক্ষার্থী খুঁজুন...", "Search TrxID, student...")
              }
              className="h-9 w-52 pl-8 text-sm"
            />
          </div>
          {studentOptions.length > 1 && (
            <select
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              className="h-9 rounded-md border bg-background px-2.5 text-sm"
            >
              <option value="ALL">{t("সকল শিক্ষার্থী", "All Students")}</option>
              {studentOptions.map(([id, name]) => (
                <option key={id} value={String(id)}>
                  {name}
                </option>
              ))}
            </select>
          )}
          {tab === "fees" && (
            <>
              <select
                value={feeTypeFilter}
                onChange={(e) => setFeeTypeFilter(e.target.value)}
                className="h-9 rounded-md border bg-background px-2.5 text-sm"
              >
                <option value="ALL">{t("সকল ফির ধরন", "All Fee Types")}</option>
                {ALL_FEE_TYPES.map((ft) => (
                  <option key={ft.value} value={ft.value}>
                    {isBn ? ft.labelBn : ft.label}
                  </option>
                ))}
              </select>
              {canManage && activeClasses.length > 0 && (
                <>
                  <select
                    value={classFilter}
                    onChange={(e) => {
                      setClassFilter(e.target.value);
                      setSectionFilter("ALL");
                    }}
                    className="h-9 rounded-md border bg-background px-2.5 text-sm"
                  >
                    <option value="ALL">{t("সকল শ্রেণি", "All Classes")}</option>
                    {activeClasses.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {classFilter !== "ALL" && filterSections.length > 0 && (
                    <select
                      value={sectionFilter}
                      onChange={(e) => setSectionFilter(e.target.value)}
                      className="h-9 rounded-md border bg-background px-2.5 text-sm"
                    >
                      <option value="ALL">{t("সকল শাখা", "All Sections")}</option>
                      {filterSections.map((s) => (
                        <option key={s.id} value={String(s.id)}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  )}
                </>
              )}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-md border bg-background px-2.5 text-sm"
              >
                <option value="ALL">{t("সকল অবস্থা", "All Statuses")}</option>
                <option value="PENDING">{t("অপরিশোধিত", "Pending")}</option>
                <option value="PARTIAL">{t("আংশিক", "Partial")}</option>
                <option value="OVERDUE">{t("মেয়াদোত্তীর্ণ", "Overdue")}</option>
                <option value="PAID">{t("পরিশোধিত", "Paid")}</option>
                <option value="WAIVED">{t("মওকুফ", "Waived")}</option>
              </select>
            </>
          )}
        </div>
      </div>

      {/* Tab Content */}
      {tab === "fees" ? (
        filteredFees.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title={t("কোনো ফি ইনভয়েস পাওয়া যায়নি", "No matching fee invoices")}
            description={t(
              "শিক্ষার্থীদের টিউশন, পরীক্ষা ও অন্যান্য ফি ইনভয়েস এখানে দেখাবে।",
              "Issued student tuition, exam, and other fees will appear here.",
            )}
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">{t("শিক্ষার্থী", "Student")}</th>
                  <th className="px-4 py-3">{t("ফির বিবরণ", "Fee Title")}</th>
                  <th className="px-4 py-3">
                    {t("বিল / পরিশোধিত", "Billed / Paid")}
                  </th>
                  <th className="px-4 py-3">{t("বকেয়া", "Remaining")}</th>
                  <th className="px-4 py-3">{t("শেষ তারিখ", "Due Date")}</th>
                  <th className="px-4 py-3">{t("অবস্থা", "Status")}</th>
                  <th className="px-4 py-3 text-right">
                    {t("কার্যক্রম", "Action")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredFees.map((f) => (
                  <tr
                    key={f.id}
                    className={f.isOverdue ? "bg-red-50/30" : undefined}
                  >
                    <td className="px-4 py-3 font-medium">
                      {f.student
                        ? `${f.student.firstName} ${f.student.lastName ?? ""}`
                        : `${t("শিক্ষার্থী", "Student")} #${f.studentId}`}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{f.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {getFeeTypeLabel(f.feeType, isBn ? "bn" : "en")}
                        {f.description ? ` • ${f.description}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">
                        ৳{f.feeAmount.toLocaleString()}
                        {f.concessionAmountNum > 0 && (
                          <span className="ml-1.5 rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-800">
                            {f.concessionType
                              ? isBn
                                ? CONCESSION_TYPE_LABELS_I18N[f.concessionType]
                                    .bn
                                : CONCESSION_TYPE_LABELS_I18N[f.concessionType]
                                    .en
                              : t("ছাড়", "Discount")}{" "}
                            −৳{f.concessionAmountNum.toLocaleString()}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-emerald-700">
                        {t("আদায়:", "Paid:")} ৳{f.verifiedPaid.toLocaleString()}
                        {f.waivedAmountNum > 0 && (
                          <span className="ml-1.5 text-slate-600">
                            • {t("মওকুফ:", "Waived:")} ৳
                            {f.waivedAmountNum.toLocaleString()}
                          </span>
                        )}
                      </p>
                      {f.waiverReason && (
                        <p className="text-[10px] text-muted-foreground">
                          {t("মওকুফ কারণ:", "Waiver reason:")} {f.waiverReason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {f.remaining > 0 ? (
                        <span className="text-amber-700">
                          ৳{f.remaining.toLocaleString()}
                        </span>
                      ) : (
                        <span className="text-emerald-700">৳0</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={
                          f.isOverdue
                            ? "font-semibold text-red-600"
                            : "text-muted-foreground"
                        }
                      >
                        {new Date(f.dueDate).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getFeeBadgeClass(f.displayStatus)}`}
                        >
                          {statusText(f.displayStatus)}
                        </span>
                        {f.hasPendingPayment && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700">
                            <Clock className="h-3 w-3" />
                            {t("যাচাই অপেক্ষমাণ", "Review Pending")}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {f.status !== "PAID" && f.status !== "WAIVED" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openPayModal(f, f.remaining)}
                            className="gap-1"
                          >
                            {canManage ? (
                              <Banknote className="h-3.5 w-3.5" />
                            ) : (
                              <Smartphone className="h-3.5 w-3.5" />
                            )}
                            {canManage
                              ? t("আদায় / পেমেন্ট", "Record / Pay")
                              : t("পরিশোধ করুন", "Pay Now")}
                          </Button>
                        )}
                        {canManage && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEditFee(f)}
                            title={t("সম্পাদনা / মওকুফ", "Edit / Waive fee")}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {isAdmin && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteTarget(f)}
                            className="text-destructive"
                            title={t("ফি মুছুন", "Delete fee")}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : paymentsQuery.isLoading ? (
        <LoadingState
          message={t(
            "পেমেন্ট তালিকা লোড হচ্ছে...",
            "Loading payment submissions...",
          )}
        />
      ) : paymentsQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(
            paymentsQuery.error,
            t("পেমেন্ট তালিকা লোড করা যায়নি", "Failed to load payment submissions"),
          )}
          onRetry={() => paymentsQuery.refetch()}
        />
      ) : filteredPayments.length === 0 ? (
        <EmptyState
          icon={Smartphone}
          title={t("এখনো কোনো পেমেন্ট জমা হয়নি", "No payment submissions yet")}
          description={t(
            "বিকাশ, নগদ, রকেট এবং নগদ পেমেন্টসমূহ এখানে দেখা যাবে।",
            "Submitted bKash, Nagad, Rocket, and Cash payments will appear here.",
          )}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">
                  {t("শিক্ষার্থী ও ফি", "Student & Fee")}
                </th>
                <th className="px-4 py-3">
                  {t("মাধ্যম ও TrxID", "Method & TrxID")}
                </th>
                <th className="px-4 py-3">{t("প্রেরক", "Sender")}</th>
                <th className="px-4 py-3">{t("পরিমাণ", "Amount")}</th>
                <th className="px-4 py-3">{t("অবস্থা", "Status")}</th>
                <th className="px-4 py-3 text-right">
                  {t("কার্যক্রম", "Action")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredPayments.map((p) => {
                const parentFee = enrichedFees.find((f) => f.id === p.feeId);
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium">
                      {p.student
                        ? `${p.student.firstName} ${p.student.lastName ?? ""}`
                        : `${t("শিক্ষার্থী", "Student")} #${p.studentId}`}
                      <p className="text-xs text-muted-foreground">
                        {p.fee?.title ?? ""}
                      </p>
                      {p.status === "REJECTED" && p.rejectionReason && (
                        <div className="mt-1.5 flex items-start gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>
                            {t("বাতিলের কারণ:", "Rejected:")} {p.rejectionReason}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold">{p.paymentMethod}</span>
                      <p className="font-mono text-xs text-muted-foreground">
                        {p.trxId}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {p.senderNumber}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      ৳{Number(p.paidAmount).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getFeeBadgeClass(p.status)}`}
                      >
                        {statusText(p.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {canManage && p.status === "PENDING" && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => verifyPayMut.mutate(p.id)}
                              disabled={verifyPayMut.isPending}
                              className="gap-1"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {t("যাচাই", "Verify")}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setRejectId(p.id)}
                              className="gap-1"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              {t("বাতিল", "Reject")}
                            </Button>
                          </>
                        )}
                        {p.status === "VERIFIED" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setReceiptPayment(p)}
                            className="h-8 gap-1 px-2.5 text-xs"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            {t("রসিদ", "Receipt")}
                          </Button>
                        )}
                        {p.status === "REJECTED" &&
                          parentFee &&
                          parentFee.status !== "PAID" &&
                          parentFee.status !== "WAIVED" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                openPayModal(
                                  parentFee,
                                  parentFee.remaining,
                                  p.paymentMethod === "CASH" && !canManage
                                    ? "BKASH"
                                    : p.paymentMethod,
                                )
                              }
                              className="h-8 gap-1 px-2.5 text-xs"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              {t("পুনরায় জমা", "Resubmit")}
                            </Button>
                          )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Single Fee Create Modal */}
      <Modal
        open={createOpen}
        onClose={closeCreateModal}
        title={t("নতুন শিক্ষার্থী ফি ইনভয়েস", "Create Student Fee Invoice")}
      >
        <form onSubmit={handleCreateFee} className="space-y-4">
          <div className="space-y-1">
            <Label>{t("ভর্তিকৃত শিক্ষার্থী", "Enrolled Student")}</Label>
            <select
              required
              value={feeForm.enrollmentId}
              onChange={(e) =>
                setFeeForm({ ...feeForm, enrollmentId: e.target.value })
              }
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="">
                {t("শিক্ষার্থী নির্বাচন করুন...", "Select enrollment...")}
              </option>
              {enrollments.map((en) => (
                <option key={en.id} value={en.id}>
                  {en.student
                    ? `${en.student.firstName} ${en.student.lastName ?? ""} (${en.class?.name ?? ""})`
                    : `${t("ভর্তি", "Enrollment")} #${en.id}`}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>{t("ফির ধরন", "Fee Type")}</Label>
              <select
                value={feeForm.feeType}
                onChange={(e) => {
                  const nextType = e.target.value as FeeType;
                  setFeeForm({
                    ...feeForm,
                    feeType: nextType,
                    billingMonth:
                      nextType === "MONTHLY" ? feeForm.billingMonth : "",
                    examId: nextType === "EXAM" ? feeForm.examId : "",
                  });
                }}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                {ALL_FEE_TYPES.map((ft) => (
                  <option key={ft.value} value={ft.value}>
                    {isBn ? ft.labelBn : ft.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>{t("টাকার পরিমাণ (৳)", "Amount (BDT)")}</Label>
              <Input
                type="number"
                min={1}
                step="0.01"
                required
                value={feeForm.amount}
                onChange={(e) =>
                  setFeeForm({ ...feeForm, amount: e.target.value })
                }
              />
            </div>
          </div>
          {(feeForm.feeType === "MONTHLY" || feeForm.feeType === "EXAM") && (
            <div className="grid gap-3 sm:grid-cols-2">
              {feeForm.feeType === "MONTHLY" && (
                <div className="space-y-1">
                  <Label>
                    {t("বিলিং মাস (ঐচ্ছিক)", "Billing Month (Optional)")}
                  </Label>
                  <Input
                    type="month"
                    value={feeForm.billingMonth}
                    onChange={(e) =>
                      setFeeForm({ ...feeForm, billingMonth: e.target.value })
                    }
                  />
                </div>
              )}
              {feeForm.feeType === "EXAM" && (
                <div className="space-y-1">
                  <Label>
                    {t("সংশ্লিষ্ট পরীক্ষা (ঐচ্ছিক)", "Linked Exam (Optional)")}
                  </Label>
                  <select
                    value={feeForm.examId}
                    onChange={(e) =>
                      setFeeForm({ ...feeForm, examId: e.target.value })
                    }
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="">
                      {t("পরীক্ষা নির্বাচন...", "Select exam...")}
                    </option>
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>{t("শিরোনাম", "Title")}</Label>
              <Input
                required
                placeholder={t("নভেম্বর মাসিক বেতন", "November Tuition Fee")}
                value={feeForm.title}
                onChange={(e) =>
                  setFeeForm({ ...feeForm, title: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>{t("শেষ তারিখ", "Due Date")}</Label>
              <Input
                type="date"
                required
                value={feeForm.dueDate}
                onChange={(e) =>
                  setFeeForm({ ...feeForm, dueDate: e.target.value })
                }
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label>{t("বিবরণ (ঐচ্ছিক)", "Description (Optional)")}</Label>
            <Textarea
              rows={2}
              value={feeForm.description}
              onChange={(e) =>
                setFeeForm({ ...feeForm, description: e.target.value })
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={closeCreateModal}>
              {t("বাতিল", "Cancel")}
            </Button>
            <Button type="submit" disabled={createFeeMut.isPending}>
              {createFeeMut.isPending
                ? t("তৈরি হচ্ছে...", "Creating...")
                : t("ফি তৈরি করুন", "Create Fee")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Bulk Generate Class Fees Modal */}
      <Modal
        open={bulkOpen}
        onClose={closeBulkModal}
        title={t("একসাথে ক্লাস ফি তৈরি করুন", "Bulk Generate Class Fees")}
        description={t(
          "একটি শ্রেণির সকল সক্রিয় শিক্ষার্থীর জন্য স্বয়ংক্রিয়ভাবে ইনভয়েস তৈরি করুন (আগে তৈরি থাকলে বাদ যাবে)।",
          "Automatically issue invoices to all active enrolled students in a class (existing duplicates are skipped).",
        )}
      >
        <form onSubmit={handleBulkCreateFee} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>{t("শ্রেণি", "Class")}</Label>
              <select
                required
                value={bulkForm.classId}
                onChange={(e) =>
                  setBulkForm({
                    ...bulkForm,
                    classId: e.target.value,
                    sectionId: "",
                  })
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">
                  {t("শ্রেণি নির্বাচন করুন...", "Select class...")}
                </option>
                {activeClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>{t("শাখা (ঐচ্ছিক)", "Section (Optional)")}</Label>
              <select
                value={bulkForm.sectionId}
                onChange={(e) =>
                  setBulkForm({ ...bulkForm, sectionId: e.target.value })
                }
                disabled={!bulkForm.classId}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-50"
              >
                <option value="">{t("সকল শাখা", "All sections")}</option>
                {activeSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>{t("শিক্ষাবর্ষ", "Academic Year")}</Label>
              <Input
                value={bulkForm.academicYear}
                onChange={(e) =>
                  setBulkForm({ ...bulkForm, academicYear: e.target.value })
                }
                placeholder="2026"
              />
            </div>
            <div className="space-y-1">
              <Label>{t("ফির ধরন", "Fee Type")}</Label>
              <select
                value={bulkForm.feeType}
                onChange={(e) => {
                  const nextType = e.target.value as FeeType;
                  setBulkForm({
                    ...bulkForm,
                    feeType: nextType,
                    billingMonth:
                      nextType === "MONTHLY" ? bulkForm.billingMonth : "",
                    examId: nextType === "EXAM" ? bulkForm.examId : "",
                  });
                }}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                {ALL_FEE_TYPES.map((ft) => (
                  <option key={ft.value} value={ft.value}>
                    {isBn ? ft.labelBn : ft.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>{t("টাকার পরিমাণ (৳)", "Amount (BDT)")}</Label>
              <Input
                type="number"
                min={1}
                step="0.01"
                required
                value={bulkForm.amount}
                onChange={(e) =>
                  setBulkForm({ ...bulkForm, amount: e.target.value })
                }
              />
            </div>
          </div>
          {(bulkForm.feeType === "MONTHLY" || bulkForm.feeType === "EXAM") && (
            <div className="grid gap-3 sm:grid-cols-2">
              {bulkForm.feeType === "MONTHLY" && (
                <div className="space-y-1">
                  <Label>
                    {t("বিলিং মাস (ঐচ্ছিক)", "Billing Month (Optional)")}
                  </Label>
                  <Input
                    type="month"
                    value={bulkForm.billingMonth}
                    onChange={(e) =>
                      setBulkForm({
                        ...bulkForm,
                        billingMonth: e.target.value,
                      })
                    }
                  />
                </div>
              )}
              {bulkForm.feeType === "EXAM" && (
                <div className="space-y-1">
                  <Label>
                    {t("সংশ্লিষ্ট পরীক্ষা (ঐচ্ছিক)", "Linked Exam (Optional)")}
                  </Label>
                  <select
                    value={bulkForm.examId}
                    onChange={(e) =>
                      setBulkForm({ ...bulkForm, examId: e.target.value })
                    }
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="">
                      {t("পরীক্ষা নির্বাচন...", "Select exam...")}
                    </option>
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>{t("ইনভয়েস শিরোনাম", "Invoice Title")}</Label>
              <Input
                required
                placeholder={t(
                  "ডিসেম্বর ২০২৬ মাসিক বেতন",
                  "December 2026 Monthly Fee",
                )}
                value={bulkForm.title}
                onChange={(e) =>
                  setBulkForm({ ...bulkForm, title: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>{t("শেষ তারিখ", "Due Date")}</Label>
              <Input
                type="date"
                required
                value={bulkForm.dueDate}
                onChange={(e) =>
                  setBulkForm({ ...bulkForm, dueDate: e.target.value })
                }
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={closeBulkModal}>
              {t("বাতিল", "Cancel")}
            </Button>
            <Button type="submit" disabled={bulkCreateFeeMut.isPending}>
              {bulkCreateFeeMut.isPending
                ? t("তৈরি হচ্ছে...", "Generating...")
                : t("ইনভয়েস তৈরি করুন", "Generate Invoices")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Submit Payment / Record Cash Modal */}
      <Modal
        open={Boolean(payFee)}
        onClose={() => setPayFee(null)}
        title={
          canManage
            ? t("ফি পেমেন্ট লিপিবদ্ধ / জমা দিন", "Record / Submit Fee Payment")
            : t("ফি পেমেন্ট জমা দিন", "Submit Fee Payment")
        }
        description={
          payFee
            ? `${payFee.title} — ${t("ইনভয়েস", "Invoice")} ৳${Number(payFee.amount).toLocaleString()}`
            : ""
        }
      >
        <form onSubmit={handlePaySubmit} className="space-y-4">
          {payForm.paymentMethod !== "CASH" && schoolPaymentMethods && (
            <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
              <p className="text-xs font-semibold text-foreground">
                {t(
                  "প্রতিষ্ঠানের মোবাইল ব্যাংকিং নম্বরসমূহ",
                  "School Mobile Banking Receiver Numbers",
                )}
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {mfsProviders.map((item) => (
                  <div
                    key={item.method}
                    className={`rounded-lg border bg-background p-2.5 text-left transition ${
                      !item.number
                        ? "opacity-50"
                        : payForm.paymentMethod === item.method
                          ? "border-primary ring-1 ring-primary"
                          : "hover:bg-muted/50"
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!item.number}
                      onClick={() =>
                        item.number &&
                        setPayForm({ ...payForm, paymentMethod: item.method })
                      }
                      className="flex w-full items-center justify-between gap-1 text-left disabled:cursor-not-allowed"
                    >
                      <span className="text-xs font-semibold">
                        {item.label}
                      </span>
                      <span className="rounded bg-muted px-1 py-0.5 text-[9px] text-muted-foreground">
                        {ACCOUNT_TYPE_LABEL[item.type]
                          ? isBn
                            ? ACCOUNT_TYPE_LABEL[item.type].bn
                            : ACCOUNT_TYPE_LABEL[item.type].en
                          : item.type}
                      </span>
                    </button>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <p className="font-mono text-[11px] text-foreground">
                        {item.number ?? t("সেট করা নেই", "Not configured")}
                      </p>
                      {item.number && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              item.number as string,
                              `${item.label} ${t("নম্বর", "number")}`,
                            )
                          }
                          className="rounded border p-0.5 text-muted-foreground hover:bg-muted"
                          title={t(
                            `${item.label} কপি করুন`,
                            `Copy ${item.label}`,
                          )}
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {schoolPaymentMethods.feePaymentInstruction && (
                <p className="text-[11px] leading-4 text-muted-foreground">
                  {schoolPaymentMethods.feePaymentInstruction}
                </p>
              )}
            </div>
          )}

          <div className="space-y-1">
            <Label>{t("পেমেন্ট মাধ্যম", "Payment Method")}</Label>
            <select
              value={payForm.paymentMethod}
              onChange={(e) =>
                setPayForm({
                  ...payForm,
                  paymentMethod: e.target.value as StudentPaymentMethod,
                })
              }
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              {canManage && (
                <>
                  <option value="CASH">
                    {t(
                      "নগদ (অফিস কাউন্টার — তাৎক্ষণিক যাচাইকৃত)",
                      "Cash (Office Counter — Instant Verified)",
                    )}
                  </option>
                  <option value="BANK_TRANSFER">
                    {t("ব্যাংক ট্রান্সফার", "Bank Transfer")}
                  </option>
                  <option value="CHEQUE">{t("চেক", "Cheque")}</option>
                </>
              )}
              {mfsProviders.map((item) => (
                <option
                  key={item.method}
                  value={item.method}
                  disabled={!item.number && !canManage}
                >
                  {item.label}
                  {!item.number ? t(" (সেট করা নেই)", " (Not configured)") : ""}
                </option>
              ))}
            </select>
          </div>

          {payForm.paymentMethod !== "CASH" && (
            <div className="grid gap-3 sm:grid-cols-2">
              {(payForm.paymentMethod === "BKASH" ||
                payForm.paymentMethod === "NAGAD" ||
                payForm.paymentMethod === "ROCKET") && (
                <div className="space-y-1">
                  <Label>{t("প্রেরকের নম্বর", "Sender Number")}</Label>
                  <Input
                    required
                    placeholder="01XXXXXXXXX"
                    value={payForm.senderNumber}
                    onChange={(e) =>
                      setPayForm({ ...payForm, senderNumber: e.target.value })
                    }
                  />
                </div>
              )}
              <div
                className={`space-y-1 ${
                  payForm.paymentMethod === "BANK_TRANSFER" ||
                  payForm.paymentMethod === "CHEQUE"
                    ? "sm:col-span-2"
                    : ""
                }`}
              >
                <Label>
                  {payForm.paymentMethod === "BANK_TRANSFER"
                    ? t("ব্যাংক রেফারেন্স নম্বর", "Bank Transfer Reference No")
                    : payForm.paymentMethod === "CHEQUE"
                      ? t("চেক নম্বর", "Cheque Number")
                      : t("ট্রানজেকশন আইডি (TrxID)", "Transaction ID (TrxID)")}
                </Label>
                <Input
                  required
                  placeholder={
                    payForm.paymentMethod === "CHEQUE"
                      ? "e.g. CHQ-40291"
                      : "e.g. 9K2L8M4N"
                  }
                  className="font-mono uppercase"
                  value={payForm.trxId}
                  onChange={(e) =>
                    setPayForm({
                      ...payForm,
                      trxId: e.target.value.toUpperCase(),
                    })
                  }
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <Label>{t("পরিশোধিত টাকা (৳)", "Paid Amount (BDT)")}</Label>
            <Input
              type="number"
              min={1}
              step="0.01"
              required
              value={payForm.paidAmount}
              onChange={(e) =>
                setPayForm({ ...payForm, paidAmount: e.target.value })
              }
            />
          </div>

          <div className="space-y-1">
            <Label>{t("মন্তব্য (ঐচ্ছিক)", "Remarks (Optional)")}</Label>
            <Textarea
              rows={2}
              placeholder={
                payForm.paymentMethod === "CASH"
                  ? t(
                      "যেমন: হিসাব শাখায় নগদ গ্রহণ",
                      "e.g. Received at accounts desk",
                    )
                  : t("ঐচ্ছিক নোট", "Optional note")
              }
              value={payForm.remarks}
              onChange={(e) =>
                setPayForm({ ...payForm, remarks: e.target.value })
              }
            />
          </div>

          {!canManage && !hasConfiguredMfs && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {t(
                "প্রতিষ্ঠানের কোনো মোবাইল ব্যাংকিং অ্যাকাউন্ট এখনো সেট করা হয়নি। অনলাইন পেমেন্ট জমা দেওয়ার আগে অফিসের সাথে যোগাযোগ করুন।",
                "No school mobile banking account is configured yet. Please contact the school office before submitting an online payment.",
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPayFee(null)}
            >
              {t("বাতিল", "Cancel")}
            </Button>
            <Button
              type="submit"
              disabled={
                submitPayMut.isPending || (!canManage && !hasConfiguredMfs)
              }
            >
              {submitPayMut.isPending
                ? t("প্রক্রিয়াধীন...", "Processing...")
                : payForm.paymentMethod === "CASH"
                  ? t("নগদ পেমেন্ট সংরক্ষণ করুন", "Record Cash Payment")
                  : t("পেমেন্ট জমা দিন", "Submit Payment")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reject Payment Modal */}
      <Modal
        open={Boolean(rejectId)}
        onClose={() => {
          setRejectId(null);
          setRejectReason("");
        }}
        title={t("পেমেন্ট বাতিল করুন", "Reject Student Payment")}
      >
        <div className="space-y-4">
          <Textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder={t(
              "এই TrxID বাতিল করার কারণ লিখুন (কমপক্ষে ৩ অক্ষর)...",
              "Reason for rejecting this TrxID (min 3 characters)...",
            )}
            rows={3}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setRejectId(null);
                setRejectReason("");
              }}
            >
              {t("বাতিল", "Cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleReject()}
              disabled={
                rejectReason.trim().length < 3 || rejectPayMut.isPending
              }
            >
              {t("বাতিল নিশ্চিত করুন", "Confirm Reject")}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit / Waive Fee Modal */}
      <Modal
        open={Boolean(editFee)}
        onClose={() => setEditFee(null)}
        title={t("ফি সম্পাদনা / মওকুফ করুন", "Edit / Waive Student Fee")}
      >
        {(() => {
          const editFeeEnriched = editFee
            ? enrichedFees.find((f) => f.id === editFee.id)
            : undefined;
          const editRemainingDue = editFeeEnriched
            ? editFeeEnriched.remaining
            : editFee
              ? Math.max(
                  0,
                  Number(editFee.computedDue ?? Number(editFee.amount)),
                )
              : 0;
          return (
            <form onSubmit={handleUpdateFee} className="space-y-4">
              <div className="space-y-1">
                <Label>{t("শিরোনাম", "Title")}</Label>
                <Input
                  required
                  value={editFeeForm.title}
                  onChange={(e) =>
                    setEditFeeForm({ ...editFeeForm, title: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>{t("টাকার পরিমাণ (৳)", "Amount (BDT)")}</Label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={editFeeForm.amount}
                    onChange={(e) =>
                      setEditFeeForm({ ...editFeeForm, amount: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t("অবস্থা", "Status")}</Label>
                  <select
                    value={
                      editRemainingDue > 0 && editFeeForm.status === "PAID"
                        ? "PENDING"
                        : editFeeForm.status
                    }
                    disabled={!isAdmin}
                    onChange={(e) =>
                      setEditFeeForm({
                        ...editFeeForm,
                        status: e.target.value as FeeStatus,
                      })
                    }
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-60"
                  >
                    <option value="PENDING">{t("অপরিশোধিত", "Pending")}</option>
                    <option value="PARTIAL">{t("আংশিক", "Partial")}</option>
                    <option value="OVERDUE">
                      {t("মেয়াদোত্তীর্ণ", "Overdue")}
                    </option>
                    {editRemainingDue <= 0 && (
                      <option value="PAID">{t("পরিশোধিত", "Paid")}</option>
                    )}
                    <option value="WAIVED">
                      {t("মওকুফ (বাকি টাকা মওকুফ)", "Waived (Remaining Forgiven)")}
                    </option>
                  </select>
                </div>
              </div>
              {editFee && editRemainingDue > 0 && canManage && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-xs text-emerald-950">
                  <p className="min-w-0 flex-1">
                    {t(
                      "ফি পরিশোধিত হিসেবে দেখাতে এবং রশিদ (RCP-) ও আয়ের খাতায় যুক্ত করতে পেমেন্ট রেকর্ড করুন।",
                      "To mark this fee paid with an official RCP- receipt and record it in Income & Cash ledgers, record a payment instead.",
                    )}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const target = editFee;
                      setEditFee(null);
                      openPayModal(target, editRemainingDue, "CASH");
                    }}
                    className="h-8 gap-1.5 border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100"
                  >
                    <Banknote className="h-3.5 w-3.5" />
                    {t("নগদ / ব্যাংক পেমেন্ট নিন", "Record Cash / Bank Payment")}
                  </Button>
                </div>
              )}
              {isAdmin ? (
                <div className="grid gap-3 rounded-xl border bg-muted/20 p-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>
                      {t("আংশিক / পূর্ণ মওকুফ (৳)", "Waived Amount (৳)")}
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="0"
                      value={editFeeForm.waivedAmount}
                      onChange={(e) =>
                        setEditFeeForm({
                          ...editFeeForm,
                          waivedAmount: e.target.value,
                        })
                      }
                    />
                    <p className="text-[10px] text-muted-foreground">
                      {t(
                        "আগে পরিশোধিত টাকা অক্ষুণ্ণ রেখে বাকি টাকা মওকুফ করুন।",
                        "Waive remaining balance while preserving previously verified payments.",
                      )}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label>{t("মওকুফের কারণ", "Waiver Reason")}</Label>
                    <Input
                      placeholder={t(
                        "যেমন: এতিম / আর্থিক অসচ্ছলতা / মুহতামিমের অনুমোদন",
                        "e.g. Orphan / financial hardship / Principal approval",
                      )}
                      value={editFeeForm.waiverReason}
                      onChange={(e) =>
                        setEditFeeForm({
                          ...editFeeForm,
                          waiverReason: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              ) : (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {t(
                    "আংশিক বা পূর্ণ ফি মওকুফ (Waiver) অনুমোদনের ক্ষমতা শুধু School Admin-এর।",
                    "Only the School Admin can approve partial or full fee waivers.",
                  )}
                </p>
              )}
              <div className="space-y-1">
                <Label>{t("শেষ তারিখ", "Due Date")}</Label>
                <Input
                  type="date"
                  required
                  value={editFeeForm.dueDate}
                  onChange={(e) =>
                    setEditFeeForm({ ...editFeeForm, dueDate: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>
                  {t("বিবরণ / নোট (ঐচ্ছিক)", "Description / Notes (Optional)")}
                </Label>
                <Textarea
                  rows={2}
                  placeholder={t(
                    "ঐচ্ছিক নোট বা মওকুফের বিবরণ...",
                    "Optional notes or waiver reason...",
                  )}
                  value={editFeeForm.description}
                  onChange={(e) =>
                    setEditFeeForm({
                      ...editFeeForm,
                      description: e.target.value,
                    })
                  }
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditFee(null)}
                >
                  {t("বাতিল", "Cancel")}
                </Button>
                <Button type="submit" disabled={updateFeeMut.isPending}>
                  {updateFeeMut.isPending
                    ? t("সংরক্ষণ হচ্ছে...", "Saving...")
                    : t("পরিবর্তন সংরক্ষণ করুন", "Save Changes")}
                </Button>
              </div>
            </form>
          );
        })()}
      </Modal>

      {/* Delete Fee Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={t("ফি ইনভয়েস মুছুন", "Delete Fee Invoice")}
        description={t(
          `আপনি কি নিশ্চিত "${deleteTarget?.title ?? ""}" (৳${Number(deleteTarget?.amount ?? 0).toLocaleString()}) মুছতে চান?`,
          `Are you sure you want to delete "${deleteTarget?.title ?? ""}" (৳${Number(deleteTarget?.amount ?? 0).toLocaleString()})?`,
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
            disabled={deleteFeeMut.isPending}
            onClick={() => void handleConfirmDelete()}
          >
            {deleteFeeMut.isPending
              ? t("মুছে ফেলা হচ্ছে...", "Deleting...")
              : t("মুছে ফেলুন", "Confirm Delete")}
          </Button>
        </div>
      </Modal>

      {/* Printable Fee Receipt Modal */}
      <Modal
        open={Boolean(receiptPayment)}
        onClose={() => setReceiptPayment(null)}
        title={t("ফি পেমেন্ট রসিদ", "Fee Payment Receipt")}
        description={`${t("অফিসিয়াল রসিদ নং", "Official receipt #")}${receiptPayment?.receiptNo ?? `FEE-${receiptPayment?.id ?? ""}`}`}
      >
        {receiptPayment && (
          <div className="space-y-4 text-sm">
            <div className="space-y-2 rounded-xl border bg-muted/20 p-4">
              <div className="border-b pb-2 text-center">
                <p className="text-base font-bold">
                  {t("অফিসিয়াল ফি পেমেন্ট রসিদ", "Official Fee Payment Receipt")}
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  {t("রসিদ #", "Receipt #")}
                  {receiptPayment.receiptNo ?? `FEE-${receiptPayment.id}`}
                </p>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("রসিদ নং", "Receipt No")}
                </span>
                <span className="font-mono font-semibold">
                  {receiptPayment.receiptNo ?? `FEE-${receiptPayment.id}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("শিক্ষার্থী", "Student")}
                </span>
                <span className="font-medium">
                  {receiptPayment.student
                    ? `${receiptPayment.student.firstName} ${receiptPayment.student.lastName ?? ""} (${receiptPayment.student.studentId})`
                    : `${t("শিক্ষার্থী", "Student")} #${receiptPayment.studentId}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("ফি ইনভয়েস", "Fee Invoice")}
                </span>
                <span className="font-medium">
                  {receiptPayment.fee?.title ??
                    `${t("ফি", "Fee")} #${receiptPayment.feeId}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("মাধ্যম", "Method")}
                </span>
                <span className="font-medium">
                  {receiptPayment.paymentMethod}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("TrxID / রেফারেন্স", "TrxID / Ref")}
                </span>
                <span className="font-mono font-semibold">
                  {receiptPayment.trxId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("তারিখ", "Date")}
                </span>
                <span>
                  {new Date(
                    receiptPayment.verifiedAt ?? receiptPayment.paidAt,
                  ).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between border-t pt-2 text-base font-bold">
                <span>{t("পরিশোধিত টাকা", "Amount Paid")}</span>
                <span>
                  ৳{Number(receiptPayment.paidAmount).toLocaleString()} BDT
                </span>
              </div>
            </div>
            <div className="no-print flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setReceiptPayment(null)}
              >
                {t("বন্ধ করুন", "Close")}
              </Button>
              <Button
                type="button"
                onClick={triggerSheetPdfPrint}
                className="gap-1.5"
              >
                <Printer className="h-4 w-4" />
                {t("প্রিন্ট / PDF সংরক্ষণ", "Print / Save PDF")}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Dedicated Modal-Free Print Target for Fee Receipt (prevents fixed-modal clipping) */}
      {receiptPayment && (
        <div
          id="printable-sheet"
          className="print-only space-y-3 rounded-xl border p-6 text-sm"
        >
          <div className="border-b pb-3 text-center">
            <p className="text-lg font-bold">
              {t("অফিসিয়াল ফি পেমেন্ট রসিদ", "Official Fee Payment Receipt")}
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              {t("রসিদ #", "Receipt #")}
              {receiptPayment.receiptNo ?? `FEE-${receiptPayment.id}`}
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>{t("শিক্ষার্থী", "Student")}</span>
              <span className="font-medium">
                {receiptPayment.student
                  ? `${receiptPayment.student.firstName} ${receiptPayment.student.lastName ?? ""} (${receiptPayment.student.studentId})`
                  : `${t("শিক্ষার্থী", "Student")} #${receiptPayment.studentId}`}
              </span>
            </div>
            <div className="flex justify-between">
              <span>{t("ফি ইনভয়েস", "Fee Invoice")}</span>
              <span className="font-medium">
                {receiptPayment.fee?.title ??
                  `${t("ফি", "Fee")} #${receiptPayment.feeId}`}
              </span>
            </div>
            <div className="flex justify-between">
              <span>{t("পেমেন্ট মাধ্যম", "Payment Method")}</span>
              <span className="font-medium">
                {receiptPayment.paymentMethod}
              </span>
            </div>
            <div className="flex justify-between">
              <span>{t("TrxID / রেফারেন্স", "TrxID / Reference")}</span>
              <span className="font-mono font-semibold">
                {receiptPayment.trxId}
              </span>
            </div>
            <div className="flex justify-between">
              <span>{t("তারিখ", "Date")}</span>
              <span>
                {new Date(
                  receiptPayment.verifiedAt ?? receiptPayment.paidAt,
                ).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <span>{t("পরিশোধিত টাকা", "Amount Paid")}</span>
              <span>
                ৳{Number(receiptPayment.paidAmount).toLocaleString()} BDT
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 pt-10 text-center text-xs">
            <div className="mx-auto w-44 border-t border-slate-400 pt-1">
              {t("অভিভাবক / প্রদানকারী", "Guardian / Payer")}
            </div>
            <div className="mx-auto w-44 border-t border-slate-400 pt-1">
              {t("হিসাবরক্ষক / গ্রহণকারী", "Authorized Receiver")}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { Pencil, Plus, Wallet } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/modals/modal";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useCreateSalaryPayment,
  useCreateTeacherSalary,
  useTeacherSalaries,
  useUpdateTeacherSalary,
} from "@/features/salaries/hooks";
import type {
  SalaryPaymentMethod,
  TeacherSalaryRecord,
} from "@/features/salaries/types";
import { useTeachers } from "@/features/teachers/hooks";
import { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { useLanguage } from "@/providers/language-provider";

export function SalariesWorkspace() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const schoolId = user?.schoolId ?? 0;
  const canManage = user?.role === "ADMIN" || user?.role === "MANAGER";

  const {
    data: salaries = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useTeacherSalaries(schoolId);
  const { data: teachers = [] } = useTeachers(canManage ? schoolId : 0);

  const createSalMut = useCreateTeacherSalary(schoolId);
  const updateSalMut = useUpdateTeacherSalary(schoolId);
  const paySalMut = useCreateSalaryPayment(schoolId);

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<TeacherSalaryRecord | null>(
    null,
  );
  const [payTarget, setPayTarget] = useState<TeacherSalaryRecord | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<SalaryPaymentMethod>("BANK");

  const [form, setForm] = useState({
    teacherId: "",
    month: String(new Date().getMonth() + 1),
    year: String(new Date().getFullYear()),
    basicSalary: "",
    bonus: "0",
    deduction: "0",
  });

  const [editForm, setEditForm] = useState({
    basicSalary: "",
    allowance: "0",
    deduction: "0",
    remarks: "",
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createSalMut.mutateAsync({
      teacherId: Number(form.teacherId),
      month: Number(form.month),
      year: Number(form.year),
      basicSalary: Number(form.basicSalary),
      bonus: Number(form.bonus) || 0,
      deduction: Number(form.deduction) || 0,
    });
    setCreateOpen(false);
    setForm((prev) => ({
      ...prev,
      basicSalary: "",
      bonus: "0",
      deduction: "0",
    }));
  };

  const openEdit = (s: TeacherSalaryRecord) => {
    setEditTarget(s);
    setEditForm({
      basicSalary: String(s.basicSalary),
      allowance: String(s.bonus ?? 0),
      deduction: String(s.deduction ?? 0),
      remarks: s.remarks ?? "",
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    await updateSalMut.mutateAsync({
      id: editTarget.id,
      payload: {
        basicSalary: Number(editForm.basicSalary),
        allowance: Number(editForm.allowance) || 0,
        deduction: Number(editForm.deduction) || 0,
        ...(editForm.remarks.trim()
          ? { remarks: editForm.remarks.trim() }
          : {}),
      },
    });
    setEditTarget(null);
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    await paySalMut.mutateAsync({
      teacherId: payTarget.teacherId,
      salaryId: payTarget.id,
      amount: Number(payAmount || payTarget.netSalary),
      paymentMethod: payMethod,
    });
    setPayTarget(null);
  };

  if (isLoading)
    return (
      <LoadingState
        message={t("শিক্ষক বেতন তথ্য লোড হচ্ছে...", "Loading teacher salaries...")}
      />
    );
  if (isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(
          error,
          t("বেতন তথ্য লোড করা যায়নি", "Failed to load salaries"),
        )}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {t("শিক্ষক বেতন (Teacher Payroll)", "Teacher Salaries")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              "মাসিক বেতন শিট, বোনাস, কর্তন এবং বেতন পরিশোধের হিসাব।",
              "Monthly payroll sheets, bonuses, deductions, and disbursement tracking.",
            )}
          </p>
        </div>
        {canManage && (
          <Button onClick={() => setCreateOpen(true)} className="gap-1.5">
            <Plus className="h-4 w-4" />
            {t("বেতন শিট তৈরি করুন", "Generate Salary")}
          </Button>
        )}
      </div>

      {salaries.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title={t("এখনো কোনো বেতন শিট নেই", "No salary sheets yet")}
          description={t(
            "শিক্ষকদের মাসিক বেতন রেকর্ড এখানে দেখা যাবে।",
            "Monthly teacher payroll records will appear here.",
          )}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">{t("শিক্ষক", "Teacher")}</th>
                <th className="px-4 py-3">{t("মাস / বছর", "Month / Year")}</th>
                <th className="px-4 py-3">
                  {t("মূল / বোনাস / কর্তন", "Basic / Bonus / Ded.")}
                </th>
                <th className="px-4 py-3">{t("নিট বেতন", "Net Salary")}</th>
                <th className="px-4 py-3">{t("অবস্থা", "Status")}</th>
                {canManage && (
                  <th className="px-4 py-3 text-right">
                    {t("অ্যাকশন", "Action")}
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y">
              {salaries.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium">
                    {s.teacher
                      ? `${s.teacher.firstName} ${s.teacher.lastName ?? ""}`
                      : `${t("শিক্ষক", "Teacher")} #${s.teacherId}`}
                  </td>
                  <td className="px-4 py-3">
                    {s.month}/{s.year}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    ৳{Number(s.basicSalary).toLocaleString()} + ৳
                    {Number(s.bonus).toLocaleString()} − ৳
                    {Number(s.deduction).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    ৳{Number(s.netSalary).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border px-2.5 py-0.5 text-xs font-medium">
                      {s.status}
                    </span>
                  </td>
                  {canManage && (
                    <td className="px-4 py-3 text-right">
                      {s.status !== "PAID" && (
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEdit(s)}
                            title={t("বেতন এডিট করুন", "Edit salary")}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setPayTarget(s);
                              setPayAmount(String(s.netSalary));
                            }}
                          >
                            {t("বেতন পরিশোধ", "Record Payment")}
                          </Button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t("শিক্ষক বেতন তৈরি করুন", "Generate Teacher Salary")}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1">
            <Label>{t("শিক্ষক", "Teacher")}</Label>
            <select
              required
              value={form.teacherId}
              onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="">
                {t("শিক্ষক নির্বাচন করুন...", "Select teacher...")}
              </option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.firstName} {teacher.lastName ?? ""} (
                  {teacher.employeeId})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>{t("মাস (১–১২)", "Month (1–12)")}</Label>
              <Input
                type="number"
                min={1}
                max={12}
                required
                value={form.month}
                onChange={(e) => setForm({ ...form, month: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("বছর", "Year")}</Label>
              <Input
                type="number"
                min={2020}
                required
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>{t("মূল বেতন (৳)", "Basic (BDT)")}</Label>
              <Input
                type="number"
                min={1}
                required
                value={form.basicSalary}
                onChange={(e) =>
                  setForm({ ...form, basicSalary: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>{t("বোনাস", "Bonus")}</Label>
              <Input
                type="number"
                min={0}
                value={form.bonus}
                onChange={(e) => setForm({ ...form, bonus: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("কর্তন", "Deduction")}</Label>
              <Input
                type="number"
                min={0}
                value={form.deduction}
                onChange={(e) =>
                  setForm({ ...form, deduction: e.target.value })
                }
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              {t("বাতিল", "Cancel")}
            </Button>
            <Button type="submit" disabled={createSalMut.isPending}>
              {t("বেতন তৈরি করুন", "Create Salary")}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!payTarget}
        onClose={() => setPayTarget(null)}
        title={t("বেতন পরিশোধ রেকর্ড", "Record Salary Disbursement")}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handlePay} className="space-y-4">
          <div className="space-y-1">
            <Label>{t("পরিমাণ (৳)", "Amount (BDT)")}</Label>
            <Input
              type="number"
              min={1}
              required
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label>{t("পেমেন্ট মাধ্যম", "Payment Method")}</Label>
            <select
              value={payMethod}
              onChange={(e) =>
                setPayMethod(e.target.value as SalaryPaymentMethod)
              }
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="CASH">{t("নগদ (Cash)", "Cash")}</option>
              <option value="BANK">{t("ব্যাংক ট্রান্সফার", "Bank Transfer")}</option>
              <option value="MOBILE_BANKING">
                {t("মোবাইল ব্যাংকিং", "Mobile Banking")}
              </option>
              <option value="ONLINE">{t("অনলাইন", "Online")}</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPayTarget(null)}
            >
              {t("বাতিল", "Cancel")}
            </Button>
            <Button type="submit" disabled={paySalMut.isPending}>
              {t("পরিশোধ নিশ্চিত করুন", "Record Payment")}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!editTarget}
        onClose={() => setEditTarget(null)}
        title={t("শিক্ষক বেতন এডিট করুন", "Edit Teacher Salary")}
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>{t("মূল বেতন (৳)", "Basic Salary (BDT)")}</Label>
              <Input
                type="number"
                min={1}
                required
                value={editForm.basicSalary}
                onChange={(e) =>
                  setEditForm({ ...editForm, basicSalary: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>{t("ভাতা / বোনাস (৳)", "Allowance (BDT)")}</Label>
              <Input
                type="number"
                min={0}
                value={editForm.allowance}
                onChange={(e) =>
                  setEditForm({ ...editForm, allowance: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>{t("কর্তন (৳)", "Deduction (BDT)")}</Label>
              <Input
                type="number"
                min={0}
                value={editForm.deduction}
                onChange={(e) =>
                  setEditForm({ ...editForm, deduction: e.target.value })
                }
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label>{t("মন্তব্য (ঐচ্ছিক)", "Remarks (Optional)")}</Label>
            <Input
              placeholder={t(
                "ঐচ্ছিক বেতন সমন্বয়ের নোট",
                "Optional salary adjustment notes",
              )}
              value={editForm.remarks}
              onChange={(e) =>
                setEditForm({ ...editForm, remarks: e.target.value })
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditTarget(null)}
            >
              {t("বাতিল", "Cancel")}
            </Button>
            <Button type="submit" disabled={updateSalMut.isPending}>
              {updateSalMut.isPending
                ? t("সংরক্ষণ হচ্ছে...", "Saving...")
                : t("পরিবর্তন সংরক্ষণ করুন", "Save Changes")}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

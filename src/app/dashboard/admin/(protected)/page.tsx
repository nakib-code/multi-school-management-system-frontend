"use client";

import {
  BookOpen,
  GraduationCap,
  Layers3,
  Loader2,
  RefreshCw,
  School,
  Users,
} from "lucide-react";

import { DashboardCard } from "@/components/layout/dashboard-card";
import { DashboardFinanceSection } from "@/components/layout/dashboard-finance-section";
import { useDashboard } from "@/features/dashboard/hooks";
import type { SchoolDashboard } from "@/features/dashboard/types";
import { useLanguage } from "@/providers/language-provider";

export default function AdminDashboardPage() {
  const { t } = useLanguage();
  const { data, isLoading, isError, refetch } = useDashboard();

  /*
   * Loading
   */
  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          {t("ড্যাশবোর্ড লোড হচ্ছে...", "Loading dashboard...")}
        </div>
      </div>
    );
  }

  /*
   * Error
   */
  if (isError) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border bg-background p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
            <RefreshCw className="h-5 w-5 text-destructive" />
          </div>

          <h1 className="mt-5 text-xl font-semibold">
            {t("ড্যাশবোর্ড লোড করা যায়নি", "Unable to load dashboard")}
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {t(
              "ড্যাশবোর্ডের তথ্য লোড করতে সমস্যা হয়েছে।",
              "Something went wrong while loading your dashboard statistics.",
            )}
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition hover:bg-muted"
          >
            <RefreshCw className="h-4 w-4" />
            {t("আবার চেষ্টা করুন", "Try again")}
          </button>
        </div>
      </div>
    );
  }

  /*
   * Invalid / SUPER_ADMIN data
   */
  if (!data || data.role === "SUPER_ADMIN") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-xl font-semibold">
            {t("ড্যাশবোর্ড পাওয়া যায়নি", "Dashboard unavailable")}
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            {t(
              "অ্যাডমিন ড্যাশবোর্ডের তথ্য পাওয়া যায়নি।",
              "Admin dashboard data is not available.",
            )}
          </p>
        </div>
      </div>
    );
  }

  const dashboard = data as SchoolDashboard;

  const { stats } = dashboard;

  /*
   * Dashboard statistics
   */
  const dashboardStats = [
    {
      title: t("মোট শিক্ষার্থী", "Total Students"),
      value: stats.totalStudents,
      description: t("প্রতিষ্ঠানের শিক্ষার্থী", "Students in your school"),
      icon: GraduationCap,
    },
    {
      title: t("মোট শিক্ষক", "Total Teachers"),
      value: stats.totalTeachers,
      description: t("প্রতিষ্ঠানের শিক্ষকবৃন্দ", "Teachers in your school"),
      icon: Users,
    },
    {
      title: t("মোট ম্যানেজার", "Total Managers"),
      value: stats.totalManagers,
      description: t("প্রতিষ্ঠানের ম্যানেজার", "Managers in your school"),
      icon: Users,
    },
    {
      title: t("মোট শ্রেণি", "Total Classes"),
      value: stats.totalClasses,
      description: t("তৈরিকৃত শ্রেণি", "Classes created"),
      icon: School,
    },
    {
      title: t("মোট শাখা", "Total Sections"),
      value: stats.totalSections,
      description: t("তৈরিকৃত শাখা", "Sections created"),
      icon: Layers3,
    },
    {
      title: t("মোট বিষয়", "Total Subjects"),
      value: stats.totalSubjects,
      description: t("উপলব্ধ বিষয়সমূহ", "Subjects available"),
      icon: BookOpen,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {t("অ্যাডমিন ড্যাশবোর্ড", "Admin Dashboard")}
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          {t(
            "আপনার প্রতিষ্ঠানের সার্বিক ব্যবস্থাপনা ও আর্থিক সারসংক্ষেপ।",
            "Overview of your school management system.",
          )}
        </p>
      </div>

      {/* Financial & Cash-in-Hand Summary */}
      <DashboardFinanceSection userRole="ADMIN" finance={dashboard.finance} />

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {dashboardStats.map((stat) => (
          <DashboardCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            description={stat.description}
            icon={stat.icon}
          />
        ))}
      </div>

      {/* School Overview */}
      <div className="rounded-2xl border bg-background p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <School className="h-5 w-5 text-primary" />
          </div>

          <div>
            <h2 className="font-semibold">
              {t("প্রতিষ্ঠানের সারসংক্ষেপ", "School Overview")}
            </h2>

            <p className="text-sm text-muted-foreground">
              {t(
                "সিস্টেম থেকে স্বয়ংক্রিয়ভাবে হালনাগাদকৃত পরিসংখ্যান।",
                "Your school statistics are updated from the system.",
              )}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <OverviewItem
            label={t("শিক্ষার্থী", "Students")}
            value={stats.totalStudents}
          />

          <OverviewItem
            label={t("শিক্ষক", "Teachers")}
            value={stats.totalTeachers}
          />

          <OverviewItem
            label={t("শ্রেণি", "Classes")}
            value={stats.totalClasses}
          />

          <OverviewItem
            label={t("বিষয়", "Subjects")}
            value={stats.totalSubjects}
          />
        </div>
      </div>
    </div>
  );
}

interface OverviewItemProps {
  label: string;
  value: number;
}

function OverviewItem({ label, value }: OverviewItemProps) {
  return (
    <div className="rounded-xl border bg-muted/30 p-4">
      <p className="text-sm text-muted-foreground">{label}</p>

      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

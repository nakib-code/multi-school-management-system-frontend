"use client";

import {
  BookOpen,
  BookOpenCheck,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Layers,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { DashboardFinanceSection } from "@/components/layout/dashboard-finance-section";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { useDashboard } from "@/features/dashboard/hooks";
import { getApiErrorMessage } from "@/lib/api";
import { useLanguage } from "@/providers/language-provider";

export default function ManagerDashboardPage() {
  const { t } = useLanguage();
  const { data, isLoading, isError, error, refetch } = useDashboard();

  if (isLoading)
    return (
      <LoadingState
        message={t(
          "ম্যানেজার ড্যাশবোর্ড লোড হচ্ছে...",
          "Loading manager dashboard...",
        )}
      />
    );
  if (isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(
          error,
          t("ড্যাশবোর্ড লোড ব্যর্থ হয়েছে", "Failed to load dashboard"),
        )}
        onRetry={() => refetch()}
      />
    );
  }

  const stats =
    data && "totalStudents" in data.stats
      ? data.stats
      : {
          totalStudents: 0,
          totalTeachers: 0,
          totalManagers: 0,
          totalClasses: 0,
          totalSections: 0,
          totalSubjects: 0,
        };

  const finance = data && "finance" in data ? data.finance : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {t("ম্যানেজার ড্যাশবোর্ড", "Manager Dashboard")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t(
            "দৈনন্দিন ভর্তি, একাডেমিক, হাজিরা, পরীক্ষা, ফি, হিসাব ও হিফজ কার্যক্রম পরিচালনা করুন।",
            "Manage daily admissions, academics, attendance, exams, fees, accounts, and Hefz operations.",
          )}
        </p>
      </div>

      <DashboardFinanceSection userRole="MANAGER" finance={finance} />

      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
        <DashboardCard
          title={t("শিক্ষার্থী", "Students")}
          value={stats.totalStudents}
          icon={GraduationCap}
        />
        <DashboardCard
          title={t("শিক্ষকবৃন্দ", "Teachers")}
          value={stats.totalTeachers}
          icon={Users}
        />
        <DashboardCard
          title={t("ম্যানেজার", "Managers")}
          value={stats.totalManagers}
          icon={ShieldCheck}
        />
        <DashboardCard
          title={t("শ্রেণি", "Classes")}
          value={stats.totalClasses}
          icon={BookOpen}
        />
        <DashboardCard
          title={t("শাখা", "Sections")}
          value={stats.totalSections}
          icon={Layers}
        />
        <DashboardCard
          title={t("বিষয়", "Subjects")}
          value={stats.totalSubjects}
          icon={ClipboardList}
        />
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: t("ভর্তি আবেদন পর্যালোচনা", "Review Admissions"),
            href: "/dashboard/manager/admissions",
            icon: UserPlus,
          },
          {
            label: t("হাজিরা ও ছুটি", "Attendance & Leaves"),
            href: "/dashboard/manager/attendance",
            icon: CalendarCheck,
          },
          {
            label: t("শিক্ষার্থীদের ফি যাচাই", "Verify Student Fees"),
            href: "/dashboard/manager/fees",
            icon: CreditCard,
          },
          {
            label: t("হিফজ ও নাজেরা লগ", "Hefz & Najera Logs"),
            href: "/dashboard/manager/hefz",
            icon: BookOpenCheck,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-[52px] items-center gap-3 rounded-[11px] border bg-card px-3.5 py-3 text-sm font-medium transition hover:border-primary/40 hover:bg-muted/30"
            >
              <Icon className="h-5 w-5 shrink-0 text-primary" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

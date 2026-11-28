"use client";

import {
  Award,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  Building2,
  CalendarCheck,
  ChevronDown,
  ClipboardList,
  CreditCard,
  FileCheck,
  FileText,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  ScrollText,
  Settings,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { useAuth } from "@/providers/auth-provider";
import { useLanguage } from "@/providers/language-provider";
import { SidebarItem } from "./sidebar-item";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

type NavGroupKey = "overview" | "academic" | "finance" | "admin";

interface NavItem {
  label: string;
  labelBn: string;
  href: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  group?: NavGroupKey;
  featureKey?:
    | "hasGeneralSection"
    | "hasHefzSection"
    | "hasOnlineAdmission"
    | "hasTeacherPayroll"
    | "smsEnabled";
}

const NAV_GROUP_LABELS: Record<NavGroupKey, [string, string]> = {
  overview: ["সারসংক্ষেপ", "Overview"],
  academic: ["একাডেমিক ও শিক্ষার্থী", "Academic & Students"],
  finance: ["হিসাব ও অর্থ", "Finance & Accounting"],
  admin: ["প্রশাসন", "Administration"],
};

const NAV_GROUP_ORDER: NavGroupKey[] = [
  "overview",
  "academic",
  "finance",
  "admin",
];

const ROLE_LABELS: Record<string, [string, string]> = {
  SUPER_ADMIN: ["সুপার অ্যাডমিন", "Super Admin"],
  ADMIN: ["অ্যাডমিন", "Admin"],
  MANAGER: ["ম্যানেজার", "Manager"],
  TEACHER: ["শিক্ষক", "Teacher"],
  STUDENT: ["শিক্ষার্থী", "Student"],
  GUARDIAN: ["অভিভাবক", "Guardian"],
};

const navigationByRole: Record<string, NavItem[]> = {
  SUPER_ADMIN: [
    {
      label: "Dashboard",
      labelBn: "ড্যাশবোর্ড",
      href: "/dashboard/super-admin",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: "Institutions",
      labelBn: "প্রতিষ্ঠানসমূহ",
      href: "/dashboard/super-admin/schools",
      icon: Building2,
    },
    {
      label: "Users",
      labelBn: "ব্যবহারকারী",
      href: "/dashboard/super-admin/users",
      icon: Users,
    },
    {
      label: "Packages",
      labelBn: "প্যাকেজসমূহ",
      href: "/dashboard/super-admin/packages",
      icon: Package,
    },
    {
      label: "Subscriptions",
      labelBn: "সাবস্ক্রিপশন",
      href: "/dashboard/super-admin/subscriptions",
      icon: CreditCard,
    },
    {
      label: "Payments",
      labelBn: "পেমেন্টসমূহ",
      href: "/dashboard/super-admin/payments",
      icon: Wallet,
    },
    {
      label: "Reports",
      labelBn: "রিপোর্ট",
      href: "/dashboard/super-admin/reports",
      icon: BarChart3,
    },
    {
      label: "Platform Audit Logs",
      labelBn: "প্ল্যাটফর্ম অডিট লগ",
      href: "/dashboard/super-admin/audit-logs",
      icon: ScrollText,
    },
    {
      label: "Settings",
      labelBn: "সেটিংস",
      href: "/dashboard/super-admin/settings",
      icon: Settings,
    },
  ],
  ADMIN: [
    {
      label: "Dashboard",
      labelBn: "ড্যাশবোর্ড",
      href: "/dashboard/admin",
      icon: LayoutDashboard,
      exact: true,
      group: "overview",
    },
    {
      label: "Admissions",
      labelBn: "ভর্তি আবেদন",
      href: "/dashboard/admin/admissions",
      icon: UserPlus,
      group: "academic",
    },
    {
      label: "Students",
      labelBn: "শিক্ষার্থী",
      href: "/dashboard/admin/students",
      icon: GraduationCap,
      group: "academic",
    },
    {
      label: "Enrollments",
      labelBn: "এনরোলমেন্ট",
      href: "/dashboard/admin/enrollments",
      icon: FileCheck,
      group: "academic",
    },
    {
      label: "Teachers",
      labelBn: "শিক্ষকবৃন্দ",
      href: "/dashboard/admin/teachers",
      icon: Users,
      group: "academic",
    },
    {
      label: "Guardians",
      labelBn: "অভিভাবক",
      href: "/dashboard/admin/guardians",
      icon: HeartHandshake,
      group: "academic",
    },
    {
      label: "Classes & Sections",
      labelBn: "শ্রেণি ও শাখা",
      href: "/dashboard/admin/classes",
      icon: BookOpen,
      group: "academic",
    },
    {
      label: "Class Routine",
      labelBn: "ক্লাস রুটিন",
      href: "/dashboard/admin/routine",
      icon: CalendarCheck,
      group: "academic",
    },
    {
      label: "Subjects",
      labelBn: "বিষয়সমূহ",
      href: "/dashboard/admin/subjects",
      icon: ClipboardList,
      group: "academic",
    },
    {
      label: "Attendance",
      labelBn: "হাজিরা",
      href: "/dashboard/admin/attendance",
      icon: CalendarCheck,
      group: "academic",
    },
    {
      label: "Daily Diary",
      labelBn: "দৈনিক ডায়েরি",
      href: "/dashboard/admin/diary",
      icon: BookOpen,
      group: "academic",
    },
    {
      label: "Exams",
      labelBn: "পরীক্ষা",
      href: "/dashboard/admin/exams",
      icon: FileText,
      group: "academic",
    },
    {
      label: "Results",
      labelBn: "ফলাফল",
      href: "/dashboard/admin/results",
      icon: Award,
      group: "academic",
    },
    {
      label: "Hefz & Najera",
      labelBn: "হিফজ ও নাজেরা",
      href: "/dashboard/admin/hefz",
      icon: BookOpenCheck,
      group: "academic",
    },
    {
      label: "Fees & Payments",
      labelBn: "ফি ও পেমেন্ট",
      href: "/dashboard/admin/fees",
      icon: CreditCard,
      group: "finance",
    },
    {
      label: "Teacher Salaries",
      labelBn: "শিক্ষক বেতন",
      href: "/dashboard/admin/salaries",
      icon: Wallet,
      group: "finance",
    },
    {
      label: "Income Hub",
      labelBn: "আয়ের হিসাব",
      href: "/dashboard/admin/income",
      icon: TrendingUp,
      group: "finance",
    },
    {
      label: "Custom Expenses",
      labelBn: "কাস্টম বিল / খরচ",
      href: "/dashboard/admin/custom-expenses",
      icon: Receipt,
      group: "finance",
    },
    {
      label: "Reports",
      labelBn: "রিপোর্ট",
      href: "/dashboard/admin/reports",
      icon: BarChart3,
      group: "finance",
    },
    {
      label: "Managers",
      labelBn: "ম্যানেজার",
      href: "/dashboard/admin/managers",
      icon: ShieldCheck,
      group: "admin",
    },
    {
      label: "Audit Logs",
      labelBn: "অডিট লগ",
      href: "/dashboard/admin/audit-logs",
      icon: ScrollText,
      group: "admin",
    },
    {
      label: "Subscription",
      labelBn: "সাবস্ক্রিপশন",
      href: "/dashboard/admin/subscription/payment",
      icon: Package,
      group: "admin",
    },
    {
      label: "Settings",
      labelBn: "সেটিংস",
      href: "/dashboard/admin/settings",
      icon: Settings,
      group: "admin",
    },
  ],
  MANAGER: [
    {
      label: "Dashboard",
      labelBn: "ড্যাশবোর্ড",
      href: "/dashboard/manager",
      icon: LayoutDashboard,
      exact: true,
      group: "overview",
    },
    {
      label: "Admissions",
      labelBn: "ভর্তি আবেদন",
      href: "/dashboard/manager/admissions",
      icon: UserPlus,
      group: "academic",
    },
    {
      label: "Students",
      labelBn: "শিক্ষার্থী",
      href: "/dashboard/manager/students",
      icon: GraduationCap,
      group: "academic",
    },
    {
      label: "Enrollments",
      labelBn: "এনরোলমেন্ট",
      href: "/dashboard/manager/enrollments",
      icon: FileCheck,
      group: "academic",
    },
    {
      label: "Teachers",
      labelBn: "শিক্ষকবৃন্দ",
      href: "/dashboard/manager/teachers",
      icon: Users,
      group: "academic",
    },
    {
      label: "Guardians",
      labelBn: "অভিভাবক",
      href: "/dashboard/manager/guardians",
      icon: HeartHandshake,
      group: "academic",
    },
    {
      label: "Classes & Sections",
      labelBn: "শ্রেণি ও শাখা",
      href: "/dashboard/manager/classes",
      icon: BookOpen,
      group: "academic",
    },
    {
      label: "Class Routine",
      labelBn: "ক্লাস রুটিন",
      href: "/dashboard/manager/routine",
      icon: CalendarCheck,
      group: "academic",
    },
    {
      label: "Subjects",
      labelBn: "বিষয়সমূহ",
      href: "/dashboard/manager/subjects",
      icon: ClipboardList,
      group: "academic",
    },
    {
      label: "Attendance",
      labelBn: "হাজিরা",
      href: "/dashboard/manager/attendance",
      icon: CalendarCheck,
      group: "academic",
    },
    {
      label: "Daily Diary",
      labelBn: "দৈনিক ডায়েরি",
      href: "/dashboard/manager/diary",
      icon: BookOpen,
      group: "academic",
    },
    {
      label: "Exams",
      labelBn: "পরীক্ষা",
      href: "/dashboard/manager/exams",
      icon: FileText,
      group: "academic",
    },
    {
      label: "Results",
      labelBn: "ফলাফল",
      href: "/dashboard/manager/results",
      icon: Award,
      group: "academic",
    },
    {
      label: "Hefz & Najera",
      labelBn: "হিফজ ও নাজেরা",
      href: "/dashboard/manager/hefz",
      icon: BookOpenCheck,
      group: "academic",
    },
    {
      label: "Fees & Payments",
      labelBn: "ফি ও পেমেন্ট",
      href: "/dashboard/manager/fees",
      icon: CreditCard,
      group: "finance",
    },
    {
      label: "Teacher Salaries",
      labelBn: "শিক্ষক বেতন",
      href: "/dashboard/manager/salaries",
      icon: Wallet,
      group: "finance",
    },
    {
      label: "Income Hub",
      labelBn: "আয়ের হিসাব",
      href: "/dashboard/manager/income",
      icon: TrendingUp,
      group: "finance",
    },
    {
      label: "Custom Expenses",
      labelBn: "কাস্টম বিল / খরচ",
      href: "/dashboard/manager/custom-expenses",
      icon: Receipt,
      group: "finance",
    },
    {
      label: "Reports",
      labelBn: "রিপোর্ট",
      href: "/dashboard/manager/reports",
      icon: BarChart3,
      group: "finance",
    },
    {
      label: "Settings",
      labelBn: "সেটিংস",
      href: "/dashboard/manager/settings",
      icon: Settings,
      group: "admin",
    },
  ],
  TEACHER: [
    {
      label: "Dashboard",
      labelBn: "ড্যাশবোর্ড",
      href: "/dashboard/teacher",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: "My Classes",
      labelBn: "আমার ক্লাস",
      href: "/dashboard/teacher/classes",
      icon: BookOpen,
    },
    {
      label: "My Timetable",
      labelBn: "আমার রুটিন",
      href: "/dashboard/teacher/routine",
      icon: CalendarCheck,
    },
    {
      label: "Students",
      labelBn: "শিক্ষার্থী",
      href: "/dashboard/teacher/students",
      icon: GraduationCap,
    },
    {
      label: "Attendance",
      labelBn: "হাজিরা",
      href: "/dashboard/teacher/attendance",
      icon: CalendarCheck,
    },
    {
      label: "Daily Diary",
      labelBn: "দৈনিক ডায়েরি",
      href: "/dashboard/teacher/diary",
      icon: BookOpen,
    },
    {
      label: "Exams",
      labelBn: "পরীক্ষা",
      href: "/dashboard/teacher/exams",
      icon: FileText,
    },
    {
      label: "Results",
      labelBn: "ফলাফল",
      href: "/dashboard/teacher/results",
      icon: Award,
    },
    {
      label: "My Salaries",
      labelBn: "আমার বেতন",
      href: "/dashboard/teacher/salaries",
      icon: Wallet,
    },
    {
      label: "Hefz & Najera",
      labelBn: "হিফজ ও নাজেরা",
      href: "/dashboard/teacher/hefz",
      icon: BookOpenCheck,
    },
  ],
  STUDENT: [
    {
      label: "Dashboard",
      labelBn: "ড্যাশবোর্ড",
      href: "/dashboard/student",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: "My Profile",
      labelBn: "আমার প্রোফাইল",
      href: "/dashboard/student/profile",
      icon: UserCheck,
    },
    {
      label: "Class Routine",
      labelBn: "ক্লাস রুটিন",
      href: "/dashboard/student/routine",
      icon: CalendarCheck,
    },
    {
      label: "Attendance",
      labelBn: "হাজিরা",
      href: "/dashboard/student/attendance",
      icon: CalendarCheck,
    },
    {
      label: "Daily Diary",
      labelBn: "দৈনিক ডায়েরি",
      href: "/dashboard/student/diary",
      icon: BookOpen,
    },
    {
      label: "Exams",
      labelBn: "পরীক্ষা",
      href: "/dashboard/student/exams",
      icon: FileText,
    },
    {
      label: "Results",
      labelBn: "ফলাফল",
      href: "/dashboard/student/results",
      icon: Award,
    },
    {
      label: "Fees & Payments",
      labelBn: "ফি ও পেমেন্ট",
      href: "/dashboard/student/fees",
      icon: CreditCard,
    },
    {
      label: "Hefz Progress",
      labelBn: "হিফজ অগ্রগতি",
      href: "/dashboard/student/hefz",
      icon: BookOpenCheck,
    },
  ],
  GUARDIAN: [
    {
      label: "Dashboard",
      labelBn: "ড্যাশবোর্ড",
      href: "/dashboard/guardian",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: "Class Routine",
      labelBn: "ক্লাস রুটিন",
      href: "/dashboard/guardian/routine",
      icon: CalendarCheck,
    },
    {
      label: "Attendance",
      labelBn: "হাজিরা",
      href: "/dashboard/guardian/attendance",
      icon: CalendarCheck,
    },
    {
      label: "Daily Diary",
      labelBn: "দৈনিক ডায়েরি",
      href: "/dashboard/guardian/diary",
      icon: BookOpen,
    },
    {
      label: "Exams",
      labelBn: "পরীক্ষা",
      href: "/dashboard/guardian/exams",
      icon: FileText,
    },
    {
      label: "Results",
      labelBn: "ফলাফল",
      href: "/dashboard/guardian/results",
      icon: Award,
    },
    {
      label: "Fees & Payments",
      labelBn: "ফি ও পেমেন্ট",
      href: "/dashboard/guardian/fees",
      icon: CreditCard,
    },
    {
      label: "Hefz Progress",
      labelBn: "হিফজ অগ্রগতি",
      href: "/dashboard/guardian/hefz",
      icon: BookOpenCheck,
    },
  ],
};

const dashboardPathByRole: Record<string, string> = {
  SUPER_ADMIN: "/dashboard/super-admin",
  ADMIN: "/dashboard/admin",
  MANAGER: "/dashboard/manager",
  TEACHER: "/dashboard/teacher",
  STUDENT: "/dashboard/student",
  GUARDIAN: "/dashboard/guardian",
};

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<NavGroupKey, boolean>
  >({
    overview: false,
    academic: false,
    finance: false,
    admin: false,
  });

  const toggleGroup = (key: NavGroupKey) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const rawNavigation = user ? (navigationByRole[user.role] ?? []) : [];
  const navigation = rawNavigation.filter((item) => {
    const settings = user?.schoolSetting;
    if (!settings) return true;
    if (item.href.endsWith("/hefz") && !settings.hasHefzSection) return false;
    if (item.href.endsWith("/admissions") && !settings.hasOnlineAdmission)
      return false;
    if (item.href.endsWith("/salaries") && !settings.hasTeacherPayroll)
      return false;
    return true;
  });
  const hasGroupedNav = navigation.some((item) => Boolean(item.group));
  const dashboardPath = user
    ? (dashboardPathByRole[user.role] ?? "/dashboard")
    : "/dashboard";

  const roleLabel = user
    ? ROLE_LABELS[user.role]
      ? t(ROLE_LABELS[user.role][0], ROLE_LABELS[user.role][1])
      : user.role.replaceAll("_", " ")
    : "";

  const handleLogout = async () => {
    try {
      await logout();
      toast.success(t("সফলভাবে লগআউট হয়েছে", "Logged out successfully"));
      router.replace("/auth/login");
    } catch {
      toast.error(t("লগআউট ব্যর্থ হয়েছে", "Logout failed"));
    }
  };

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-background transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b px-4">
          <Link
            href={dashboardPath}
            onClick={onClose}
            className="flex items-center gap-2"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold">MadrasaOS</p>
              <p className="text-[11px] text-muted-foreground">
                {t("ম্যানেজমেন্ট সিস্টেম", "Management System")}
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b px-4 py-4">
          {user && (
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {roleLabel}
                </p>
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          {hasGroupedNav ? (
            <div className="space-y-3">
              {NAV_GROUP_ORDER.map((groupKey) => {
                const groupItems = navigation.filter(
                  (item) => item.group === groupKey,
                );
                if (groupItems.length === 0) return null;
                const isCollapsed = collapsedGroups[groupKey];
                const [labelBn, labelEn] = NAV_GROUP_LABELS[groupKey];
                return (
                  <div key={groupKey} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleGroup(groupKey)}
                      className="flex w-full items-center justify-between rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                    >
                      <span>{t(labelBn, labelEn)}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          isCollapsed ? "-rotate-90" : ""
                        }`}
                      />
                    </button>
                    {!isCollapsed && (
                      <div className="space-y-1">
                        {groupItems.map((item) => {
                          const isActive = item.exact
                            ? pathname === item.href
                            : pathname === item.href ||
                              pathname.startsWith(`${item.href}/`);

                          return (
                            <SidebarItem
                              key={item.href}
                              href={item.href}
                              label={t(item.labelBn, item.label)}
                              icon={item.icon}
                              active={isActive}
                              onClick={onClose}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1">
              {navigation.map((item) => {
                const isActive = item.exact
                  ? pathname === item.href
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

                return (
                  <SidebarItem
                    key={item.href}
                    href={item.href}
                    label={t(item.labelBn, item.label)}
                    icon={item.icon}
                    active={isActive}
                    onClick={onClose}
                  />
                );
              })}
            </div>
          )}
        </nav>

        <div className="space-y-2 border-t p-3">
          <div className="flex items-center justify-between px-1 lg:hidden">
            <span className="text-xs font-medium text-muted-foreground">
              {t("ভাষা", "Language")}
            </span>
            <LanguageSwitcher compact />
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="h-4 w-4" />
            {t("লগআউট", "Logout")}
          </button>
        </div>
      </aside>
    </>
  );
}

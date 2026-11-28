"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { useAuth } from "@/providers/auth-provider";
import { useLanguage } from "@/providers/language-provider";
import { NotificationMenu } from "./notification-menu";
import { UserMenu } from "./user-menu";

interface HeaderProps {
  onMenuClick?: () => void;
}

const segmentTitles: Record<string, [string, string]> = {
  "super-admin": ["সুপার অ্যাডমিন ড্যাশবোর্ড", "Super Admin Dashboard"],
  admin: ["প্রতিষ্ঠান অ্যাডমিন ড্যাশবোর্ড", "Institution Admin Dashboard"],
  manager: ["ম্যানেজার ড্যাশবোর্ড", "Manager Dashboard"],
  teacher: ["শিক্ষক ড্যাশবোর্ড", "Teacher Dashboard"],
  student: ["শিক্ষার্থী পোর্টাল", "Student Portal"],
  guardian: ["অভিভাবক পোর্টাল", "Guardian Portal"],
  schools: ["প্রতিষ্ঠানসমূহ", "Institutions"],
  users: ["ব্যবহারকারী", "Users"],
  packages: ["প্যাকেজসমূহ", "Packages"],
  subscriptions: ["সাবস্ক্রিপশন", "Subscriptions"],
  subscription: ["সাবস্ক্রিপশন ও বিলিং", "Subscription & Billing"],
  payments: ["পেমেন্টসমূহ", "Payments"],
  reports: ["রিপোর্ট ও বিশ্লেষণ", "Reports & Analytics"],
  admissions: ["ভর্তি আবেদন", "Admissions"],
  students: ["শিক্ষার্থী", "Students"],
  enrollments: ["এনরোলমেন্ট", "Enrollments"],
  teachers: ["শিক্ষক ও অ্যাসাইনমেন্ট", "Teachers & Assignments"],
  managers: ["ম্যানেজার", "Managers"],
  guardians: ["অভিভাবক", "Guardians"],
  classes: ["শ্রেণি ও শাখা", "Classes & Sections"],
  routine: ["ক্লাস রুটিন ও সময়সূচি", "Class Routine & Timetable"],
  notifications: ["নোটিফিকেশন", "Notifications"],
  subjects: ["বিষয়সমূহ", "Subjects"],
  attendance: ["হাজিরা", "Attendance"],
  diary: ["দৈনিক ক্লাস ডায়েরি", "Daily Class Diary"],
  exams: ["পরীক্ষাসমূহ", "Examinations"],
  results: ["ফলাফল ও গ্রেড", "Results & Grades"],
  fees: ["ফি ও পেমেন্ট", "Fees & Payments"],
  salaries: ["শিক্ষক বেতন", "Teacher Salaries"],
  income: ["আয়ের হিসাব", "Income Hub"],
  "custom-expenses": ["কাস্টম বিল / খরচ", "Custom Bills & Expenses"],
  hefz: ["হিফজ ও নাজেরা", "Hefz & Najera"],
  "audit-logs": ["অডিট লগ", "Audit Logs"],
  settings: ["সেটিংস", "Settings"],
  profile: ["আমার প্রোফাইল", "My Profile"],
};

const roleLabels: Record<string, [string, string]> = {
  SUPER_ADMIN: ["সুপার অ্যাডমিন", "Super Admin"],
  ADMIN: ["অ্যাডমিন", "Admin"],
  MANAGER: ["ম্যানেজার", "Manager"],
  TEACHER: ["শিক্ষক", "Teacher"],
  STUDENT: ["শিক্ষার্থী", "Student"],
  GUARDIAN: ["অভিভাবক", "Guardian"],
};

export function Header({ onMenuClick }: HeaderProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useLanguage();

  const segments = pathname.split("/").filter(Boolean);
  const lastSegment = segments[segments.length - 1] ?? "";
  const secondLast = segments[segments.length - 2] ?? "";
  const key = /^\d+$/.test(lastSegment) ? secondLast : lastSegment;
  const pair = segmentTitles[key];
  const title = pair
    ? t(pair[0], pair[1])
    : t("মাদ্রাসা ম্যানেজমেন্ট সিস্টেম", "Madrasa Management System");
  const rolePair = user ? roleLabels[user.role] : undefined;
  const roleDisplay = user
    ? rolePair
      ? t(rolePair[0], rolePair[1])
      : user.role.replaceAll("_", " ")
    : "";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center border-b bg-background/95 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        className="mr-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[11px] border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
        aria-label={t("মেনু খুলুন", "Open navigation")}
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-sm font-semibold sm:text-base">{title}</h1>
        <p className="hidden text-xs text-muted-foreground sm:block">
          {user
            ? `${roleDisplay} ${t("ওয়ার্কস্পেস", "Workspace")}`
            : t("মাদ্রাসা ম্যানেজমেন্ট সিস্টেম", "Madrasa Management System")}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden sm:block">
          <LanguageSwitcher compact />
        </div>
        <NotificationMenu />
        <UserMenu />
      </div>
    </header>
  );
}

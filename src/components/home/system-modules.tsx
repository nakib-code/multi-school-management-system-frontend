"use client";

import {
  Award,
  BookOpen,
  BookOpenCheck,
  CalendarCheck,
  CreditCard,
  GraduationCap,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useLanguage } from "@/providers/language-provider";

const modules = [
  {
    icon: BookOpenCheck,
    titleBn: "হিফজ ও নাজেরা ট্র্যাকিং",
    titleEn: "Hefz & Najera Tracking",
    descBn:
      "উস্তাদদের অধীনে শিক্ষার্থীদের এনরোল করুন, দৈনিক সবক, সবক-এ-আম ও মঞ্জিল রেকর্ড করুন এবং অভিভাবকদের সাথে লাইভ অগ্রগতি শেয়ার করুন।",
    descEn:
      "Enroll students under Ustads, record daily Sobok, Sobok-e-Am, Manzil, and share live progress with Guardians.",
  },
  {
    icon: GraduationCap,
    titleBn: "শিক্ষার্থী ও এনরোলমেন্ট",
    titleEn: "Students & Enrollments",
    descBn:
      "ভর্তি, শিক্ষার্থী প্রোফাইল, শিক্ষাবর্ষভিত্তিক এনরোলমেন্ট, রোল নম্বর, বৃত্তি/এতিম ছাড় এবং শ্রেণি/শাখা পরিচালনা করুন।",
    descEn:
      "Manage admissions, student profiles, academic year enrollments, roll numbers, concessions, and class/section capacities.",
  },
  {
    icon: BookOpen,
    titleBn: "শ্রেণি, শাখা ও বিষয়সমূহ",
    titleEn: "Classes, Sections & Subjects",
    descBn:
      "শ্রেণি, শাখা, বিষয়ের পূর্ণমান/পাশ নম্বর এবং শিক্ষাবর্ষ অনুযায়ী শিক্ষক-বিষয় অ্যাসাইনমেন্ট কনফিগার করুন।",
    descEn:
      "Configure classes, sections, full/pass marks for subjects, and teacher-subject assignments per academic year.",
  },
  {
    icon: CalendarCheck,
    titleBn: "দৈনিক ও বাল্ক হাজিরা",
    titleEn: "Daily & Bulk Attendance",
    descBn:
      "উপস্থিত, অনুপস্থিত, বিলম্ব ও ছুটি স্ট্যাটাসসহ মুহূর্তেই পুরো ক্লাসের হাজিরা নিন এবং অভিভাবকদের নোটিফিকেশন পাঠান।",
    descEn:
      "Mark single or full-class attendance in seconds with Present, Absent, Late, and Excused statuses.",
  },
  {
    icon: Award,
    titleBn: "পরীক্ষা ও স্বয়ংক্রিয় জিপিএ ফলাফল",
    titleEn: "Exams & Automated GPA Results",
    descBn:
      "ক্লাস টেস্ট, অর্ধবার্ষিক ও বার্ষিক পরীক্ষা পরিচালনা করুন এবং স্বয়ংক্রিয় ৫.০ জিপিএ ও মার্কশিট তৈরি করুন।",
    descEn:
      "Schedule Class Tests, Half-Yearly, and Annual exams with automatic BD 5.0 GPA grade calculation.",
  },
  {
    icon: CreditCard,
    titleBn: "শিক্ষার্থী ফি ও মোবাইল ব্যাংকিং",
    titleEn: "Student Fees & Mobile Banking",
    descBn:
      "মাসিক, পরীক্ষা ও ভর্তি ফি ইস্যু করুন এবং বিকাশ, নগদ, রকেট, ব্যাংক বা নগদ পেমেন্ট যাচাই ও রশিদ প্রিন্ট করুন।",
    descEn:
      "Issue monthly, exam, and admission fees with bKash, Nagad, Rocket, bank, and cash verification plus sequential receipts.",
  },
  {
    icon: Wallet,
    titleBn: "শিক্ষক বেতন ও কাস্টম খরচ",
    titleEn: "Teacher Payroll & Custom Expenses",
    descBn:
      "মাসিক শিক্ষক বেতন শিট, কাস্টম খরচের শিট (বাজার/মিল/কারেন্ট বিল), আয়ের হিসাব এবং মাসিক নিট রিপোর্ট তৈরি করুন।",
    descEn:
      "Generate monthly teacher salary sheets, custom expense sheets, unified income hub, and monthly net surplus/deficit reports.",
  },
  {
    icon: Users,
    titleBn: "অভিভাবক ও স্টাফ রোল পোর্টাল",
    titleEn: "Guardians & Staff Roles",
    descBn:
      "অ্যাডমিন, ম্যানেজার, শিক্ষক, অভিভাবক ও শিক্ষার্থীদের জন্য আলাদা পোর্টাল ও নিরাপদ পারমিশন ব্যবস্থা।",
    descEn:
      "Dedicated portals for Admins, Managers, Teachers, Guardians, and Students with strict permission isolation.",
  },
  {
    icon: ShieldCheck,
    titleBn: "ফিচার কন্ট্রোল ও অডিট লগ",
    titleEn: "Package Feature Gating & Audit Logs",
    descBn:
      "প্যাকেজভিত্তিক মডিউল নিয়ন্ত্রণ, শিক্ষার্থী সীমা নির্ধারণ এবং প্রতিষ্ঠানভিত্তিক সম্পূর্ণ অডিট ট্রেইল।",
    descEn:
      "Subscription-controlled modules, student limit enforcement, and school-level operational audit trails.",
  },
];

export default function SystemModules() {
  const { t } = useLanguage();

  return (
    <section id="modules" className="bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            {t("সম্পূর্ণ সিস্টেম সুবিধাসমূহ", "Complete System Capabilities")}
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            {t(
              "আপনার মাদ্রাসা ও স্কুলের প্রয়োজনীয় সবকিছু এক প্ল্যাটফর্মে",
              "Everything Your Madrasa Needs in One Platform",
            )}
          </h2>
          <p className="mt-4 text-muted-foreground">
            {t(
              "ইসলামিক ও সাধারণ শিক্ষা প্রতিষ্ঠানের জন্য বিশেষভাবে তৈরি প্রতিটি মডিউল, যেখানে রয়েছে নিরাপদ ডেটা আইসোলেশন ও রোল-ভিত্তিক পারমিশন।",
              "Every module is purpose-built for Islamic and general educational institutions, backed by multi-tenant isolation and role-based permissions.",
            )}
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.titleEn}
                className="rounded-2xl border bg-card p-6 shadow-xs transition hover:border-primary/40 hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">
                  {t(mod.titleBn, mod.titleEn)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {t(mod.descBn, mod.descEn)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

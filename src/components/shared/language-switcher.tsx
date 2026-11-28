"use client";

import { Languages } from "lucide-react";
import { useLanguage } from "@/providers/language-provider";

interface LanguageSwitcherProps {
  compact?: boolean;
  className?: string;
}

export function LanguageSwitcher({
  compact = false,
  className = "",
}: LanguageSwitcherProps) {
  const { lang, setLang } = useLanguage();

  return (
    <fieldset
      aria-label="Language switcher"
      className={`no-print inline-flex items-center rounded-lg border bg-muted/40 p-0.5 text-xs font-semibold ${className}`}
    >
      {!compact && (
        <Languages className="mx-1.5 h-3.5 w-3.5 text-muted-foreground" />
      )}
      <button
        type="button"
        onClick={() => setLang("bn")}
        aria-pressed={lang === "bn"}
        className={`rounded-md px-2 py-1 transition ${
          lang === "bn"
            ? "bg-primary text-primary-foreground shadow-2xs"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        বাংলা
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`rounded-md px-2 py-1 transition ${
          lang === "en"
            ? "bg-primary text-primary-foreground shadow-2xs"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        EN
      </button>
    </fieldset>
  );
}

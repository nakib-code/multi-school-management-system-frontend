"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";

export type AppLanguage = "bn" | "en";

const STORAGE_KEY = "sms_lang";
const DEFAULT_LANG: AppLanguage = "bn";

let memoryLang: AppLanguage = DEFAULT_LANG;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(callback);
    };
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSnapshot(): AppLanguage {
  if (typeof window === "undefined") return DEFAULT_LANG;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "bn") {
      memoryLang = stored;
      return stored;
    }
    return memoryLang;
  } catch {
    return memoryLang;
  }
}

function getServerSnapshot(): AppLanguage {
  return DEFAULT_LANG;
}

function persistLanguage(next: AppLanguage) {
  memoryLang = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage quota or private-mode errors; memoryLang preserves selection
    }
    document.documentElement.lang = next;
  }
  notifyListeners();
}

export function getActiveLanguage(): AppLanguage {
  return getSnapshot();
}

export function tl(bn: string, en: string): string {
  return getSnapshot() === "bn" ? bn : en;
}

export interface LanguageContextValue {
  lang: AppLanguage;
  isBn: boolean;
  isEn: boolean;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  t: (bn: string, en: string) => string;
}

const defaultContextValue: LanguageContextValue = {
  lang: DEFAULT_LANG,
  isBn: true,
  isEn: false,
  setLang: persistLanguage,
  toggleLang: () => persistLanguage(getSnapshot() === "bn" ? "en" : "bn"),
  t: (bn, _en) => bn,
};

const LanguageContext =
  createContext<LanguageContextValue>(defaultContextValue);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: AppLanguage) => {
    persistLanguage(next);
  }, []);

  const toggleLang = useCallback(() => {
    persistLanguage(lang === "bn" ? "en" : "bn");
  }, [lang]);

  const t = useCallback(
    (bn: string, en: string) => (lang === "bn" ? bn : en),
    [lang],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isBn: lang === "bn",
      isEn: lang === "en",
      setLang,
      toggleLang,
      t,
    }),
    [lang, setLang, toggleLang, t],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

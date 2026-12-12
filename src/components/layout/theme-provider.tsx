"use client";

import { useEffect, useState, useCallback, useSyncExternalStore } from "react";

type Theme = "light" | "dark" | "system";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  resolvedTheme: "light" | "dark";
}

const THEME_KEY = "sadik:theme";

const noopSubscribe = () => () => {};

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>("system");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    // قراءة الثيم المحفوظ بعد التركيب — setState داخل ردّ rAF وليس في جسم الأثر
    const raf = requestAnimationFrame(() => {
      const stored = localStorage.getItem(THEME_KEY) as Theme | null;
      const initial: Theme = stored || "system";
      setThemeState(initial);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const applyTheme = useCallback((t: Theme) => {
    const root = document.documentElement;
    let resolved: "light" | "dark" = "light";
    if (t === "dark") resolved = "dark";
    else if (t === "light") resolved = "light";
    else {
      resolved = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    if (resolved === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    root.style.colorScheme = resolved;
    setResolvedTheme(resolved);
  }, []);

  useEffect(() => {
    // تطبيق الثيم في ردّ rAF (setState داخل ردّ وليس في جسم الأثر المتزامن)،
    // مع إبقاء اشتراك matchMedia كما هو — نفس الترتيب والتنظيف السابقان.
    const raf = requestAnimationFrame(() => applyTheme(theme));
    if (theme !== "system") {
      return () => cancelAnimationFrame(raf);
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyTheme("system");
    mq.addEventListener("change", handler);
    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", handler);
    };
  }, [theme, applyTheme]);

  const setTheme = useCallback((t: Theme) => {
    localStorage.setItem(THEME_KEY, t);
    setThemeState(t);
  }, []);

  return { theme, setTheme, resolvedTheme };
}

import { createContext, useContext, ReactNode } from "react";

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  setTheme: () => {},
  resolvedTheme: "light",
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  // بوابة الترطيب عبر useSyncExternalStore (نفس نمط daily-plan) — بلا setState داخل الأثر
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {/* Avoid hydration mismatch by not rendering children with theme vars until mounted */}
      {mounted ? children : <div style={{ visibility: "hidden" }}>{children}</div>}
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  return useContext(ThemeContext);
}

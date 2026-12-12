"use client";

// مفضلة الأحاديث — عقد تخزين واحد فقط: "sadik:hadiths:favorites"
// آمنة للترطيب (hydration-safe): تُقرأ القراءة الأولى بعد الجبل لا أثناء الرندر المبدئي.

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "sadik:hadiths:favorites";

function readFavorites(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === "string");
    }
    return [];
  } catch {
    return [];
  }
}

function writeFavorites(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // التخزين ممتلئ أو محجوب — نتجاهل بهدوء، المفضلة حالة واجهة فقط
  }
}

/** هوك المفضلة: تُحمَّل بعد الجبل تفاديًا لاختلاف ترطيب SSR. */
export function useHadithFavorites() {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // التحميل بعد الجبل — setState داخل ردّ rAF وليس في جسم الأثر المتزامن
    const raf = requestAnimationFrame(() => {
      setFavorites(readFavorites());
      setLoaded(true);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const isFavorite = useCallback((id: string) => favorites.includes(id), [favorites]);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
      writeFavorites(next);
      return next;
    });
  }, []);

  return { favorites, isFavorite, toggleFavorite, loaded };
}

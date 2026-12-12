import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Home, BookOpen } from "lucide-react";

/* SDS-2 «الفخامة الهادئة» */
const GRADIENT_BRAND = "bg-gradient-to-br from-burgundy via-[#8B1A2B] to-gold";

export default function NotFound() {
  return (
    <div className="relative flex min-h-[60vh] flex-col items-center justify-center overflow-hidden text-center px-4">
      {/* Diamond lattice + soft gold glows */}
      <div className="absolute inset-0 pattern-arabesque opacity-[0.12]" aria-hidden="true" />
      <div
        className="absolute top-1/4 start-1/4 h-56 w-56 rounded-full bg-gold/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-1/4 end-1/4 h-56 w-56 rounded-full bg-gold/5 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 animate-fade-in-up">
        {/* Ornament */}
        <div className="flex items-center justify-center gap-2" aria-hidden="true">
          <span className="h-px w-12 bg-gradient-to-l from-transparent to-gold/70" />
          <span className="h-2 w-2 rotate-45 bg-gold shadow-[0_0_8px_rgba(201,161,90,0.55)]" />
          <span className="h-px w-12 bg-gradient-to-r from-transparent to-gold/70" />
        </div>

        {/* Big 404 — gradient brand */}
        <div
          className="mt-4 text-8xl md:text-9xl font-bold quran-text leading-none tabular-nums bg-gradient-to-br from-burgundy via-[#8B1A2B] to-gold bg-clip-text text-transparent dark:from-gold dark:via-[#E2C089] dark:to-[#8B1A2B] select-none"
          aria-hidden="true"
        >
          ٤٠٤
        </div>

        <h1
          className="mt-4 text-2xl font-bold"
          style={{ fontFamily: "var(--font-arabic)" }}
        >
          الصفحة غير موجودة
        </h1>
        <p className="mt-2 text-muted-foreground text-sm max-w-md mx-auto leading-relaxed">
          عذرًا، الصفحة التي تبحث عنها غير موجودة أو تم نقلها. يمكنك العودة إلى الرئيسية أو فتح
          المصحف مباشرة.
        </p>

        {/* GlowButtons */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            asChild
            size="lg"
            className={`h-12 w-full sm:w-auto px-6 ${GRADIENT_BRAND} text-white font-bold shadow-lg shadow-gold/30 hover:shadow-gold/50 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all`}
          >
            <Link href="/">
              <Home className="h-4 w-4" aria-hidden="true" />
              الرئيسية
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-12 w-full sm:w-auto px-6 bg-transparent border-gold/50 text-primary hover:bg-gold/10 hover:text-primary active:scale-[0.98] transition-all"
          >
            <Link href="/quran">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              المصحف
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

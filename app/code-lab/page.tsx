"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Code2,
  Database,
  Layout,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Zap,
  FlaskConical,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CodePlayground } from "@/components/CodePlayground";
import { CODE_CHALLENGES } from "@/lib/code-challenges";
import { CodeLanguage } from "@/types/code-lab";
import { useAuth } from "@/lib/auth/auth-context";
import { getUserProgress } from "@/lib/progress";
import {
  getGradeTheme,
  TECH_ACTIVE_PILL,
  TECH_INACTIVE_PILL,
  TECH_LINK,
} from "@/lib/theme-styles";

function CodeLabContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const initialTab = searchParams?.get("mode") === "sandbox" ? "sandbox" : "challenges";
  const initialChallengeId = searchParams?.get("id");

  const [labView, setLabView] = useState<"challenges" | "sandbox">(initialTab);
  const [selectedGrade, setSelectedGrade] = useState<number | "all">("all");
  const [selectedLang, setSelectedLang] = useState<CodeLanguage | "all">("all");
  const [selectedId, setSelectedId] = useState<string>(
    initialChallengeId && CODE_CHALLENGES.some((c) => c.id === initialChallengeId)
      ? initialChallengeId
      : CODE_CHALLENGES[0].id
  );
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  useEffect(() => {
    const progress = getUserProgress(user?.id);
    setCompletedIds(progress.completedCodeLabs);
  }, [user?.id]);

  const filteredChallenges = useMemo(() => {
    return CODE_CHALLENGES.filter((c) => {
      const matchGrade = selectedGrade === "all" || c.grade === selectedGrade;
      const matchLang = selectedLang === "all" || c.language === selectedLang;
      return matchGrade && matchLang;
    });
  }, [selectedGrade, selectedLang]);

  const activeChallenge =
    filteredChallenges.find((c) => c.id === selectedId) ||
    filteredChallenges[0] ||
    CODE_CHALLENGES[0];

  const handleChallengeCompleted = (challengeId: string) => {
    setCompletedIds((prev) =>
      prev.includes(challengeId) ? prev : [...prev, challengeId]
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text-primary)] font-sans transition-colors">
      <Navbar />

      <main className="flex-1 hallmark-container w-full py-8 sm:py-10 space-y-6">
        {/* HEADER */}
        <div className="hallmark-surface overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-indigo-600 via-blue-500 to-cyan-400" />
          <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[var(--accent-subtle)] border border-indigo-200 dark:border-cyan-500/30 text-xs font-mono font-semibold text-indigo-700 dark:text-cyan-300">
                <Sparkles className="w-3.5 h-3.5 text-cyan-500" />
                <span>Chạy trực tiếp trên trình duyệt · Python · SQL · HTML/CSS</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Phòng thực hành <span className="tech-gradient-text">Code Lab</span>
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                Tự gõ lại code để ghi nhớ kiến thức sau bài học, làm bài tập kiểm thử tự động nhận điểm XP hoặc thử nghiệm code tự do.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] text-xs font-mono">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>
                  Đã hoàn thành:{" "}
                  <strong className="text-[var(--text-primary)] tabular-nums">
                    {completedIds.length}/{CODE_CHALLENGES.length}
                  </strong>{" "}
                  bài code
                </span>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setLabView("challenges")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    labView === "challenges"
                      ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Bài tập SGK ({CODE_CHALLENGES.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLabView("sandbox")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    labView === "sandbox"
                      ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Sandbox tự do</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {labView === "challenges" ? (
          <div className="space-y-6">
            {/* FILTERS */}
            <div className="hallmark-surface p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedGrade("all")}
                  className={`px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                    selectedGrade === "all" ? TECH_ACTIVE_PILL : TECH_INACTIVE_PILL
                  }`}
                >
                  Tất cả khối
                </button>
                {[10, 11, 12].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGrade(g)}
                    className={`px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                      selectedGrade === g
                        ? getGradeTheme(g).activeTab
                        : TECH_INACTIVE_PILL
                    }`}
                  >
                    Lớp {g}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
                {[
                  { id: "all", label: "Mọi ngôn ngữ", icon: Code2 },
                  { id: "python", label: "Python", icon: Code2 },
                  { id: "sql", label: "SQL", icon: Database },
                  { id: "html", label: "HTML/CSS", icon: Layout },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = selectedLang === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedLang(item.id as CodeLanguage | "all")}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                        active ? TECH_ACTIVE_PILL : TECH_INACTIVE_PILL
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CHALLENGE SELECTOR GRID */}
            {filteredChallenges.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredChallenges.map((item) => {
                  const isSelected = activeChallenge.id === item.id;
                  const done = completedIds.includes(item.id);
                  const gradeTheme = getGradeTheme(item.grade);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`text-left hallmark-surface overflow-hidden transition-all cursor-pointer ${
                        isSelected
                          ? "border-indigo-500 dark:border-cyan-400 ring-2 ring-indigo-500/20 dark:ring-cyan-400/20"
                          : gradeTheme.cardHoverBorder
                      }`}
                    >
                      <div className={`h-[3px] w-full bg-gradient-to-r ${gradeTheme.barGradient}`} />
                      <div className="p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-mono font-semibold px-2 py-0.5 rounded border ${gradeTheme.badgeClass}`}
                            >
                              Lớp {item.grade}
                            </span>
                            <span className="font-mono uppercase text-[var(--text-muted)]">
                              {item.language}
                            </span>
                          </div>
                          {done ? (
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Xong</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-mono font-semibold text-indigo-600 dark:text-cyan-400">
                              <Zap className="w-3 h-3 fill-current" />
                              <span>+{item.xpReward} XP</span>
                            </span>
                          )}
                        </div>

                        <div className="font-bold text-sm text-[var(--text-primary)] line-clamp-1">
                          {item.title}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] line-clamp-2">
                          {item.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="hallmark-surface p-8 text-center text-sm text-[var(--text-secondary)]">
                Không có bài tập phù hợp với bộ lọc hiện tại.
              </div>
            )}

            {/* ACTIVE WORKSPACE */}
            {activeChallenge && (
              <div className="space-y-3">
                {activeChallenge.lessonSlug && (
                  <div className="flex items-center justify-between gap-2 px-1 text-xs">
                    <span className="text-[var(--text-muted)]">
                      Bài thực hành gắn liền với lý thuyết SGK
                    </span>
                    <Link
                      href={`/learning/${activeChallenge.lessonSlug}`}
                      className={`inline-flex items-center gap-1.5 font-semibold ${TECH_LINK} hover:underline`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Xem lại lý thuyết bài học</span>
                    </Link>
                  </div>
                )}

                <CodePlayground
                  challenge={activeChallenge}
                  initialMode="rewrite"
                  allowSandboxLanguageSwitch
                  onChallengeCompleted={handleChallengeCompleted}
                />
              </div>
            )}
          </div>
        ) : (
          <CodePlayground initialMode="sandbox" allowSandboxLanguageSwitch />
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function CodeLabPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text-primary)]">
          <Navbar />
          <main className="flex-1 hallmark-container w-full py-16 text-center text-sm text-[var(--text-muted)]">
            Đang tải phòng thực hành Code Lab...
          </main>
          <Footer />
        </div>
      }
    >
      <CodeLabContent />
    </Suspense>
  );
}

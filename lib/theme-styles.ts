import { type GradeTheme } from "@/types/theme";

const GRADE_THEMES: Record<string, GradeTheme> = {
  "10": {
    badgeClass:
      "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-700/70",
    barGradient: "from-cyan-500 via-sky-500 to-blue-500",
    cardHoverBorder: "hover:border-cyan-400/80 dark:hover:border-cyan-500/60",
    iconBg:
      "bg-cyan-50 dark:bg-cyan-950/60 border-cyan-200 dark:border-cyan-800/80 text-cyan-600 dark:text-cyan-400",
    accentText: "text-cyan-600 dark:text-cyan-400",
    activeTab:
      "bg-gradient-to-r from-cyan-600 to-sky-500 text-white border-transparent shadow-sm shadow-cyan-500/25 font-semibold",
  },
  "11": {
    badgeClass:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-700/70",
    barGradient: "from-indigo-600 via-blue-600 to-cyan-500",
    cardHoverBorder: "hover:border-indigo-400/80 dark:hover:border-indigo-500/60",
    iconBg:
      "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800/80 text-indigo-600 dark:text-indigo-400",
    accentText: "text-indigo-600 dark:text-indigo-400",
    activeTab:
      "bg-gradient-to-r from-indigo-600 to-blue-600 text-white border-transparent shadow-sm shadow-indigo-500/25 font-semibold",
  },
  "12": {
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-700/70",
    barGradient: "from-violet-600 via-purple-500 to-indigo-500",
    cardHoverBorder: "hover:border-violet-400/80 dark:hover:border-violet-500/60",
    iconBg:
      "bg-violet-50 dark:bg-violet-950/60 border-violet-200 dark:border-violet-800/80 text-violet-600 dark:text-violet-400",
    accentText: "text-violet-600 dark:text-violet-400",
    activeTab:
      "bg-gradient-to-r from-violet-600 to-indigo-600 text-white border-transparent shadow-sm shadow-violet-500/25 font-semibold",
  },
};

/** Return cohesive Indigo-Cyan Tech color tokens tailored to Grade 10, 11, or 12. */
export function getGradeTheme(grade: number | string): GradeTheme {
  return GRADE_THEMES[String(grade)] ?? GRADE_THEMES["11"];
}

export const TECH_ACTIVE_PILL =
  "bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white border-transparent font-semibold shadow-sm shadow-indigo-500/25";

export const TECH_INACTIVE_PILL =
  "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)] hover:border-indigo-300 dark:hover:border-cyan-500/40 hover:bg-[var(--bg-subtle)]";

export const TECH_LINK =
  "text-indigo-600 dark:text-cyan-400 hover:text-indigo-700 dark:hover:text-cyan-300";

export const TECH_INPUT_FOCUS =
  "focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 focus:border-indigo-500 dark:focus:border-cyan-400";

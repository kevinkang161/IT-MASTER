export interface ExamRecord {
  examId: string;
  examTitle: string;
  score: number;
  maxScore: number;
  accuracy: number;
  date: string;
  isoDate?: string;
}

export interface DailyActivityBreakdown {
  practiceQuestions: number;
  codeLabs: number;
  videoQuizzes: number;
  lessons: number;
  exams: number;
}

export interface UserProgressData {
  completedLessons: string[];
  savedLessons: string[];
  completedCodeLabs: string[];
  completedVideoQuizzes: string[];
  totalQuestionsAnswered: number;
  totalQuestionsCorrect: number;
  examHistory: ExamRecord[];
  dailyActivity: Record<string, DailyActivityBreakdown>;
  dailySolvedKeys: Record<string, string[]>;
}

const EMPTY_DAY: DailyActivityBreakdown = {
  practiceQuestions: 0,
  codeLabs: 0,
  videoQuizzes: 0,
  lessons: 0,
  exams: 0,
};

const DEFAULT_PROGRESS: UserProgressData = {
  completedLessons: [],
  savedLessons: [],
  completedCodeLabs: [],
  completedVideoQuizzes: [],
  totalQuestionsAnswered: 0,
  totalQuestionsCorrect: 0,
  examHistory: [],
  dailyActivity: {},
  dailySolvedKeys: {},
};

/** Format a Date into local calendar YYYY-MM-DD (never UTC-shifted). */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTotalActivityCount(entry?: Partial<DailyActivityBreakdown> | null): number {
  if (!entry) return 0;
  return (
    (Number(entry.practiceQuestions) || 0) +
    (Number(entry.codeLabs) || 0) +
    (Number(entry.videoQuizzes) || 0) +
    (Number(entry.lessons) || 0) +
    (Number(entry.exams) || 0)
  );
}

function normalizeBreakdown(raw: unknown): DailyActivityBreakdown {
  if (!raw || typeof raw !== "object") return { ...EMPTY_DAY };
  const obj = raw as Record<string, unknown>;
  return {
    practiceQuestions: Math.max(0, Number(obj.practiceQuestions) || 0),
    codeLabs: Math.max(0, Number(obj.codeLabs) || 0),
    videoQuizzes: Math.max(0, Number(obj.videoQuizzes) || 0),
    lessons: Math.max(0, Number(obj.lessons) || 0),
    exams: Math.max(0, Number(obj.exams) || 0),
  };
}

function getStorageKey(userId?: string): string {
  return userId ? `itmaster_progress_${userId}` : "itmaster_progress_guest";
}

function getDraftStorageKey(userId: string | undefined, key: string): string {
  return `itmaster_code_draft_${userId || "guest"}_${key}`;
}

function persistProgress(userId: string | undefined, data: UserProgressData): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function getUserProgress(userId?: string): UserProgressData {
  if (typeof window === "undefined") return DEFAULT_PROGRESS;
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);

    const dailyActivity: Record<string, DailyActivityBreakdown> = {};
    if (parsed?.dailyActivity && typeof parsed.dailyActivity === "object") {
      for (const [k, v] of Object.entries(parsed.dailyActivity)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k)) {
          dailyActivity[k] = normalizeBreakdown(v);
        }
      }
    }

    const dailySolvedKeys: Record<string, string[]> = {};
    if (parsed?.dailySolvedKeys && typeof parsed.dailySolvedKeys === "object") {
      for (const [k, v] of Object.entries(parsed.dailySolvedKeys)) {
        if (Array.isArray(v)) {
          dailySolvedKeys[k] = v.filter((item): item is string => typeof item === "string");
        }
      }
    }

    return {
      completedLessons: Array.isArray(parsed?.completedLessons) ? parsed.completedLessons : [],
      savedLessons: Array.isArray(parsed?.savedLessons) ? parsed.savedLessons : [],
      completedCodeLabs: Array.isArray(parsed?.completedCodeLabs) ? parsed.completedCodeLabs : [],
      completedVideoQuizzes: Array.isArray(parsed?.completedVideoQuizzes)
        ? parsed.completedVideoQuizzes
        : [],
      totalQuestionsAnswered: Number(parsed?.totalQuestionsAnswered) || 0,
      totalQuestionsCorrect: Number(parsed?.totalQuestionsCorrect) || 0,
      examHistory: Array.isArray(parsed?.examHistory) ? parsed.examHistory : [],
      dailyActivity,
      dailySolvedKeys,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function incrementDailyField(
  current: UserProgressData,
  field: keyof DailyActivityBreakdown,
  amount = 1,
  dedupeKey?: string
): UserProgressData {
  const today = getLocalDateKey();
  const existingKeys = current.dailySolvedKeys[today] || [];

  if (dedupeKey && existingKeys.includes(dedupeKey)) {
    return current;
  }

  const prevDay = current.dailyActivity[today] || { ...EMPTY_DAY };
  const nextDay: DailyActivityBreakdown = {
    ...prevDay,
    [field]: prevDay[field] + amount,
  };

  return {
    ...current,
    dailyActivity: {
      ...current.dailyActivity,
      [today]: nextDay,
    },
    dailySolvedKeys: dedupeKey
      ? {
          ...current.dailySolvedKeys,
          [today]: [...existingKeys, dedupeKey],
        }
      : current.dailySolvedKeys,
  };
}

export function recordLessonCompleted(userId: string | undefined, lessonSlug: string): UserProgressData {
  let next = getUserProgress(userId);
  if (!next.completedLessons.includes(lessonSlug)) {
    next = {
      ...next,
      completedLessons: [...next.completedLessons, lessonSlug],
    };
  }
  next = incrementDailyField(next, "lessons", 1, `lesson:${lessonSlug}`);
  persistProgress(userId, next);
  return next;
}

export function recordCodeLabCompleted(
  userId: string | undefined,
  challengeId: string
): {
  progress: UserProgressData;
  newlyCompleted: boolean;
} {
  let next = getUserProgress(userId);
  const newlyCompleted = !next.completedCodeLabs.includes(challengeId);
  if (newlyCompleted) {
    next = {
      ...next,
      completedCodeLabs: [...next.completedCodeLabs, challengeId],
    };
  }
  // Counts once per calendar day per challenge so reviewing on a new day also lights up the heatmap
  next = incrementDailyField(next, "codeLabs", 1, `code:${challengeId}`);
  persistProgress(userId, next);
  return { progress: next, newlyCompleted };
}

export function recordVideoQuizCompleted(
  userId: string | undefined,
  videoId: string
): UserProgressData {
  let next = getUserProgress(userId);
  if (!next.completedVideoQuizzes.includes(videoId)) {
    next = {
      ...next,
      completedVideoQuizzes: [...next.completedVideoQuizzes, videoId],
    };
  }
  next = incrementDailyField(next, "videoQuizzes", 1, `video:${videoId}`);
  persistProgress(userId, next);
  return next;
}

export function toggleLessonSaved(userId: string | undefined, lessonSlug: string): UserProgressData {
  const current = getUserProgress(userId);
  const exists = current.savedLessons.includes(lessonSlug);
  const updated: UserProgressData = {
    ...current,
    savedLessons: exists
      ? current.savedLessons.filter((s) => s !== lessonSlug)
      : [...current.savedLessons, lessonSlug],
  };
  persistProgress(userId, updated);
  return updated;
}

export function recordQuestionPracticed(
  userId: string | undefined,
  isCorrect: boolean
): UserProgressData {
  let next = getUserProgress(userId);
  next = {
    ...next,
    totalQuestionsAnswered: next.totalQuestionsAnswered + 1,
    totalQuestionsCorrect: next.totalQuestionsCorrect + (isCorrect ? 1 : 0),
  };
  next = incrementDailyField(next, "practiceQuestions", 1);
  persistProgress(userId, next);
  return next;
}

export function recordExamSubmitted(
  userId: string | undefined,
  record: ExamRecord
): UserProgressData {
  const today = getLocalDateKey();
  let next = getUserProgress(userId);
  next = {
    ...next,
    examHistory: [{ ...record, isoDate: record.isoDate || today }, ...next.examHistory],
  };
  next = incrementDailyField(next, "exams", 1);
  persistProgress(userId, next);
  return next;
}

/**
 * Deterministic 12-month sample study history for the Demo Student account (Học thử).
 * Preserves a realistic Codeforces-like distribution (5-day active streak, 12-day max streak,
 * varied intensities 1..13 across the year) and merges seamlessly with real actions taken in session.
 */
export function getDemoSeedActivityMap(
  referenceDate: Date = new Date()
): Record<string, DailyActivityBreakdown> {
  const map: Record<string, DailyActivityBreakdown> = {};
  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  for (let offset = 0; offset < 365; offset++) {
    const d = new Date(base);
    d.setDate(base.getDate() - offset);
    const key = getLocalDateKey(d);

    // Guarantee current 5-day streak (offset 0..4) and a 6-day gap at offset 5
    if (offset >= 0 && offset <= 4) {
      const presets: DailyActivityBreakdown[] = [
        { practiceQuestions: 3, codeLabs: 1, videoQuizzes: 0, lessons: 1, exams: 0 }, // Today: 5
        { practiceQuestions: 6, codeLabs: 2, videoQuizzes: 1, lessons: 1, exams: 0 }, // Yesterday: 10
        { practiceQuestions: 2, codeLabs: 1, videoQuizzes: 0, lessons: 0, exams: 0 }, // -2d: 3
        { practiceQuestions: 4, codeLabs: 1, videoQuizzes: 1, lessons: 1, exams: 0 }, // -3d: 7
        { practiceQuestions: 2, codeLabs: 0, videoQuizzes: 0, lessons: 1, exams: 0 }, // -4d: 3
      ];
      map[key] = presets[offset];
      continue;
    }

    if (offset === 5 || offset === 17 || offset === 30) {
      continue; // Clean streak boundaries
    }

    // Guarantee a 12-day max streak window (offset 18..29)
    if (offset >= 18 && offset <= 29) {
      const intensity = ((offset * 7) % 9) + 2; // 2..10
      map[key] = {
        practiceQuestions: Math.max(1, intensity - 2),
        codeLabs: intensity >= 5 ? 1 : 0,
        videoQuizzes: intensity >= 7 ? 1 : 0,
        lessons: offset % 3 === 0 ? 1 : 0,
        exams: offset === 21 ? 1 : 0,
      };
      continue;
    }

    // Deterministic hash for remaining days over the past year (~40% active days)
    const seed =
      d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    const hash = ((seed * 2654435761) >>> 0) % 100;
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const threshold = isWeekend ? 52 : 36;

    if (hash < threshold) {
      const bucket = hash % 16;
      if (bucket < 6) {
        // Level 1 (1-2)
        map[key] = {
          practiceQuestions: (hash % 2) + 1,
          codeLabs: 0,
          videoQuizzes: 0,
          lessons: 0,
          exams: 0,
        };
      } else if (bucket < 11) {
        // Level 2 (3-5)
        map[key] = {
          practiceQuestions: (hash % 3) + 2,
          codeLabs: hash % 2,
          videoQuizzes: 0,
          lessons: 1,
          exams: 0,
        };
      } else if (bucket < 14) {
        // Level 3 (6-9)
        map[key] = {
          practiceQuestions: 5 + (hash % 2),
          codeLabs: 1,
          videoQuizzes: 1,
          lessons: hash % 2,
          exams: 0,
        };
      } else {
        // Level 4 (10-13)
        map[key] = {
          practiceQuestions: 8 + (hash % 3),
          codeLabs: 2,
          videoQuizzes: 1,
          lessons: 1,
          exams: 1,
        };
      }
    }
  }

  return map;
}

/** Merge real user dailyActivity with demo seed (only when isDemo is true). */
export function buildEffectiveActivityMap(
  progress: UserProgressData,
  isDemo: boolean,
  referenceDate: Date = new Date()
): Record<string, DailyActivityBreakdown> {
  if (!isDemo) {
    return progress.dailyActivity;
  }

  const merged: Record<string, DailyActivityBreakdown> = {
    ...getDemoSeedActivityMap(referenceDate),
  };

  for (const [dateKey, realEntry] of Object.entries(progress.dailyActivity)) {
    const base = merged[dateKey] || { ...EMPTY_DAY };
    merged[dateKey] = {
      practiceQuestions: base.practiceQuestions + realEntry.practiceQuestions,
      codeLabs: base.codeLabs + realEntry.codeLabs,
      videoQuizzes: base.videoQuizzes + realEntry.videoQuizzes,
      lessons: base.lessons + realEntry.lessons,
      exams: base.exams + realEntry.exams,
    };
  }

  return merged;
}

export interface CodeDraft {
  code: string;
  stdin: string;
  updatedAt: number;
}

export function getCodeDraft(userId: string | undefined, draftKey: string): CodeDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(getDraftStorageKey(userId, draftKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.code === "string") {
      return {
        code: parsed.code,
        stdin: typeof parsed.stdin === "string" ? parsed.stdin : "",
        updatedAt: Number(parsed.updatedAt) || Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCodeDraft(
  userId: string | undefined,
  draftKey: string,
  code: string,
  stdin: string
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: CodeDraft = { code, stdin, updatedAt: Date.now() };
    localStorage.setItem(getDraftStorageKey(userId, draftKey), JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function clearCodeDraft(userId: string | undefined, draftKey: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(getDraftStorageKey(userId, draftKey));
  } catch {
    // ignore
  }
}

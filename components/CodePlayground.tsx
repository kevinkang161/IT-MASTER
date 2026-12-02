"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  RotateCcw,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Terminal,
  Lightbulb,
  Code2,
  Database,
  Layout,
  Sparkles,
  Copy,
  Check,
  Loader2,
  FlaskConical,
  Keyboard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CodeChallenge,
  CodeLanguage,
  CodeRunResult,
  PlaygroundMode,
  TestCaseResult,
} from "@/types/code-lab";
import {
  buildHtmlPreview,
  DEFAULT_SCHOOL_SQL_SEED,
  evaluateCodeChallenge,
  runPythonCode,
  runSqlCode,
} from "@/lib/code-runners";
import { SANDBOX_TEMPLATES } from "@/lib/code-challenges";
import { useAuth } from "@/lib/auth/auth-context";
import {
  clearCodeDraft,
  getCodeDraft,
  getUserProgress,
  recordCodeLabCompleted,
  saveCodeDraft,
} from "@/lib/progress";
import { getGradeTheme, TECH_INPUT_FOCUS } from "@/lib/theme-styles";

interface CodePlaygroundProps {
  challenge?: CodeChallenge;
  initialMode?: PlaygroundMode;
  allowSandboxLanguageSwitch?: boolean;
  onChallengeCompleted?: (challengeId: string) => void;
}

const LANGUAGE_META: Record<
  CodeLanguage,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  python: {
    label: "Python 3",
    badgeClass:
      "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-700/70",
    icon: Code2,
  },
  sql: {
    label: "SQL (SQLite)",
    badgeClass:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-700/70",
    icon: Database,
  },
  html: {
    label: "HTML5 / CSS3",
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-700/70",
    icon: Layout,
  },
};

export function CodePlayground({
  challenge,
  initialMode,
  allowSandboxLanguageSwitch = false,
  onChallengeCompleted,
}: CodePlaygroundProps) {
  const { user, addXp } = useAuth();
  const resolvedDefaultMode: PlaygroundMode =
    initialMode || (challenge ? "challenge" : "sandbox");

  const [mode, setMode] = useState<PlaygroundMode>(resolvedDefaultMode);
  const [sandboxLang, setSandboxLang] = useState<CodeLanguage>(
    challenge?.language || "python"
  );
  const activeLanguage: CodeLanguage =
    mode === "sandbox" && allowSandboxLanguageSwitch
      ? sandboxLang
      : challenge?.language || sandboxLang;

  const draftKey = challenge
    ? `${challenge.id}_${mode}`
    : `sandbox_${activeLanguage}`;

  const getDefaultCodeFor = useCallback(
    (targetMode: PlaygroundMode, lang: CodeLanguage): { code: string; stdin: string } => {
      if (targetMode === "rewrite" && challenge) {
        const commentPrefix = lang === "sql" ? "-- " : lang === "html" ? "<!-- " : "# ";
        const commentSuffix = lang === "html" ? " -->" : "";
        return {
          code: `${commentPrefix}Chế độ tự gõ lại: Hãy tự viết lại code dựa trên kiến thức vừa học (bấm "Hiện code mẫu" nếu cần gợi ý)${commentSuffix}\n`,
          stdin: challenge.defaultStdin || "",
        };
      }
      if (targetMode === "challenge" && challenge) {
        return {
          code: challenge.starterCode,
          stdin: challenge.defaultStdin || "",
        };
      }
      const tpl = SANDBOX_TEMPLATES[lang];
      return {
        code: tpl.code,
        stdin: tpl.stdin,
      };
    },
    [challenge]
  );

  const [code, setCode] = useState<string>(() => {
    const def = getDefaultCodeFor(resolvedDefaultMode, challenge?.language || "python");
    return def.code;
  });
  const [stdin, setStdin] = useState<string>(() => {
    const def = getDefaultCodeFor(resolvedDefaultMode, challenge?.language || "python");
    return def.stdin;
  });

  const [showReference, setShowReference] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showSqlSchema, setShowSqlSchema] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  const [runtimeNotice, setRuntimeNotice] = useState<string>("");
  const [runResult, setRunResult] = useState<CodeRunResult | null>(null);
  const [testResults, setTestResults] = useState<TestCaseResult[] | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [justAwardedXp, setJustAwardedXp] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string>("");

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  // Sync mode if challenge prop changes
  useEffect(() => {
    if (challenge) {
      setSandboxLang(challenge.language);
    }
    setTestResults(null);
    setRunResult(null);
    setJustAwardedXp(false);
    setShowReference(false);
    setShowHint(false);
  }, [challenge?.id]);

  // Load completion state & saved draft from localStorage
  useEffect(() => {
    if (challenge) {
      const progress = getUserProgress(user?.id);
      setIsCompleted(progress.completedCodeLabs.includes(challenge.id));
    } else {
      setIsCompleted(false);
    }

    const saved = getCodeDraft(user?.id, draftKey);
    if (saved) {
      setCode(saved.code);
      setStdin(saved.stdin);
      setDraftSavedAt(
        new Date(saved.updatedAt).toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    } else {
      const def = getDefaultCodeFor(mode, activeLanguage);
      setCode(def.code);
      setStdin(def.stdin);
      setDraftSavedAt("");
    }
  }, [user?.id, draftKey, mode, activeLanguage, challenge, getDefaultCodeFor]);

  // Auto-save draft when code or stdin changes
  useEffect(() => {
    const timer = setTimeout(() => {
      saveCodeDraft(user?.id, draftKey, code, stdin);
      setDraftSavedAt(
        new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    }, 350);
    return () => clearTimeout(timer);
  }, [code, stdin, user?.id, draftKey]);

  // Auto-preview HTML/CSS cleanly when editing HTML mode
  useEffect(() => {
    if (activeLanguage === "html") {
      setRunResult({
        success: true,
        stdout: "Bản xem trước HTML5 / CSS3 tự động cập nhật.",
        htmlPreview: buildHtmlPreview(code, challenge?.htmlWrapTemplate),
        durationMs: 1,
      });
    }
  }, [code, activeLanguage, challenge?.htmlWrapTemplate]);

  const handleRunCode = useCallback(async () => {
    if (isRunning || isGrading) return;
    setIsRunning(true);
    setTestResults(null);
    setRuntimeNotice(
      activeLanguage === "python"
        ? "Đang thực thi Python (lần đầu sẽ tải trình thông dịch WebAssembly ~10MB)..."
        : activeLanguage === "sql"
        ? "Đang chạy truy vấn SQLite..."
        : "Đang dựng xem trước HTML/CSS..."
    );

    try {
      if (activeLanguage === "python") {
        const res = await runPythonCode(code, stdin, { echoInput: true });
        setRunResult(res);
      } else if (activeLanguage === "sql") {
        const res = await runSqlCode(
          code,
          challenge?.sqlSeed || DEFAULT_SCHOOL_SQL_SEED
        );
        setRunResult(res);
      } else {
        setRunResult({
          success: true,
          stdout: "Đã cập nhật bản xem trước HTML/CSS.",
          htmlPreview: buildHtmlPreview(code, challenge?.htmlWrapTemplate),
          durationMs: 2,
        });
      }
    } finally {
      setRuntimeNotice("");
      setIsRunning(false);
    }
  }, [isRunning, isGrading, activeLanguage, code, stdin, challenge]);

  const handleCheckTestCases = async () => {
    if (!challenge || isRunning || isGrading) return;
    setIsGrading(true);
    setRuntimeNotice(
      challenge.language === "python"
        ? "Đang chạy bộ kiểm thử Python..."
        : "Đang kiểm tra kết quả bài tập..."
    );

    try {
      const evaluation = await evaluateCodeChallenge(challenge, code);
      setTestResults(evaluation.results);
      setRunResult(evaluation.lastRun);

      if (evaluation.allPassed) {
        const { newlyCompleted } = recordCodeLabCompleted(user?.id, challenge.id);
        setIsCompleted(true);
        if (newlyCompleted) {
          addXp(challenge.xpReward, `Hoàn thành thực hành code: ${challenge.title}`);
          setJustAwardedXp(true);
        }
        onChallengeCompleted?.(challenge.id);
      }
    } finally {
      setRuntimeNotice("");
      setIsGrading(false);
    }
  };

  const handleReset = () => {
    clearCodeDraft(user?.id, draftKey);
    const def = getDefaultCodeFor(mode, activeLanguage);
    setCode(def.code);
    setStdin(def.stdin);
    setTestResults(null);
    setDraftSavedAt("");
    if (activeLanguage !== "html") {
      setRunResult(null);
    }
  };

  const handleLoadReferenceIntoEditor = () => {
    if (!challenge) return;
    setCode(challenge.referenceCode);
    setStdin(challenge.defaultStdin || "");
    setTestResults(null);
  };

  const handleCopyReference = async () => {
    if (!challenge) return;
    try {
      await navigator.clipboard.writeText(challenge.referenceCode);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl/Cmd + Enter to run
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleRunCode();
      return;
    }

    // Tab indentation
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const indent = activeLanguage === "python" ? "    " : "  ";
      const updated = code.substring(0, start) + indent + code.substring(end);
      setCode(updated);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + indent.length;
          textareaRef.current.selectionEnd = start + indent.length;
        }
      });
    }
  };

  const syncGutterScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const lineCount = Math.max(code.split("\n").length, 10);
  const langMeta = LANGUAGE_META[activeLanguage];
  const LangIcon = langMeta.icon;
  const barGradient = challenge
    ? getGradeTheme(challenge.grade).barGradient
    : "from-indigo-600 via-blue-500 to-cyan-400";

  return (
    <div className="hallmark-surface overflow-hidden">
      <div className={`h-1 w-full bg-gradient-to-r ${barGradient}`} />

      {/* TOP HEADER & MODE TABS */}
      <div className="p-4 sm:p-5 border-b border-[var(--border)] bg-[var(--surface)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-mono font-semibold border ${langMeta.badgeClass}`}
              >
                <LangIcon className="w-3.5 h-3.5" />
                <span>{langMeta.label}</span>
              </span>
              {challenge && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono font-semibold border ${
                    getGradeTheme(challenge.grade).badgeClass
                  }`}
                >
                  Lớp {challenge.grade}
                </span>
              )}
              {isCompleted && challenge && (
                <Badge variant="success">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Đã vượt qua (+{challenge.xpReward} XP)</span>
                </Badge>
              )}
            </div>

            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              {challenge ? challenge.title : "Phòng thực hành & Chạy thử Code tự do"}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {challenge
                ? challenge.description
                : "Chọn ngôn ngữ Python 3, SQL hoặc HTML5/CSS3 để viết code và kiểm tra kết quả trực tiếp trên trình duyệt."}
            </p>
          </div>

          {/* MODE TABS */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[var(--bg-subtle)] border border-[var(--border)] rounded-xl text-xs font-semibold shrink-0 self-start">
            {challenge && (
              <>
                <button
                  type="button"
                  onClick={() => setMode("rewrite")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    mode === "rewrite"
                      ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Tự gõ lại</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode("challenge")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    mode === "challenge"
                      ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Bài tập kiểm thử</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setMode("sandbox")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                mode === "sandbox"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sandbox tự do</span>
            </button>
          </div>
        </div>

        {/* SANDBOX LANGUAGE SELECTOR (when in sandbox & allowed) */}
        {mode === "sandbox" && allowSandboxLanguageSwitch && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-medium text-[var(--text-muted)] mr-1">
              Ngôn ngữ chạy thử:
            </span>
            {(["python", "sql", "html"] as CodeLanguage[]).map((lang) => {
              const meta = LANGUAGE_META[lang];
              const Icon = meta.icon;
              const active = sandboxLang === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    setSandboxLang(lang);
                    setTestResults(null);
                    setRunResult(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white border-transparent shadow-sm"
                      : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* INSTRUCTIONS & HELPERS FOR CHALLENGE / REWRITE MODES */}
        {challenge && mode !== "sandbox" && (
          <div className="p-3.5 sm:p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[var(--text-primary)]">
                {mode === "rewrite"
                  ? "Mục tiêu ghi nhớ (tự gõ lại không nhìn mẫu):"
                  : "Yêu cầu bài tập thực hành:"}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)] text-amber-700 dark:text-amber-300 font-medium hover:border-amber-400 transition cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{showHint ? "Ẩn gợi ý" : "Xem gợi ý"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowReference((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)] text-indigo-600 dark:text-cyan-400 font-medium hover:border-indigo-400 dark:hover:border-cyan-400 transition cursor-pointer"
                >
                  {showReference ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showReference ? "Ẩn code mẫu" : "Hiện code mẫu"}</span>
                </button>
              </div>
            </div>

            <ul className="list-disc pl-5 space-y-1 text-[var(--text-secondary)]">
              {challenge.instructions.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ul>

            {showHint && (
              <div className="p-3 rounded-lg bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 leading-relaxed">
                <strong>Gợi ý:</strong> {challenge.hint}
              </div>
            )}

            {showReference && (
              <div className="rounded-lg overflow-hidden border border-indigo-500/30 bg-[#070d1f] text-slate-100">
                <div className="px-3 py-2 bg-[#0b132b] border-b border-indigo-500/20 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-cyan-300 font-semibold font-mono">
                    Code mẫu tham khảo ({langMeta.label})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleLoadReferenceIntoEditor}
                      className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition cursor-pointer"
                    >
                      Nạp vào khung code để chạy thử
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyReference}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-slate-300 hover:text-white hover:bg-indigo-500/20 transition cursor-pointer"
                    >
                      {copiedRef ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedRef ? "Đã chép" : "Sao chép"}</span>
                    </button>
                  </div>
                </div>
                <pre className="p-3 overflow-x-auto text-xs font-mono leading-relaxed text-slate-100">
                  <code>{challenge.referenceCode}</code>
                </pre>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SPLIT WORKSPACE: EDITOR LEFT + OUTPUT/PREVIEW RIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* CODE EDITOR COLUMN */}
        <div className="lg:col-span-7 flex flex-col border-b lg:border-b-0 lg:border-r border-[var(--border)] bg-[#070d1f]">
          {/* Editor Toolbar */}
          <div className="px-3.5 py-2 bg-[#0b132b] border-b border-indigo-500/20 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-400/80" />
                <span className="w-2 h-2 rounded-full bg-amber-400/80" />
                <span className="w-2 h-2 rounded-full bg-cyan-400/80" />
              </span>
              <span className="font-mono text-cyan-300 font-semibold">
                {activeLanguage === "python"
                  ? "main.py"
                  : activeLanguage === "sql"
                  ? "query.sql"
                  : "index.html"}
              </span>
              {draftSavedAt && (
                <span className="text-[10px] text-slate-400 hidden sm:inline">
                  · Tự lưu lúc {draftSavedAt}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {activeLanguage === "sql" && (
                <button
                  type="button"
                  onClick={() => setShowSqlSchema((v) => !v)}
                  className="px-2 py-0.5 rounded bg-indigo-500/20 text-cyan-300 hover:bg-indigo-500/30 transition cursor-pointer"
                >
                  {showSqlSchema ? "Ẩn sơ đồ bảng" : "Xem bảng mẫu"}
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                title="Khôi phục code mặc định"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Làm mới</span>
              </button>
            </div>
          </div>

          {showSqlSchema && activeLanguage === "sql" && (
            <div className="px-4 py-2.5 bg-[#0e1938] border-b border-indigo-500/25 text-[11px] text-slate-200 font-mono space-y-1">
              <div className="text-cyan-300 font-semibold font-sans">
                Các bảng có sẵn trong CSDL SQLite mẫu:
              </div>
              <div>• Lop (MaLop, TenLop, SiSo)</div>
              <div>• HocSinh (MaHS, HoTen, NgaySinh, DiemTB, MaLop)</div>
              <div>• PhongBan (MaPB, TenPB)</div>
              <div>• NhanVien (MaNV, HoTen, Luong, MaPB)</div>
            </div>
          )}

          {/* Code Editor with synchronized line numbers */}
          <div className="relative flex min-h-[290px] sm:min-h-[340px] max-h-[440px]">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-10 sm:w-12 py-3.5 px-2 text-right font-mono text-xs leading-relaxed text-slate-500 bg-[#050a18] border-r border-indigo-500/15 select-none overflow-hidden shrink-0 tabular-nums"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>

            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              onScroll={syncGutterScroll}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-label="Trình soạn thảo mã nguồn"
              className="flex-1 w-full p-3.5 bg-transparent text-slate-100 font-mono text-xs sm:text-sm leading-relaxed resize-none focus:outline-none overflow-auto caret-cyan-400"
            />
          </div>

          {/* Python STDIN box */}
          {activeLanguage === "python" && (
            <div className="p-3 bg-[#0a1126] border-t border-indigo-500/20 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <label
                  htmlFor={`stdin-${draftKey}`}
                  className="font-semibold text-cyan-300 font-mono"
                >
                  Dữ liệu đầu vào (stdin cho hàm input()):
                </label>
                <span className="text-slate-400 hidden sm:inline">
                  Mỗi lần gọi input() tương ứng 1 dòng
                </span>
              </div>
              <textarea
                id={`stdin-${draftKey}`}
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                rows={2}
                placeholder="Ví dụ: 8.5 (nhấn Enter để nhập thêm dòng nếu có nhiều lệnh input())"
                className={`w-full px-3 py-2 rounded-lg bg-[#050915] border border-indigo-500/25 text-slate-100 font-mono text-xs placeholder:text-slate-500 ${TECH_INPUT_FOCUS}`}
              />
            </div>
          )}

          {/* ACTION BAR */}
          <div className="p-3 bg-[#0b132b] border-t border-indigo-500/20 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Mẹo: Nhấn <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono">Ctrl + Enter</kbd> để chạy nhanh
            </span>

            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <Button
                type="button"
                size="sm"
                onClick={handleRunCode}
                disabled={isRunning || isGrading}
                isLoading={isRunning}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{activeLanguage === "html" ? "Cập nhật xem trước" : "Chạy code"}</span>
              </Button>

              {challenge && mode !== "sandbox" && (
                <Button
                  type="button"
                  size="sm"
                  variant="success"
                  onClick={handleCheckTestCases}
                  disabled={isRunning || isGrading}
                  isLoading={isGrading}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Kiểm tra Test Case (+{challenge.xpReward} XP)</span>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* OUTPUT / LIVE PREVIEW / TEST CASES COLUMN */}
        <div className="lg:col-span-5 flex flex-col bg-[var(--surface)] min-h-[290px]">
          <div className="px-4 py-2.5 border-b border-[var(--border)] bg-[var(--bg-subtle)] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
              <Terminal className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
              <span>
                {activeLanguage === "html" ? "Xem trước giao diện trực tiếp" : "Kết quả thực thi"}
              </span>
            </div>
            {runResult && (
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {runResult.durationMs} ms
              </span>
            )}
          </div>

          <div className="flex-1 p-4 space-y-4 overflow-auto max-h-[480px]">
            {runtimeNotice && (
              <div className="p-3 rounded-lg bg-[var(--accent-subtle)] border border-indigo-200 dark:border-cyan-500/30 text-xs text-indigo-700 dark:text-cyan-300 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{runtimeNotice}</span>
              </div>
            )}

            {justAwardedXp && challenge && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>Tuyệt vời! Bạn đã vượt qua toàn bộ Test Case và nhận +{challenge.xpReward} XP.</span>
              </div>
            )}

            {/* HTML Live Preview */}
            {activeLanguage === "html" && runResult?.htmlPreview && (
              <div className="rounded-xl overflow-hidden border border-[var(--border)] bg-white shadow-sm">
                <iframe
                  title="Xem trước HTML/CSS"
                  sandbox="allow-scripts"
                  srcDoc={runResult.htmlPreview}
                  className="w-full h-[250px] border-0 bg-white"
                />
              </div>
            )}

            {/* Console stdout / stderr */}
            {activeLanguage !== "html" && runResult && (
              <div className="space-y-3">
                {runResult.stderr ? (
                  <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 space-y-1">
                    <div className="text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                      <XCircle className="w-4 h-4" />
                      <span>Thông báo lỗi</span>
                    </div>
                    <pre className="text-xs font-mono text-rose-800 dark:text-rose-200 whitespace-pre-wrap leading-relaxed">
                      {runResult.stderr}
                    </pre>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-[#070d1f] border border-indigo-500/25 text-slate-100 font-mono text-xs leading-relaxed">
                    <div className="text-[10px] uppercase text-cyan-400 font-semibold mb-1.5">
                      Stdout / Console
                    </div>
                    <pre className="whitespace-pre-wrap">
                      {runResult.stdout || "(Chương trình chạy xong, không có kết quả in ra)"}
                    </pre>
                  </div>
                )}

                {/* SQL Table Results */}
                {runResult.sqlTables && runResult.sqlTables.length > 0 && (
                  <div className="space-y-3">
                    {runResult.sqlTables.map((table, tIdx) => (
                      <div
                        key={tIdx}
                        className="overflow-x-auto rounded-lg border border-[var(--border)]"
                      >
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[var(--bg-subtle)] text-[var(--text-primary)] font-mono border-b border-[var(--border)]">
                            <tr>
                              {table.columns.map((col, cIdx) => (
                                <th key={cIdx} className="px-3 py-2 font-semibold whitespace-nowrap">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border)] bg-[var(--surface)] font-mono">
                            {table.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-[var(--bg-subtle)]/50">
                                {row.map((cell, cellIdx) => (
                                  <td
                                    key={cellIdx}
                                    className="px-3 py-2 text-[var(--text-secondary)] whitespace-nowrap"
                                  >
                                    {cell === null ? "NULL" : String(cell)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!runResult && !runtimeNotice && (
              <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center p-4 space-y-2 text-[var(--text-muted)]">
                <Code2 className="w-8 h-8 text-indigo-500/50 dark:text-cyan-400/50" />
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Nhấn <strong>&ldquo;Chạy code&rdquo;</strong> để xem kết quả thực thi tại đây.
                </p>
                <p className="text-[11px] max-w-xs">
                  Hỗ trợ chạy trực tiếp trên trình duyệt — bản nháp của bạn được tự động lưu lại.
                </p>
              </div>
            )}

            {/* TEST CASE RESULTS */}
            {testResults && testResults.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  Kết quả kiểm tra Test Case ({testResults.filter((t) => t.passed).length}/
                  {testResults.length} đạt)
                </div>
                <div className="space-y-2">
                  {testResults.map((tc) => (
                    <div
                      key={tc.id}
                      className={`p-3 rounded-lg border text-xs space-y-1 ${
                        tc.passed
                          ? "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70"
                          : "bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/70"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold">
                        <span className="text-[var(--text-primary)]">{tc.label}</span>
                        {tc.passed ? (
                          <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Đạt</span>
                          </span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 shrink-0">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Chưa đạt</span>
                          </span>
                        )}
                      </div>
                      {!tc.passed && (
                        <div className="text-[11px] font-mono text-[var(--text-secondary)] space-y-0.5 pt-1">
                          <div>Mong đợi: {tc.expectedSummary}</div>
                          <div>Thực tế: {tc.actualSummary}</div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

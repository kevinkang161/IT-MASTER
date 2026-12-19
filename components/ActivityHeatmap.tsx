"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Flame, CalendarDays, Activity } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  DailyActivityBreakdown,
  getLocalDateKey,
  getTotalActivityCount,
} from "@/lib/progress";
import { TECH_INPUT_FOCUS } from "@/lib/theme-styles";

interface ActivityHeatmapProps {
  activityMap: Record<string, DailyActivityBreakdown>;
  isDemo?: boolean;
}

type IntensityLevel = 0 | 1 | 2 | 3 | 4;

interface CalendarCell {
  date: Date;
  dateKey: string;
  inRange: boolean;
  isFuture: boolean;
  total: number;
  level: IntensityLevel;
  breakdown: DailyActivityBreakdown;
}

const EMPTY_BREAKDOWN: DailyActivityBreakdown = {
  practiceQuestions: 0,
  codeLabs: 0,
  videoQuizzes: 0,
  lessons: 0,
  exams: 0,
};

const LEVEL_CLASSES: Record<IntensityLevel, string> = {
  0: "bg-[#ebedf0] dark:bg-[#162038] border-black/[0.05] dark:border-white/[0.05]",
  1: "bg-[#9be9a8] dark:bg-[#0e4429] border-[#82d991] dark:border-[#155d38]",
  2: "bg-[#40c463] dark:bg-[#006d32] border-[#33ad54] dark:border-[#0a8742]",
  3: "bg-[#30a14e] dark:bg-[#26a641] border-[#278841] dark:border-[#2fbd4d]",
  4: "bg-[#216e39] dark:bg-[#39d353] border-[#1a572d] dark:border-[#4ae164]",
};

const MONTH_LABELS_VI = [
  "Th1",
  "Th2",
  "Th3",
  "Th4",
  "Th5",
  "Th6",
  "Th7",
  "Th8",
  "Th9",
  "Th10",
  "Th11",
  "Th12",
];

const WEEKDAY_NAMES_VI = [
  "Chủ Nhật",
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
];

function getIntensityLevel(total: number): IntensityLevel {
  if (total <= 0) return 0;
  if (total <= 2) return 1;
  if (total <= 5) return 2;
  if (total <= 9) return 3;
  return 4;
}

/** Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6. */
function getMondayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

function formatVietnameseDate(d: Date): string {
  const wd = WEEKDAY_NAMES_VI[d.getDay()];
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${wd}, ${day}/${month}/${year}`;
}

export function ActivityHeatmap({ activityMap, isDemo = false }: ActivityHeatmapProps) {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const currentYear = today.getFullYear();
  const yearOptions = useMemo(() => {
    const years = new Set<number>([currentYear, currentYear - 1]);
    for (const key of Object.keys(activityMap)) {
      const y = Number(key.slice(0, 4));
      if (!Number.isNaN(y) && y >= 2020 && y <= currentYear + 1) {
        years.add(y);
      }
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [activityMap, currentYear]);

  const [selectedPeriod, setSelectedPeriod] = useState<string>("rolling");
  const [hoveredTooltip, setHoveredTooltip] = useState<{
    cell: CalendarCell;
    x: number;
    y: number;
  } | null>(null);
  const [selectedCell, setSelectedCell] = useState<CalendarCell | null>(null);

  useEffect(() => {
    if (!hoveredTooltip) return;
    const clear = () => setHoveredTooltip(null);
    window.addEventListener("scroll", clear, { passive: true });
    return () => window.removeEventListener("scroll", clear);
  }, [hoveredTooltip]);

  const { weeks, monthHeaders, periodStats, globalStats } = useMemo(() => {
    let rangeStart: Date;
    let rangeEnd: Date;

    if (selectedPeriod === "rolling") {
      rangeEnd = new Date(today);
      rangeStart = new Date(today);
      rangeStart.setDate(rangeEnd.getDate() - 364);
    } else {
      const yr = Number(selectedPeriod) || currentYear;
      rangeStart = new Date(yr, 0, 1);
      rangeEnd = new Date(yr, 11, 31);
    }

    // Snap grid start to Monday and grid end to Sunday
    const gridStart = new Date(rangeStart);
    gridStart.setDate(rangeStart.getDate() - getMondayIndex(rangeStart));

    const gridEnd = new Date(rangeEnd);
    gridEnd.setDate(rangeEnd.getDate() + (6 - getMondayIndex(rangeEnd)));

    const builtWeeks: CalendarCell[][] = [];
    const cursor = new Date(gridStart);

    let periodTotal = 0;
    let periodActiveDays = 0;
    let periodLongestStreak = 0;
    let runningPeriodStreak = 0;

    while (cursor <= gridEnd) {
      const weekCol: CalendarCell[] = [];
      for (let dow = 0; dow < 7; dow++) {
        const cellDate = new Date(
          cursor.getFullYear(),
          cursor.getMonth(),
          cursor.getDate()
        );
        const dateKey = getLocalDateKey(cellDate);
        const inRange = cellDate >= rangeStart && cellDate <= rangeEnd;
        const isFuture = cellDate > today;
        const breakdown =
          inRange && !isFuture && activityMap[dateKey]
            ? activityMap[dateKey]
            : EMPTY_BREAKDOWN;
        const total = inRange && !isFuture ? getTotalActivityCount(breakdown) : 0;
        const level = getIntensityLevel(total);

        if (inRange && !isFuture) {
          periodTotal += total;
          if (total > 0) {
            periodActiveDays += 1;
            runningPeriodStreak += 1;
            if (runningPeriodStreak > periodLongestStreak) {
              periodLongestStreak = runningPeriodStreak;
            }
          } else {
            runningPeriodStreak = 0;
          }
        }

        weekCol.push({
          date: cellDate,
          dateKey,
          inRange,
          isFuture,
          total,
          level,
          breakdown,
        });

        cursor.setDate(cursor.getDate() + 1);
      }
      builtWeeks.push(weekCol);
    }

    // Build non-overlapping month labels positioned above week columns
    const headers: { colIndex: number; label: string }[] = [];
    let lastMonth = -1;
    let lastCol = -10;

    builtWeeks.forEach((week, colIdx) => {
      const firstInRange = week.find((c) => c.inRange);
      if (!firstInRange) return;
      // Prefer the 1st of a month inside this week if present
      const monthStartCell =
        week.find((c) => c.inRange && c.date.getDate() === 1) ||
        (colIdx === 0 ? firstInRange : null);

      if (monthStartCell) {
        const m = monthStartCell.date.getMonth();
        if (m !== lastMonth && colIdx - lastCol >= 2) {
          headers.push({ colIndex: colIdx, label: MONTH_LABELS_VI[m] });
          lastMonth = m;
          lastCol = colIdx;
        }
      }
    });

    // Global stats (all time, last 30 days, current streak, all-time max streak)
    let allTimeTotal = 0;
    let last30DaysTotal = 0;
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 29);

    const activeDateKeys: string[] = [];
    for (const [k, entry] of Object.entries(activityMap)) {
      const count = getTotalActivityCount(entry);
      if (count <= 0) continue;
      const [yy, mm, dd] = k.split("-").map(Number);
      const dt = new Date(yy, mm - 1, dd);
      if (dt > today) continue;

      allTimeTotal += count;
      activeDateKeys.push(k);
      if (dt >= thirtyDaysAgo && dt <= today) {
        last30DaysTotal += count;
      }
    }

    activeDateKeys.sort();
    let allTimeMaxStreak = 0;
    let curRun = 0;
    let prevDate: Date | null = null;

    for (const k of activeDateKeys) {
      const [yy, mm, dd] = k.split("-").map(Number);
      const dt = new Date(yy, mm - 1, dd);
      if (prevDate) {
        const diffDays = Math.round(
          (dt.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        curRun = diffDays === 1 ? curRun + 1 : 1;
      } else {
        curRun = 1;
      }
      if (curRun > allTimeMaxStreak) allTimeMaxStreak = curRun;
      prevDate = dt;
    }

    // Current streak ending today (or yesterday if today hasn't had an activity yet)
    let currentStreak = 0;
    const checkCursor = new Date(today);
    const todayCount = getTotalActivityCount(activityMap[getLocalDateKey(checkCursor)]);
    if (todayCount === 0) {
      checkCursor.setDate(checkCursor.getDate() - 1);
    }
    while (true) {
      const c = getTotalActivityCount(activityMap[getLocalDateKey(checkCursor)]);
      if (c > 0) {
        currentStreak += 1;
        checkCursor.setDate(checkCursor.getDate() - 1);
      } else {
        break;
      }
    }

    return {
      weeks: builtWeeks,
      monthHeaders: headers,
      periodStats: {
        total: periodTotal,
        activeDays: periodActiveDays,
        longestStreak: periodLongestStreak,
      },
      globalStats: {
        allTimeTotal,
        last30DaysTotal,
        allTimeMaxStreak,
        currentStreak,
      },
    };
  }, [activityMap, selectedPeriod, today, currentYear]);

  const handleCellMouseEnter = (
    e: React.MouseEvent<HTMLButtonElement>,
    cell: CalendarCell
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const viewportW = typeof window !== "undefined" ? window.innerWidth : 1200;
    const clampedX = Math.min(Math.max(rect.left + rect.width / 2, 145), viewportW - 145);
    setHoveredTooltip({
      cell,
      x: clampedX,
      y: rect.top,
    });
  };

  const periodLabel =
    selectedPeriod === "rolling"
      ? "12 tháng qua"
      : `năm ${selectedPeriod}`;

  return (
    <Card className="overflow-hidden">
      <div className="h-1 w-full bg-gradient-to-r from-[#40c463] via-[#30a14e] to-[#216e39] dark:from-[#006d32] dark:via-[#26a641] dark:to-[#39d353]" />

      <div className="p-6 sm:p-7 space-y-5">
        {/* TOP BAR: TITLE + PERIOD SELECTOR */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <Activity className="w-4 h-4 text-[#216e39] dark:text-[#39d353]" />
              <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Bảng tiến độ hoạt động làm bài
              </h3>
              {isDemo && (
                <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70">
                  Dữ liệu mẫu + Phiên hiện tại
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              <strong className="font-mono text-[var(--text-primary)] tabular-nums">
                {periodStats.total}
              </strong>{" "}
              hoạt động hoàn thành trong {periodLabel} · Làm càng nhiều bài màu xanh càng đậm
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <CalendarDays className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            <select
              aria-label="Chọn khoảng thời gian hiển thị tiến độ"
              value={selectedPeriod}
              onChange={(e) => {
                setSelectedPeriod(e.target.value);
                setSelectedCell(null);
              }}
              className={`text-xs font-medium px-3 py-1.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text-primary)] cursor-pointer ${TECH_INPUT_FOCUS}`}
            >
              <option value="rolling">12 tháng gần nhất</option>
              {yearOptions.map((yr) => (
                <option key={yr} value={String(yr)}>
                  Năm {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* HEATMAP SCROLLABLE CALENDAR GRID */}
        <div
          className="overflow-x-auto pb-2"
          onMouseLeave={() => setHoveredTooltip(null)}
        >
          <div className="inline-block min-w-max">
            {/* Month labels row */}
            <div className="flex items-center mb-1.5 relative h-4 text-[11px] font-mono text-[var(--text-muted)]">
              {monthHeaders.map((mh) => (
                <span
                  key={`${mh.label}-${mh.colIndex}`}
                  style={{ left: `${30 + mh.colIndex * 15}px` }}
                  className="absolute top-0 whitespace-nowrap"
                >
                  {mh.label}
                </span>
              ))}
            </div>

            {/* Weekday labels + 53-week columns */}
            <div className="flex items-start gap-1.5">
              {/* Left weekday gutter (Mon..Sun, showing T2, T4, T6, CN) */}
              <div className="w-6 shrink-0 grid grid-rows-7 gap-[3px] text-[10px] font-mono text-[var(--text-muted)] leading-[12px] pr-1 select-none">
                <span className="h-[12px] flex items-center">T2</span>
                <span className="h-[12px]" />
                <span className="h-[12px] flex items-center">T4</span>
                <span className="h-[12px]" />
                <span className="h-[12px] flex items-center">T6</span>
                <span className="h-[12px]" />
                <span className="h-[12px] flex items-center">CN</span>
              </div>

              {/* Columns of weeks */}
              <div className="flex gap-[3px]">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                    {week.map((cell) => {
                      if (!cell.inRange) {
                        return (
                          <span
                            key={cell.dateKey}
                            className="w-[12px] h-[12px] rounded-[2.5px] opacity-0 pointer-events-none"
                          />
                        );
                      }

                      if (cell.isFuture) {
                        return (
                          <span
                            key={cell.dateKey}
                            className="w-[12px] h-[12px] rounded-[2.5px] bg-[var(--bg-subtle)]/45 border border-dashed border-[var(--border)]/50"
                          />
                        );
                      }

                      const isSelected = selectedCell?.dateKey === cell.dateKey;

                      return (
                        <button
                          key={cell.dateKey}
                          type="button"
                          aria-label={`${formatVietnameseDate(cell.date)}: ${cell.total} hoạt động`}
                          onMouseEnter={(e) => handleCellMouseEnter(e, cell)}
                          onFocus={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredTooltip({
                              cell,
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                            });
                          }}
                          onBlur={() => setHoveredTooltip(null)}
                          onClick={() =>
                            setSelectedCell((prev) =>
                              prev?.dateKey === cell.dateKey ? null : cell
                            )
                          }
                          className={`w-[12px] h-[12px] rounded-[2.5px] border transition-transform duration-100 cursor-pointer hover:scale-125 hover:z-10 focus:outline-none ${
                            LEVEL_CLASSES[cell.level]
                          } ${
                            isSelected
                              ? "ring-2 ring-indigo-500 dark:ring-cyan-300 ring-offset-1 dark:ring-offset-[#0f1830]"
                              : ""
                          }`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* LEGEND BAR */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-[var(--text-muted)] pt-1">
          <span>
            Nhấp hoặc rê chuột vào từng ô ngày để xem chi tiết số câu luyện tập, Code Lab, bài giảng và đề thi.
          </span>

          <div className="flex items-center gap-1.5 font-mono shrink-0 ml-auto">
            <span>Ít</span>
            {([0, 1, 2, 3, 4] as IntensityLevel[]).map((lvl) => (
              <span
                key={lvl}
                title={
                  lvl === 0
                    ? "0 hoạt động"
                    : lvl === 1
                    ? "1–2 hoạt động"
                    : lvl === 2
                    ? "3–5 hoạt động"
                    : lvl === 3
                    ? "6–9 hoạt động"
                    : "10+ hoạt động"
                }
                className={`w-[12px] h-[12px] rounded-[2.5px] border inline-block ${LEVEL_CLASSES[lvl]}`}
              />
            ))}
            <span>Nhiều</span>
          </div>
        </div>

        {/* SELECTED DAY DETAIL PILL (especially handy on mobile touch) */}
        {selectedCell && (
          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-emerald-300/70 dark:border-emerald-700/60 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="font-bold text-[var(--text-primary)]">
                {formatVietnameseDate(selectedCell.date)}:
              </span>{" "}
              <span className="font-mono font-semibold text-[#216e39] dark:text-[#39d353]">
                {selectedCell.total} hoạt động
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--text-secondary)]">
              <span>Trắc nghiệm: {selectedCell.breakdown.practiceQuestions}</span>
              <span>·</span>
              <span>Code Lab: {selectedCell.breakdown.codeLabs}</span>
              <span>·</span>
              <span>Video: {selectedCell.breakdown.videoQuizzes}</span>
              <span>·</span>
              <span>Bài học: {selectedCell.breakdown.lessons}</span>
              <span>·</span>
              <span>Đề thi: {selectedCell.breakdown.exams}</span>
            </div>
          </div>
        )}

        {/* CODEFORCES-STYLE 2x3 SUMMARY METRICS BLOCK */}
        <div className="pt-4 border-t border-[var(--border)] grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)]/75 border border-[var(--border)]">
            <div className="text-lg sm:text-xl font-extrabold font-mono text-[var(--text-primary)] tabular-nums">
              {globalStats.allTimeTotal} bài
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Tổng hoạt động tích lũy
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)]/75 border border-[var(--border)]">
            <div className="text-lg sm:text-xl font-extrabold font-mono text-[#216e39] dark:text-[#39d353] tabular-nums">
              {globalStats.last30DaysTotal} bài
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Trong 30 ngày gần nhất
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)]/75 border border-[var(--border)]">
            <div className="text-lg sm:text-xl font-extrabold font-mono text-[var(--text-primary)] tabular-nums">
              {periodStats.activeDays} ngày
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Số ngày làm bài ({periodLabel})
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)]/75 border border-[var(--border)]">
            <div className="text-lg sm:text-xl font-extrabold font-mono text-[var(--text-primary)] tabular-nums">
              {globalStats.allTimeMaxStreak} ngày
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Chuỗi dài nhất mọi thời đại
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)]/75 border border-[var(--border)]">
            <div className="text-lg sm:text-xl font-extrabold font-mono text-[var(--text-primary)] tabular-nums">
              {periodStats.longestStreak} ngày
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Chuỗi dài nhất ({periodLabel})
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)]/75 border border-[var(--border)]">
            <div className="text-lg sm:text-xl font-extrabold font-mono text-amber-600 dark:text-amber-400 tabular-nums inline-flex items-center gap-1.5">
              <Flame className="w-4 h-4 fill-current" />
              <span>{globalStats.currentStreak} ngày</span>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Chuỗi ngày liên tiếp hiện tại
            </div>
          </div>
        </div>
      </div>

      {/* FLOATING VIEWPORT TOOLTIP (immune to overflow-x clipping) */}
      {hoveredTooltip && (
        <div
          role="tooltip"
          style={{
            left: `${hoveredTooltip.x}px`,
            top: `${Math.max(12, hoveredTooltip.y - 10)}px`,
          }}
          className="fixed z-50 -translate-x-1/2 -translate-y-full pointer-events-none w-64 p-3 rounded-xl bg-[#0b1224] text-slate-100 border border-emerald-500/35 shadow-xl text-xs space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1.5">
            <span className="font-semibold text-white">
              {formatVietnameseDate(hoveredTooltip.cell.date)}
            </span>
          </div>

          {hoveredTooltip.cell.total > 0 ? (
            <div className="space-y-1 font-mono text-[11px]">
              <div className="text-[#39d353] font-bold">
                Tổng cộng: {hoveredTooltip.cell.total} hoạt động
              </div>
              {hoveredTooltip.cell.breakdown.practiceQuestions > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>• Câu hỏi luyện tập:</span>
                  <strong>{hoveredTooltip.cell.breakdown.practiceQuestions}</strong>
                </div>
              )}
              {hoveredTooltip.cell.breakdown.codeLabs > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>• Bài Code Lab:</span>
                  <strong>{hoveredTooltip.cell.breakdown.codeLabs}</strong>
                </div>
              )}
              {hoveredTooltip.cell.breakdown.videoQuizzes > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>• Bài tập Video:</span>
                  <strong>{hoveredTooltip.cell.breakdown.videoQuizzes}</strong>
                </div>
              )}
              {hoveredTooltip.cell.breakdown.lessons > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>• Bài học hoàn thành:</span>
                  <strong>{hoveredTooltip.cell.breakdown.lessons}</strong>
                </div>
              )}
              {hoveredTooltip.cell.breakdown.exams > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>• Đề thi thử đã nộp:</span>
                  <strong>{hoveredTooltip.cell.breakdown.exams}</strong>
                </div>
              )}
            </div>
          ) : (
            <div className="text-slate-400 text-[11px]">
              Chưa có hoạt động làm bài trong ngày này.
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

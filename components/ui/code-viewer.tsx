"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CodeViewerProps {
  code: string;
  language?: string;
  caption?: string;
  className?: string;
}

export function CodeViewer({
  code,
  language = "python",
  caption,
  className,
}: CodeViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error("Failed to copy code", e);
    }
  };

  return (
    <div
      className={cn(
        "my-3 rounded-xl overflow-hidden border border-indigo-950/30 dark:border-indigo-500/25 bg-[#070d1f] text-slate-100 font-mono text-xs sm:text-sm tabular-nums shadow-[0_8px_24px_-8px_rgba(7,13,31,0.5)]",
        className
      )}
    >
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#0b132b] border-b border-indigo-500/20 text-[11px] text-slate-400">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 mr-1">
            <span className="w-2 h-2 rounded-full bg-rose-400/80" />
            <span className="w-2 h-2 rounded-full bg-amber-400/80" />
            <span className="w-2 h-2 rounded-full bg-cyan-400/80" />
          </span>
          <span className="font-semibold uppercase text-cyan-300 font-mono px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-400/20">
            {language}
          </span>
          {caption && <span className="text-slate-300 font-sans truncate">— {caption}</span>}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Sao chép mã"
          className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-sans text-slate-300 hover:text-cyan-300 hover:bg-indigo-500/20 transition cursor-pointer shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400">Đã sao chép</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Sao chép</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs sm:text-sm leading-relaxed text-slate-100 font-mono tabular-nums">
        <code>{code}</code>
      </pre>
    </div>
  );
}

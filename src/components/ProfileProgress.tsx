"use client";

import React from "react";
import { CheckCircle2, Sparkles } from "lucide-react";

interface ProfileProgressProps {
  title: string;
  items: { label: string; done: boolean }[];
  actionLabel?: string;
  onAction?: () => void;
}

export function ProfileProgress({
  title,
  items,
  actionLabel,
  onAction,
}: ProfileProgressProps) {
  const total = items.length;
  const completed = items.filter((i) => i.done).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const nextMissing = items.find((i) => !i.done);

  return (
    <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {percent === 100 ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <Sparkles className="h-5 w-5 text-[#2557a7]" />
          )}
          <span className="text-sm font-bold text-slate-900">{title}</span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
            percent === 100
              ? "bg-emerald-50 text-emerald-700"
              : "bg-blue-50 text-[#2557a7]"
          }`}
        >
          {percent}% complete
        </span>
      </div>

      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${
            percent === 100 ? "bg-emerald-500" : "bg-[#2557a7]"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        {nextMissing ? (
          <p className="text-slate-600">
            Next step:{" "}
            <span className="font-bold text-slate-900">{nextMissing.label}</span>{" "}
            <span className="text-slate-400">
              ({completed}/{total} done)
            </span>
          </p>
        ) : (
          <p className="font-semibold text-emerald-700">
            All required sections are complete! You&apos;re ready to go.
          </p>
        )}

        {nextMissing && onAction && actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="font-bold text-[#2557a7] hover:underline"
          >
            {actionLabel} →
          </button>
        )}
      </div>
    </div>
  );
}

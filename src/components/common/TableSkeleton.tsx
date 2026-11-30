"use client";
import React from "react";

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  showAvatar?: boolean;
  label?: string;
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  rows = 6,
  columns = 5,
  showAvatar = true,
  label = "Loading data...",
}) => {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900 shadow-xs">
      {/* Subtle top progress bar */}
      <div className="h-1 w-full bg-slate-100 dark:bg-gray-800 overflow-hidden">
        <div className="h-full w-1/3 bg-gradient-to-r from-gray-900 via-slate-600 to-gray-900 dark:from-white dark:via-gray-400 dark:to-white animate-pulse rounded-full" />
      </div>

      <div className="divide-y divide-gray-100 dark:divide-gray-800 animate-pulse">
        {/* Header skeleton */}
        <div className="bg-slate-50/80 dark:bg-gray-800/60 px-6 py-4 flex items-center gap-6">
          {Array.from({ length: columns }).map((_, idx) => (
            <div
              key={idx}
              className={`h-3 rounded-md bg-slate-200 dark:bg-gray-700 ${
                idx === 0 ? "w-36" : idx === columns - 1 ? "w-20 ml-auto" : "w-24"
              }`}
            />
          ))}
        </div>

        {/* Rows skeleton */}
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div
            key={rowIdx}
            className="px-6 py-4 flex items-center gap-6"
          >
            {/* First column with optional avatar */}
            <div className="flex items-center gap-3 w-52 shrink-0">
              {showAvatar && (
                <div className="w-10 h-10 rounded-xl bg-slate-200/90 dark:bg-gray-800 shrink-0" />
              )}
              <div className="space-y-2 flex-1">
                <div className="h-3.5 w-32 rounded-md bg-slate-200/90 dark:bg-gray-800" />
                <div className="h-2.5 w-20 rounded-md bg-slate-100 dark:bg-gray-800/70" />
              </div>
            </div>

            {/* Middle columns */}
            {Array.from({ length: Math.max(0, columns - 2) }).map((_, colIdx) => (
              <div key={colIdx} className="flex-1 hidden sm:block">
                <div
                  className={`h-3.5 rounded-md bg-slate-200/80 dark:bg-gray-800 ${
                    colIdx % 2 === 0 ? "w-24" : "w-16"
                  }`}
                />
              </div>
            ))}

            {/* Last column (actions / status pill) */}
            <div className="ml-auto flex items-center gap-2 shrink-0">
              <div className="h-8 w-8 rounded-lg bg-slate-200/80 dark:bg-gray-800" />
              <div className="h-8 w-8 rounded-lg bg-slate-200/80 dark:bg-gray-800" />
            </div>
          </div>
        ))}
      </div>

      {/* Footer loading status */}
      <div className="px-6 py-3 bg-slate-50/50 dark:bg-gray-800/30 border-t border-gray-100 dark:border-gray-800 flex items-center justify-center gap-2">
        <svg
          className="animate-spin h-4 w-4 text-gray-900 dark:text-white"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
        <span className="text-xs font-medium text-slate-500 dark:text-gray-400">
          {label}
        </span>
      </div>
    </div>
  );
};

export default TableSkeleton;


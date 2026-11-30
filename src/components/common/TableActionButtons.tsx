"use client";
import React from "react";

interface TableActionButtonsProps {
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isDeleting?: boolean;
  viewTitle?: string;
  editTitle?: string;
  deleteTitle?: string;
  size?: "sm" | "md";
}

export const TableActionButtons: React.FC<TableActionButtonsProps> = ({
  onView,
  onEdit,
  onDelete,
  isDeleting = false,
  viewTitle = "View Details",
  editTitle = "Edit",
  deleteTitle = "Delete",
  size = "md",
}) => {
  const btnSize = size === "sm" ? "w-8 h-8 rounded-lg" : "w-9 h-9 rounded-xl";
  const iconSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";

  return (
    <div className="inline-flex items-center justify-end gap-1.5">
      {onView && (
        <button
          type="button"
          onClick={onView}
          title={viewTitle}
          aria-label={viewTitle}
          className={`${btnSize} inline-flex items-center justify-center border border-slate-200 dark:border-gray-700 bg-slate-50/80 dark:bg-gray-800/80 text-slate-600 dark:text-gray-300 hover:bg-slate-800 hover:text-white hover:border-slate-800 dark:hover:bg-white dark:hover:text-gray-900 dark:hover:border-white transition-all duration-150 shadow-2xs`}
        >
          <svg
            className={iconSize}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 24 24"
          >
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
      )}

      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          title={editTitle}
          aria-label={editTitle}
          className={`${btnSize} inline-flex items-center justify-center border border-gray-200 dark:border-gray-700 bg-gray-100/80 dark:bg-gray-800 text-gray-900 dark:text-gray-100 hover:bg-gray-900 hover:text-white hover:border-gray-900 dark:border-white dark:hover:bg-gray-900 dark:hover:text-white transition-all duration-150 shadow-2xs`}
        >
          <svg
            className={iconSize}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 24 24"
          >
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
      )}

      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          disabled={isDeleting}
          title={deleteTitle}
          aria-label={deleteTitle}
          className={`${btnSize} inline-flex items-center justify-center border border-rose-200/90 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white hover:border-rose-600 dark:hover:bg-rose-600 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150 shadow-2xs`}
        >
          {isDeleting ? (
            <svg className={`${iconSize} animate-spin`} viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          ) : (
            <svg
              className={iconSize}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
            >
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
              <line x1="10" y1="11" x2="10" y2="17" />
              <line x1="14" y1="11" x2="14" y2="17" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
};

export default TableActionButtons;


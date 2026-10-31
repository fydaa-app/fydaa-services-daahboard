"use client";

import React, { useCallback, useEffect, useState } from "react";
import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Pagination from "@/components/tables/Pagination";
import EmailMessageTrackerTable from "@/components/tables/EmailMessageTrackerTable";
import { useRouter, useSearchParams } from "next/navigation";
import {
  EmailLog,
  MessageLog,
  NotificationLogsSummary,
  getEmailLogs,
  getMessageLogs,
  getNotificationLogsSummary,
} from "@/services/emailMessageTrackerServiceApi";

type TabKind = "emails" | "messages";

const SUCCESS_OPTIONS = [
  { value: "", label: "All Results" },
  { value: "true", label: "Success" },
  { value: "false", label: "Failed" },
];

const TYPE_OPTIONS = [
  { value: "", label: "All Types" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
];

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "sent", label: "Sent" },
  { value: "failed", label: "Failed" },
  { value: "queued", label: "Queued" },
  { value: "delivered", label: "Delivered" },
  { value: "read", label: "Read" },
  { value: "undelivered", label: "Undelivered" },
];

export default function EmailMessageTrackerPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const limit = 10;

  const [tab, setTab] = useState<TabKind>("emails");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [successFilter, setSuccessFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [emailRows, setEmailRows] = useState<EmailLog[]>([]);
  const [messageRows, setMessageRows] = useState<MessageLog[]>([]);
  const [summary, setSummary] = useState<NotificationLogsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = useCallback(
    async (opts: {
      tab: TabKind;
      page: number;
      search: string;
      success: string;
      from: string;
      to: string;
      type: string;
      status: string;
    }) => {
      try {
        setIsLoading(true);
        setError(null);

        const filters = {
          page: opts.page,
          limit,
          search: opts.search,
          success: opts.success,
          from: opts.from,
          to: opts.to,
          type: opts.type,
          status: opts.status,
        };

        const [summaryResult, listResult] = await Promise.all([
          getNotificationLogsSummary({ from: opts.from, to: opts.to }),
          opts.tab === "emails"
            ? getEmailLogs(filters)
            : getMessageLogs(filters),
        ]);

        setSummary(summaryResult);

        if (opts.tab === "emails") {
          const result = listResult as Awaited<ReturnType<typeof getEmailLogs>>;
          setEmailRows(result.data);
          setTotalPages(result.totalPages);
          setTotalItems(result.total);
        } else {
          const result = listResult as Awaited<
            ReturnType<typeof getMessageLogs>
          >;
          setMessageRows(result.data);
          setTotalPages(result.totalPages);
          setTotalItems(result.total);
        }
      } catch (err) {
        setEmailRows([]);
        setMessageRows([]);
        setTotalPages(0);
        setTotalItems(0);
        setError(err instanceof Error ? err.message : "Failed to load logs");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const nextTab =
      searchParams.get("tab") === "messages" ? "messages" : "emails";
    const query = searchParams.get("search") || "";
    const success = searchParams.get("success") || "";
    const from = searchParams.get("from") || "";
    const to = searchParams.get("to") || "";
    const type = searchParams.get("type") || "";
    const status = searchParams.get("status") || "";
    const pageParam = searchParams.get("page");
    const pageNum = pageParam ? parseInt(pageParam, 10) : 1;

    setTab(nextTab);
    setSearchQuery(query);
    setSuccessFilter(success);
    setFromDate(from);
    setToDate(to);
    setTypeFilter(type);
    setStatusFilter(status);
    setPage(pageNum);

    fetchData({
      tab: nextTab,
      page: pageNum,
      search: query,
      success,
      from,
      to,
      type,
      status,
    });
  }, [searchParams, fetchData]);

  const updateUrl = (next: {
    tab?: TabKind;
    page?: number;
    search?: string;
    success?: string;
    from?: string;
    to?: string;
    type?: string;
    status?: string;
  }) => {
    const params = new URLSearchParams();
    const nextTab = next.tab ?? tab;
    const search = next.search ?? searchQuery;
    const success = next.success ?? successFilter;
    const from = next.from ?? fromDate;
    const to = next.to ?? toDate;
    const type = next.type ?? typeFilter;
    const status = next.status ?? statusFilter;
    const nextPage = next.page ?? page;

    params.set("tab", nextTab);
    if (search) params.set("search", search);
    if (success) params.set("success", success);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (nextTab === "messages" && type) params.set("type", type);
    if (nextTab === "messages" && status) params.set("status", status);
    params.set("page", String(nextPage));
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrl({ page: 1, search: searchQuery });
  };

  const handleTabChange = (nextTab: TabKind) => {
    updateUrl({
      tab: nextTab,
      page: 1,
      type: nextTab === "messages" ? typeFilter : "",
      status: nextTab === "messages" ? statusFilter : "",
    });
  };

  const activeSummary =
    tab === "emails" ? summary?.emails : summary?.messages;

  return (
    <div>
      <PageBreadcrumb pageTitle="Email & Message Tracker" />
      <div className="space-y-6">
        {activeSummary && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
              <p className="text-xs text-gray-500 dark:text-gray-400">Total</p>
              <p className="mt-1 text-xl font-semibold text-gray-800 dark:text-white/90">
                {activeSummary.total}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
              <p className="text-xs text-gray-500 dark:text-gray-400">Success</p>
              <p className="mt-1 text-xl font-semibold text-success-600">
                {activeSummary.success}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Failed (range)
              </p>
              <p className="mt-1 text-xl font-semibold text-error-600">
                {activeSummary.failed}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Failed today
              </p>
              <p className="mt-1 text-xl font-semibold text-error-600">
                {activeSummary.failedToday}
              </p>
            </div>
          </div>
        )}

        <ComponentCard title="Delivery Logs">
          <div className="mb-4 flex gap-2 border-b border-gray-200 dark:border-gray-800">
            <button
              type="button"
              onClick={() => handleTabChange("emails")}
              className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition ${
                tab === "emails"
                  ? "border-brand-500 text-brand-500"
                  : "border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-white/90"
              }`}
            >
              Emails
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("messages")}
              className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition ${
                tab === "messages"
                  ? "border-brand-500 text-brand-500"
                  : "border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-white/90"
              }`}
            >
              Messages
            </button>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
            <form onSubmit={handleSearch} className="flex-1 min-w-[220px]">
              <div className="relative search-box">
                <span className="absolute -translate-y-1/2 left-4 top-1/2 pointer-events-none">
                  <svg
                    className="fill-gray-500 dark:fill-gray-400"
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M3.04175 9.37363C3.04175 5.87693 5.87711 3.04199 9.37508 3.04199C12.8731 3.04199 15.7084 5.87693 15.7084 9.37363C15.7084 12.8703 12.8731 15.7053 9.37508 15.7053C5.87711 15.7053 3.04175 12.8703 3.04175 9.37363ZM9.37508 1.54199C5.04902 1.54199 1.54175 5.04817 1.54175 9.37363C1.54175 13.6991 5.04902 17.2053 9.37508 17.2053C11.2674 17.2053 13.003 16.5344 14.357 15.4176L17.177 18.238C17.4699 18.5309 17.9448 18.5309 18.2377 18.238C18.5306 17.9451 18.5306 17.4703 18.2377 17.1774L15.418 14.3573C16.5365 13.0033 17.2084 11.2669 17.2084 9.37363C17.2084 5.04817 13.7011 1.54199 9.37508 1.54199Z"
                      fill=""
                    />
                  </svg>
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    tab === "emails"
                      ? "Search to, subject, template..."
                      : "Search to, template, error..."
                  }
                  className="dark:bg-dark-900 h-11 w-full rounded-lg border border-gray-200 bg-transparent py-2.5 pl-12 pr-4 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-gray-900 dark:bg-white/[0.03] dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
            </form>

            <select
              value={successFilter}
              onChange={(e) =>
                updateUrl({ page: 1, success: e.target.value })
              }
              className="h-11 rounded-lg border border-gray-200 bg-transparent px-4 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90 md:min-w-[160px]"
            >
              {SUCCESS_OPTIONS.map((option) => (
                <option key={option.value || "all"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {tab === "messages" && (
              <>
                <select
                  value={typeFilter}
                  onChange={(e) =>
                    updateUrl({ page: 1, type: e.target.value })
                  }
                  className="h-11 rounded-lg border border-gray-200 bg-transparent px-4 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90 md:min-w-[150px]"
                >
                  {TYPE_OPTIONS.map((option) => (
                    <option key={option.value || "all-types"} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    updateUrl({ page: 1, status: e.target.value })
                  }
                  className="h-11 rounded-lg border border-gray-200 bg-transparent px-4 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90 md:min-w-[160px]"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option
                      key={option.value || "all-status"}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </>
            )}

            <input
              type="date"
              value={fromDate}
              onChange={(e) => updateUrl({ page: 1, from: e.target.value })}
              className="h-11 rounded-lg border border-gray-200 bg-transparent px-4 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => updateUrl({ page: 1, to: e.target.value })}
              className="h-11 rounded-lg border border-gray-200 bg-transparent px-4 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-white/90"
            />
          </div>

          {tab === "emails" ? (
            <EmailMessageTrackerTable
              kind="emails"
              rows={emailRows}
              error={error}
              isLoading={isLoading}
            />
          ) : (
            <EmailMessageTrackerTable
              kind="messages"
              rows={messageRows}
              error={error}
              isLoading={isLoading}
            />
          )}

          {totalItems > 0 && (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(newPage) => updateUrl({ page: newPage })}
            />
          )}
        </ComponentCard>
      </div>
    </div>
  );
}

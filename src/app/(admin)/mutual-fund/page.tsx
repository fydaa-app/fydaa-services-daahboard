"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { amcService, AMC } from "@/services/mutualFundServiceApi";

const AMCPage: React.FC = () => {
  const router = useRouter();
  const [amcs, setAmcs] = useState<AMC[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const fetchAMCs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await amcService.fetchAMCs();
      if (result.error) {
        setError(result.error);
        setAmcs([]);
      } else {
        setAmcs(result.amcs);
      }
    } catch (err) {
      console.error("Unexpected error:", err);
      setError("An unexpected error occurred while fetching AMC data.");
      setAmcs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAMCs();
  }, [fetchAMCs]);

  const activeCount = useMemo(() => amcs.filter((a) => a?.active).length, [amcs]);

  const filteredAmcs = useMemo(() => {
    if (!amcs || amcs.length === 0) return [];

    const searchLower = searchTerm.trim().toLowerCase();
    return amcs.filter((amc: AMC) => {
      if (!amc) return false;

      if (statusFilter === "active" && !amc.active) return false;
      if (statusFilter === "inactive" && amc.active) return false;

      if (!searchLower) return true;
      const name = amc.name?.toLowerCase() || "";
      const code = amc.amc_code?.toLowerCase() || "";
      const idStr = amc.amc_id?.toString() || "";
      return name.includes(searchLower) || code.includes(searchLower) || idStr.includes(searchLower);
    });
  }, [amcs, searchTerm, statusFilter]);

  return (
    <div className="space-y-6 min-w-0">
      <PageBreadcrumb pageTitle="AMC Management" />

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total AMCs
            </span>
            <span className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 flex items-center justify-center shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{loading ? "—" : amcs.length}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Asset Management Companies</p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Active AMCs
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{loading ? "—" : activeCount}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Currently active houses</p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Showing Results
            </span>
            <span className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{loading ? "—" : filteredAmcs.length}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Matching current filter</p>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-xs space-y-5 min-w-0">
        {/* Responsive Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 w-full lg:max-w-md">
            <svg
              className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search AMCs by name, code, or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/60 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 focus:border-gray-900 dark:focus:border-white transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 text-sm font-bold"
                title="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 p-1">
              {(["all", "active", "inactive"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                    statusFilter === status
                      ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-2xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={fetchAMCs}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors disabled:opacity-50"
            >
              <svg className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-rose-800 dark:text-rose-200">Error Loading AMC Data</h3>
              <p className="text-xs text-rose-600 dark:text-rose-300 mt-0.5">{error}</p>
            </div>
            <button
              type="button"
              onClick={fetchAMCs}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors self-start sm:self-auto"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 animate-pulse">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-slate-50/50 dark:bg-gray-800/40 p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-gray-700 shrink-0" />
                    <div className="space-y-2">
                      <div className="h-4 w-36 rounded bg-slate-200 dark:bg-gray-700" />
                      <div className="h-3 w-20 rounded bg-slate-200 dark:bg-gray-700" />
                    </div>
                  </div>
                  <div className="h-5 w-14 rounded-full bg-slate-200 dark:bg-gray-700" />
                </div>
                <div className="h-3 w-28 rounded bg-slate-200 dark:bg-gray-700" />
              </div>
            ))}
          </div>
        ) : !error && filteredAmcs.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-gray-200 dark:border-gray-800">
            <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
              {searchTerm || statusFilter !== "all"
                ? "No AMCs found matching your filters."
                : "No AMCs available."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredAmcs.map((amc) => {
              const initial = (amc.name || "A").charAt(0).toUpperCase();
              return (
                <div
                  key={amc.amc_id}
                  onClick={() => {
                    const params = new URLSearchParams({
                      amc_id: amc.amc_id.toString(),
                    });
                    router.push(`/mutual-fund/fund-schemes?${params.toString()}`);
                  }}
                  className="group min-w-0 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-2xs hover:shadow-md hover:border-gray-900 dark:hover:border-white transition-all cursor-pointer flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3 min-w-0">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-bold text-sm flex items-center justify-center shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white break-words leading-snug">
                          {amc.name || "Unknown AMC"}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-gray-800 font-medium text-gray-700 dark:text-gray-300">
                            Code: {amc.amc_code || "N/A"}
                          </span>
                          <span className="tabular-nums">ID: {amc.amc_id}</span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-full shrink-0 ${
                        amc.active
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                      }`}
                    >
                      {amc.active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs font-semibold text-gray-900 dark:text-gray-100">
                    <span>View fund schemes</span>
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-gray-100 dark:bg-gray-800 group-hover:bg-gray-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-gray-900 transition-colors">
                      →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Count */}
        {!loading && amcs.length > 0 && (
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
            Showing <span className="font-semibold text-gray-700 dark:text-gray-200">{filteredAmcs.length}</span> of{" "}
            <span className="font-semibold text-gray-700 dark:text-gray-200">{amcs.length}</span> AMCs
          </div>
        )}
      </div>
    </div>
  );
};

export default AMCPage;
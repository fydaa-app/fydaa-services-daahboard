"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Cookies from "js-cookie";
import { getPartners } from "@/services/partnerServiceApi";
import { getAccountLedgersList } from "@/services/paymentSearchDataServiceApi";

interface DashboardCatalogData {
  TotalStock: number;
  TotalPortfolio: number;
  TotalGoal: number;
  TotalPackages: number;
  TotalMutualFund: number;
}

interface NegativeBalanceItem {
  ledgerId: number;
  balance: string;
  date: string;
  userId: number;
  firstName: string;
  lastName: string;
  mobile: string;
  emandate_status: number;
  remark?: string;
}

interface DashboardMetrics {
  catalog: DashboardCatalogData;
  totalUsers: number | null;
  fydaaUsers: number | null;
  externalUsers: number | null;
  pendingActionsCount: number | null;
  pendingPartnersCount: number | null;
  negativeBalancesCount: number | null;
  totalLedgersCount: number | null;
  recentNegativeBalances: NegativeBalanceItem[];
}

const formatCurrency = (amount: number | string) => {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
};

const Dashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    catalog: {
      TotalStock: 0,
      TotalPortfolio: 0,
      TotalGoal: 0,
      TotalPackages: 0,
      TotalMutualFund: 0,
    },
    totalUsers: null,
    fydaaUsers: null,
    externalUsers: null,
    pendingActionsCount: null,
    pendingPartnersCount: null,
    negativeBalancesCount: null,
    totalLedgersCount: null,
    recentNegativeBalances: [],
  });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>("");

  const fetchAllMetrics = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }

      const token = Cookies.get("authToken") || "";
      const authHeaders = {
        Authorization: `Bearer ${token}`,
      };

      const fetchJsonSafe = async <T,>(url: string): Promise<T> => {
        const res = await fetch(url, { headers: authHeaders });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as T;
      };

      const [
        catalogRes,
        totalUsersRes,
        fydaaUsersRes,
        externalUsersRes,
        pendingActionsRes,
        negativeBalancesRes,
        partnersRes,
        ledgersRes,
      ] = await Promise.allSettled([
        fetchJsonSafe<DashboardCatalogData>(
          `${process.env.NEXT_PUBLIC_STOCK_API_URL}${process.env.NEXT_PUBLIC_DASHBOARD_LIST_ENDPOINT}`
        ),
        fetchJsonSafe<{ total?: number; users?: unknown[] }>(
          `${process.env.NEXT_PUBLIC_AUTH_URL}${process.env.NEXT_PUBLIC_KYC_USER_LIST_ENDPOINT}?page=1&limit=1`
        ),
        fetchJsonSafe<{ total?: number; users?: unknown[] }>(
          `${process.env.NEXT_PUBLIC_AUTH_URL}auth/getFydaaKycUserList?page=1&limit=1`
        ),
        fetchJsonSafe<{ total?: number; users?: unknown[] }>(
          `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/external-user-list?page=1&limit=1`
        ),
        fetchJsonSafe<unknown[] | { data?: unknown[] }>(
          `${process.env.NEXT_PUBLIC_STOCK_API_URL}orders/sellPending/all?planId=4`
        ),
        fetchJsonSafe<{ data?: NegativeBalanceItem[]; meta?: { total?: number } }>(
          `${process.env.NEXT_PUBLIC_PAYMENT_API_URL}/subscription/negative-balances?page=1&limit=5`
        ),
        getPartners(1, 1, "", "PENDING_VERIFICATION"),
        getAccountLedgersList(1, 1, ""),
      ]);

      const nextMetrics: DashboardMetrics = {
        catalog:
          catalogRes.status === "fulfilled" && catalogRes.value
            ? catalogRes.value
            : {
                TotalStock: 0,
                TotalPortfolio: 0,
                TotalGoal: 0,
                TotalPackages: 0,
                TotalMutualFund: 0,
              },
        totalUsers:
          totalUsersRes.status === "fulfilled"
            ? totalUsersRes.value.total ?? totalUsersRes.value.users?.length ?? 0
            : null,
        fydaaUsers:
          fydaaUsersRes.status === "fulfilled"
            ? fydaaUsersRes.value.total ?? fydaaUsersRes.value.users?.length ?? 0
            : null,
        externalUsers:
          externalUsersRes.status === "fulfilled"
            ? externalUsersRes.value.total ?? externalUsersRes.value.users?.length ?? 0
            : null,
        pendingActionsCount:
          pendingActionsRes.status === "fulfilled"
            ? Array.isArray(pendingActionsRes.value)
              ? pendingActionsRes.value.length
              : Array.isArray(pendingActionsRes.value?.data)
              ? pendingActionsRes.value.data.length
              : 0
            : null,
        negativeBalancesCount:
          negativeBalancesRes.status === "fulfilled"
            ? negativeBalancesRes.value.meta?.total ??
              negativeBalancesRes.value.data?.length ??
              0
            : null,
        recentNegativeBalances:
          negativeBalancesRes.status === "fulfilled" &&
          Array.isArray(negativeBalancesRes.value.data)
            ? negativeBalancesRes.value.data.slice(0, 5)
            : [],
        pendingPartnersCount:
          partnersRes.status === "fulfilled" ? partnersRes.value.total ?? 0 : null,
        totalLedgersCount:
          ledgersRes.status === "fulfilled" ? ledgersRes.value.meta?.total ?? 0 : null,
      };

      setMetrics(nextMetrics);
      setLastUpdated(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAllMetrics(false);
  }, [fetchAllMetrics]);

  const totalAlerts =
    (metrics.negativeBalancesCount ?? 0) +
    (metrics.pendingActionsCount ?? 0) +
    (metrics.pendingPartnersCount ?? 0);

  const totalProducts =
    metrics.catalog.TotalStock +
    metrics.catalog.TotalPortfolio +
    metrics.catalog.TotalGoal +
    metrics.catalog.TotalPackages +
    metrics.catalog.TotalMutualFund;

  const fydaaPct =
    metrics.totalUsers && metrics.fydaaUsers !== null && metrics.totalUsers > 0
      ? Math.min(100, Math.round((metrics.fydaaUsers / metrics.totalUsers) * 100))
      : 0;
  const externalPct =
    metrics.totalUsers && metrics.externalUsers !== null && metrics.totalUsers > 0
      ? Math.min(100, Math.round((metrics.externalUsers / metrics.totalUsers) * 100))
      : 0;
  const otherPct = Math.max(0, 100 - fydaaPct - externalPct);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 h-24" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 h-32"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 h-72" />
          <div className="lg:col-span-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 h-72" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0">
      {/* Top Executive Header */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 flex items-center justify-center font-extrabold text-lg tracking-tight shrink-0">
            f.
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
                Fydaa Services — CRM Overview
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-[10px] font-bold uppercase tracking-wider text-gray-800 dark:text-gray-200">
                Live
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Users, pending approvals, compliance queues, ledger entries &amp; investment catalog.
              {lastUpdated && ` • Updated ${lastUpdated}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => fetchAllMetrics(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs sm:text-sm font-medium transition-colors disabled:opacity-50"
          >
            <svg
              className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            Refresh
          </button>

          <Link
            href="/payment-approval"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100 text-xs sm:text-sm font-semibold shadow-sm transition-all"
          >
            <span>Review Approvals</span>
            {metrics.negativeBalancesCount !== null && (
              <span className="px-1.5 py-0.5 rounded-md bg-white/20 dark:bg-gray-900/15 text-[11px] font-bold">
                {metrics.negativeBalancesCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Row 1: 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          href="/userlist"
          className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs hover:border-gray-900 dark:hover:border-white transition-colors block"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total CRM Users
            </span>
            <span className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">
            {metrics.totalUsers !== null ? metrics.totalUsers.toLocaleString("en-IN") : "—"}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
            Fydaa: {metrics.fydaaUsers ?? "—"} • External: {metrics.externalUsers ?? "—"}
          </p>
        </Link>

        <Link
          href="/payment-approval"
          className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs hover:border-gray-900 dark:hover:border-white transition-colors block"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Payment Approvals
            </span>
            <span className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </span>
          </div>
          <div className="flex items-baseline gap-2.5">
            <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
              {metrics.negativeBalancesCount !== null ? metrics.negativeBalancesCount : "—"}
            </p>
            <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[11px] font-semibold">
              Negative Balances
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
            Ledger entries: {metrics.totalLedgersCount !== null ? metrics.totalLedgersCount.toLocaleString("en-IN") : "—"}
          </p>
        </Link>

        <Link
          href="/pending-action"
          className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs hover:border-gray-900 dark:hover:border-white transition-colors block"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Action Queue &amp; Alerts
            </span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {totalAlerts}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
            Sell/Fix: {metrics.pendingActionsCount ?? "—"} • Partners: {metrics.pendingPartnersCount ?? "—"}
          </p>
        </Link>

        <Link
          href="/portfolio-new"
          className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs hover:border-gray-900 dark:hover:border-white transition-colors block"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Investment Catalog
            </span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 17l6-6 4 4 8-8" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 7h4v4" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">
            {totalProducts.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
            {metrics.catalog.TotalStock} Stocks • {metrics.catalog.TotalPortfolio} Portfolios • {metrics.catalog.TotalMutualFund} MFs
          </p>
        </Link>
      </div>

      {/* Row 2: Operational Queues + User Segments + Catalog Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Operational Action Queues */}
        <div className="lg:col-span-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Operational Action Queues</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">Direct shortcuts to pending CRM queues</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-[11px] font-bold">
              6 Queues
            </span>
          </div>

          <div className="space-y-2.5">
            <Link
              href="/payment-approval"
              className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-800/40 hover:border-gray-900 dark:hover:border-white transition-colors"
            >
              <div>
                <p className="text-xs font-bold text-gray-900 dark:text-white">Payment Approvals</p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">/payment-approval</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold tabular-nums">
                {metrics.negativeBalancesCount ?? "—"}
              </span>
            </Link>

            <Link
              href="/pending-action"
              className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-800/40 hover:border-gray-900 dark:hover:border-white transition-colors"
            >
              <div>
                <p className="text-xs font-bold text-gray-900 dark:text-white">Pending Sell &amp; Fix Actions</p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">/pending-action</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-xs font-bold tabular-nums">
                {metrics.pendingActionsCount ?? "—"}
              </span>
            </Link>

            <Link
              href="/partners"
              className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-800/40 hover:border-gray-900 dark:hover:border-white transition-colors"
            >
              <div>
                <p className="text-xs font-bold text-gray-900 dark:text-white">Partner Verification Requests</p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">/partners</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-bold tabular-nums">
                {metrics.pendingPartnersCount ?? "—"}
              </span>
            </Link>

            <Link
              href="/account-ledger"
              className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-800/40 hover:border-gray-900 dark:hover:border-white transition-colors"
            >
              <div>
                <p className="text-xs font-bold text-gray-900 dark:text-white">Account Ledger Entries</p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">/account-ledger</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white text-xs font-bold tabular-nums">
                {metrics.totalLedgersCount !== null ? metrics.totalLedgersCount.toLocaleString("en-IN") : "—"}
              </span>
            </Link>

            <Link
              href="/email-message-tracker"
              className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-800/40 hover:border-gray-900 dark:hover:border-white transition-colors"
            >
              <div>
                <p className="text-xs font-bold text-gray-900 dark:text-white">Email &amp; Message Tracker</p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">/email-message-tracker</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                Open →
              </span>
            </Link>

            <Link
              href="/parrva-compliance"
              className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-800/40 hover:border-gray-900 dark:hover:border-white transition-colors"
            >
              <div>
                <p className="text-xs font-bold text-gray-900 dark:text-white">PaRRVA Compliance &amp; Corporate Actions</p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">/parrva-compliance • /corporate-actions</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 text-xs font-bold">
                Manage →
              </span>
            </Link>
          </div>
        </div>

        {/* Right 7 Columns: User Segments + Catalog Breakdown */}
        <div className="lg:col-span-7 space-y-5">
          {/* User Segments */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">User Segments</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">Live distribution across user lists</p>
              </div>
              <Link href="/userlist" className="text-xs font-semibold text-gray-900 dark:text-white underline">
                View all users →
              </Link>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <Link href="/fydaauserlist" className="text-gray-700 dark:text-gray-300 hover:underline">
                    Fydaa Users (/fydaauserlist)
                  </Link>
                  <span className="text-gray-900 dark:text-white tabular-nums">
                    {metrics.fydaaUsers !== null ? `${metrics.fydaaUsers.toLocaleString("en-IN")} (${fydaaPct}%)` : "—"}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div className="h-full bg-gray-900 dark:bg-white rounded-full transition-all" style={{ width: `${fydaaPct}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <Link href="/externaluserlist" className="text-gray-700 dark:text-gray-300 hover:underline">
                    External Users (/externaluserlist)
                  </Link>
                  <span className="text-gray-900 dark:text-white tabular-nums">
                    {metrics.externalUsers !== null ? `${metrics.externalUsers.toLocaleString("en-IN")} (${externalPct}%)` : "—"}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${externalPct}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <Link href="/savestmentuserlist" className="text-gray-700 dark:text-gray-300 hover:underline">
                    Savestment &amp; Other Users (/savestmentuserlist)
                  </Link>
                  <span className="text-gray-900 dark:text-white tabular-nums">{otherPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div className="h-full bg-slate-400 rounded-full transition-all" style={{ width: `${otherPct}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Investments & Catalog */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">Investments &amp; Catalog</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">Active products &amp; master configurations</p>
              </div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Stock &amp; Portfolio API</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <Link
                href="/stock"
                className="p-3.5 rounded-xl border border-gray-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-800/40 hover:border-gray-900 dark:hover:border-white transition-colors"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block">Stocks</span>
                <p className="text-xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">{metrics.catalog.TotalStock}</p>
                <span className="text-[11px] text-gray-500 font-mono">/stock</span>
              </Link>

              <Link
                href="/portfolio-new"
                className="p-3.5 rounded-xl border border-gray-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-800/40 hover:border-gray-900 dark:hover:border-white transition-colors"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block">Portfolios</span>
                <p className="text-xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">{metrics.catalog.TotalPortfolio}</p>
                <span className="text-[11px] text-gray-500 font-mono">/portfolio-new</span>
              </Link>

              <Link
                href="/my-mutual-fund"
                className="p-3.5 rounded-xl border border-gray-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-800/40 hover:border-gray-900 dark:hover:border-white transition-colors"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block">Mutual Funds</span>
                <p className="text-xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">{metrics.catalog.TotalMutualFund}</p>
                <span className="text-[11px] text-gray-500 font-mono">/my-mutual-fund</span>
              </Link>

              <Link
                href="/goal"
                className="p-3.5 rounded-xl border border-gray-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-800/40 hover:border-gray-900 dark:hover:border-white transition-colors"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block">Goals</span>
                <p className="text-xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">{metrics.catalog.TotalGoal}</p>
                <span className="text-[11px] text-gray-500 font-mono">/goal</span>
              </Link>

              <Link
                href="/packages"
                className="p-3.5 rounded-xl border border-gray-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-800/40 hover:border-gray-900 dark:hover:border-white transition-colors col-span-2 sm:col-span-1"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block">Packages</span>
                <p className="text-xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">{metrics.catalog.TotalPackages}</p>
                <span className="text-[11px] text-gray-500 font-mono">/packages</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Recent Payment Approvals / Negative Balance Watchlist */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Negative Balance &amp; Payment Approval Watchlist
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Latest 5 users requiring payment approval or ledger settlement
            </p>
          </div>
          <Link
            href="/payment-approval"
            className="text-xs font-semibold text-gray-900 dark:text-white underline self-start sm:self-auto"
          >
            Open Payment Approvals →
          </Link>
        </div>

        {metrics.recentNegativeBalances.length === 0 ? (
          <div className="py-8 text-center text-xs text-gray-500 dark:text-gray-400 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
            No pending negative-balance approvals right now.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-slate-50 dark:bg-gray-800/70 text-gray-500 dark:text-gray-400 uppercase text-[10.5px] tracking-wider border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Mobile</th>
                  <th className="px-4 py-3 font-semibold">eMandate</th>
                  <th className="px-4 py-3 font-semibold text-right">Balance</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {metrics.recentNegativeBalances.map((item) => (
                  <tr
                    key={`${item.ledgerId}-${item.userId}`}
                    className="hover:bg-slate-50/70 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {item.firstName} {item.lastName}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        User #{item.userId} • Ledger #{item.ledgerId}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300 tabular-nums">
                      {item.mobile || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          item.emandate_status === 1
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {item.emandate_status === 1 ? "Active" : "Pending"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                      {formatCurrency(item.balance)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/user/${item.userId}`}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-900 hover:text-white dark:hover:bg-white dark:hover:text-gray-900 text-[11px] font-semibold transition-colors"
                      >
                        Inspect →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

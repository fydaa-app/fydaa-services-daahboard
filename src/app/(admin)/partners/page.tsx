"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PartnerTable from "@/components/tables/PartnerTable";
import TableSkeleton from "@/components/common/TableSkeleton";
import Pagination from "@/components/tables/Pagination";
import { AcceptPartnerModal } from "@/components/ui/modal/AcceptPartnerModal";
import { RejectPartnerModal } from "@/components/ui/modal/RejectPartnerModal";
import { RejectEuinModal } from "@/components/ui/modal/RejectEuinModal";
import { useRouter, useSearchParams } from "next/navigation";
import {
  getPartners,
  acceptPartner,
  rejectPartner,
  acceptEuin,
  rejectEuin,
  Partner,
  ArnEuin,
} from "@/services/partnerServiceApi";
import { toast } from "react-hot-toast";

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "PENDING_VERIFICATION", label: "Pending Verification" },
  { value: "FINPRIM_FAILED", label: "Finprim Failed" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
];

export default function PartnersPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Partner accept/reject
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [acceptModalOpen, setAcceptModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null);

  // EUIN accept/reject
  const [euinLoadingId, setEuinLoadingId] = useState<number | null>(null);
  const [rejectEuinModalOpen, setRejectEuinModalOpen] = useState(false);
  const [selectedEuin, setSelectedEuin] = useState<ArnEuin | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const limit = 10;

  const fetchPartners = useCallback(
    async (pageNum: number, search: string, status: string) => {
      try {
        setIsLoading(true);
        const result = await getPartners(pageNum, limit, search, status || undefined);
        setPartners(result.data);
        setTotalPages(result.totalPages);
        setTotalItems(result.total);
        setError(null);
      } catch (err) {
        console.error("Error fetching partners:", err);
        setPartners([]);
        setTotalPages(0);
        setTotalItems(0);
        setError(err instanceof Error ? err.message : "Failed to load partners");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const query = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const pageParam = searchParams.get("page");
    const pageNum = pageParam ? parseInt(pageParam, 10) : 1;

    setSearchQuery(query);
    setStatusFilter(status);
    setPage(pageNum);
    fetchPartners(pageNum, query, status);
  }, [searchParams, fetchPartners]);

  const updateUrl = (next: { page?: number; search?: string; status?: string }) => {
    const params = new URLSearchParams();
    const search = next.search ?? searchQuery;
    const status = next.status ?? statusFilter;
    const nextPage = next.page ?? page;

    if (search) params.set("search", search);
    if (status) params.set("status", status);
    params.set("page", String(nextPage));
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    updateUrl({ page: newPage });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    updateUrl({ page: 1, search: searchQuery });
  };

  const handleStatusChange = (status: string) => {
    setStatusFilter(status);
    setPage(1);
    updateUrl({ page: 1, status });
  };

  // ---- Partner accept/reject ----
  const handleOpenAccept = (partner: Partner) => {
    setSelectedPartner(partner);
    setAcceptModalOpen(true);
  };

  const handleOpenReject = (partner: Partner) => {
    setSelectedPartner(partner);
    setRejectModalOpen(true);
  };

  const handleAcceptConfirm = async () => {
    if (!selectedPartner) return;
    setActionLoadingId(selectedPartner.id);
    try {
      const result = await acceptPartner(selectedPartner.id, {});
      if (result.success) {
        toast.success(result.message);
        setAcceptModalOpen(false);
        setSelectedPartner(null);
        await fetchPartners(page, searchQuery, statusFilter);
      } else {
        toast.error(result.message);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to accept partner");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectConfirm = async (payload: { rejectionReason?: string }) => {
    if (!selectedPartner) return;
    setActionLoadingId(selectedPartner.id);
    try {
      const result = await rejectPartner(selectedPartner.id, payload);
      if (result.success) {
        toast.success(result.message);
        setRejectModalOpen(false);
        setSelectedPartner(null);
        await fetchPartners(page, searchQuery, statusFilter);
      } else {
        toast.error(result.message);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reject partner");
    } finally {
      setActionLoadingId(null);
    }
  };

  // ---- EUIN accept/reject ----
  const handleAcceptEuin = async (euin: ArnEuin) => {
    setEuinLoadingId(euin.id);
    try {
      const result = await acceptEuin(euin.id);
      if (result.success) {
        toast.success(result.message);
        await fetchPartners(page, searchQuery, statusFilter);
      } else {
        toast.error(result.message);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to approve EUIN");
    } finally {
      setEuinLoadingId(null);
    }
  };

  const handleOpenRejectEuin = (euin: ArnEuin) => {
    setSelectedEuin(euin);
    setRejectEuinModalOpen(true);
  };

  const handleRejectEuinConfirm = async (payload: { rejectionReason?: string }) => {
    if (!selectedEuin) return;
    setEuinLoadingId(selectedEuin.id);
    try {
      const result = await rejectEuin(selectedEuin.id, payload);
      if (result.success) {
        toast.success(result.message);
        setRejectEuinModalOpen(false);
        setSelectedEuin(null);
        await fetchPartners(page, searchQuery, statusFilter);
      } else {
        toast.error(result.message);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reject EUIN");
    } finally {
      setEuinLoadingId(null);
    }
  };

  const acceptedCount = useMemo(
    () => partners.filter((p) => p.verificationStatus === "ACCEPTED").length,
    [partners]
  );
  const pendingCount = useMemo(
    () => partners.filter((p) => p.verificationStatus === "PENDING_VERIFICATION").length,
    [partners]
  );
  const failedOrRejectedCount = useMemo(
    () =>
      partners.filter(
        (p) =>
          p.verificationStatus === "REJECTED" ||
          p.verificationStatus === "FINPRIM_FAILED"
      ).length,
    [partners]
  );

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Partners" />

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Partners
            </span>
            <span className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {totalItems}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {statusFilter
              ? `Status: ${STATUS_OPTIONS.find((s) => s.value === statusFilter)?.label}`
              : "All ARN partner applications"}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Page Verification Mix
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
              Accepted: {acceptedCount}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-xs font-bold">
              Pending: {pendingCount}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-bold">
              Rejected/Err: {failedOrRejectedCount}
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            Breakdown on current page
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Pagination
            </span>
            <span className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            Page {page} <span className="text-sm font-medium text-gray-400">/ {totalPages || 1}</span>
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Showing {partners.length} of {totalItems} partners
          </p>
        </div>
      </div>

      {/* Main Card */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-xs space-y-5">
        {/* Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <form onSubmit={handleSearch} className="flex-1 max-w-md">
            <div className="relative">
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
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, mobile, ARN..."
                className="w-full pl-10 pr-8 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/60 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 focus:border-gray-900 dark:focus:border-white transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    updateUrl({ page: 1, search: "" });
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-sm font-bold"
                  title="Clear search"
                >
                  ×
                </button>
              )}
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="py-2.5 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 min-w-[190px]"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value || "all"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => fetchPartners(page, searchQuery, statusFilter)}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors disabled:opacity-50"
            >
              <svg className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        {/* Table with Skeleton / Loading Overlay */}
        {isLoading && partners.length === 0 ? (
          <TableSkeleton rows={6} columns={6} label="Loading partners..." />
        ) : (
          <div className="relative">
            {isLoading && (
              <div className="absolute inset-0 bg-white/60 dark:bg-gray-900/60 z-10 flex items-center justify-center rounded-2xl backdrop-blur-[1px]">
                <div className="flex flex-col items-center gap-2">
                  <svg className="animate-spin h-7 w-7 text-gray-900" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                    Loading partners...
                  </span>
                </div>
              </div>
            )}
            <PartnerTable
              partners={partners}
              error={error}
              actionLoadingId={actionLoadingId}
              euinLoadingId={euinLoadingId}
              onAccept={handleOpenAccept}
              onReject={handleOpenReject}
              onAcceptEuin={handleAcceptEuin}
              onRejectEuin={handleOpenRejectEuin}
            />
          </div>
        )}

        {totalItems > 0 && (
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-gray-100 dark:border-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Showing page <span className="font-semibold text-gray-700 dark:text-gray-200">{page}</span> of{" "}
              <span className="font-semibold text-gray-700 dark:text-gray-200">{totalPages}</span> ({totalItems} total partners)
            </p>
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </div>

      {/* Partner modals */}
      <AcceptPartnerModal
        isOpen={acceptModalOpen}
        partner={selectedPartner}
        isLoading={actionLoadingId === selectedPartner?.id}
        onClose={() => {
          if (actionLoadingId) return;
          setAcceptModalOpen(false);
          setSelectedPartner(null);
        }}
        onConfirm={handleAcceptConfirm}
      />

      <RejectPartnerModal
        isOpen={rejectModalOpen}
        partner={selectedPartner}
        isLoading={actionLoadingId === selectedPartner?.id}
        onClose={() => {
          if (actionLoadingId) return;
          setRejectModalOpen(false);
          setSelectedPartner(null);
        }}
        onConfirm={handleRejectConfirm}
      />

      {/* EUIN reject modal */}
      <RejectEuinModal
        isOpen={rejectEuinModalOpen}
        euin={selectedEuin}
        isLoading={euinLoadingId === selectedEuin?.id}
        onClose={() => {
          if (euinLoadingId) return;
          setRejectEuinModalOpen(false);
          setSelectedEuin(null);
        }}
        onConfirm={handleRejectEuinConfirm}
      />
    </div>
  );
}

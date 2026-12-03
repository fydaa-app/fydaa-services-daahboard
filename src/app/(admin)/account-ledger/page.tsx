"use client";

import React, { useState, useEffect, useMemo } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import AccountLedgerTable from "@/components/tables/AccountLedgerTable";
import TableSkeleton from "@/components/common/TableSkeleton";
import { EmailModal } from "@/components/ui/modal/EmailModal";
import { ManualPaymentModal } from "@/components/ui/modal/ManualPaymentModal";
import Cookies from "js-cookie";
import { useRouter, useSearchParams } from "next/navigation";
import Pagination from "@/components/tables/Pagination";
import {
  AccountLedgerResponse,
  getAccountLedgersList,
} from "@/services/paymentSearchDataServiceApi";

async function sendEmailReport(
  recipient: string,
  subject: string,
  startDate: string,
  endDate: string,
  userId?: string,
  isUser: boolean = false
): Promise<boolean> {
  try {
    const url = `${process.env.NEXT_PUBLIC_PAYMENT_API_URL}/subscription/send-report`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${Cookies.get('authToken') || ''}`,
      },
      body: JSON.stringify({
        startDate: startDate || null,
        endDate: endDate || null,
        email: recipient,
        subject: subject || null,
        userId: userId || null,
        isUser
      })
    });

    if (response.status === 401) {
      Cookies.remove('authToken'); 
      window.location.href = "/signin";
      throw new Error("Unauthorized");
    }

    if (!response.ok) {
      throw new Error("Failed to send email report");
    }

    return true;
  } catch (err) {
    console.error("Error sending email report:", err);
    throw err;
  }
}

export default function AccountLedgerPage() {
  const [apiResponse, setApiResponse] = useState<AccountLedgerResponse>({
    data: [],
    meta: {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0
    }
  });
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const limit = 10;

  const router = useRouter();
  const searchParams = useSearchParams();

  // Parse URL parameters and fetch data when they change
  useEffect(() => {
    const query = searchParams.get('search') || "";
    const pageParam = searchParams.get('page') || "1";
    const page = parseInt(pageParam, 10);
    const finalPage = isNaN(page) ? 1 : page;
    
    // Update state
    setSearchQuery(query);
    setCurrentPage(finalPage);
    
    // Fetch data immediately with the new parameters
    loadData(finalPage, query);
  }, [searchParams]);

  const loadData = async (page: number, search: string) => {
    try {
      setIsLoading(true);
      const data = await getAccountLedgersList(page, limit, search);
      
      // Sort ledger entries: entries with credit/debit on top, zero amounts at bottom
      const sortedData = {
        ...data,
        data: data.data.sort((a, b) => {
          const aCredit = parseFloat(a.credit || '0');
          const aDebit = parseFloat(a.debit || '0');
          const bCredit = parseFloat(b.credit || '0');
          const bDebit = parseFloat(b.debit || '0');
          
          const aHasAmount = aCredit > 0 || aDebit > 0;
          const bHasAmount = bCredit > 0 || bDebit > 0;
          
          // If one has amount and other doesn't, prioritize the one with amount
          if (aHasAmount && !bHasAmount) return -1;
          if (!aHasAmount && bHasAmount) return 1;
          
          // If both have amounts or both don't have amounts, sort by date (newest first)
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        })
      };
      
      setApiResponse(sortedData);
      setError(null);
    } catch (err) {
      console.error("Error loading data:", err);
      setError("Failed to load account ledger data");
      setApiResponse({
        data: [],
        meta: {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0
        }
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Function to update URL parameters and trigger navigation
  const updateUrlParams = (search: string, page: number) => {
    const params = new URLSearchParams();
    
    if (search) {
      params.set('search', search);
    }
    
    params.set('page', String(page));
    router.push(`?${params.toString()}`, { scroll: false });
  };

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Reset to page 1 when searching
    updateUrlParams(value, 1);
  };

  const handlePageChange = (page: number) => {
    const pageNum = Number(page);
    if (pageNum !== Number(currentPage)) {
      updateUrlParams(searchQuery, pageNum);
    }
  };

  const handleSendEmail = async (emailData: { recipient: string; subject: string; startDate: Date | null; endDate: Date | null; userId?: string; isUser?: boolean }) => {
    const isUser = Boolean(emailData.isUser);
    setIsEmailLoading(true);
    setEmailSuccess(null);
    
    try {
      await sendEmailReport(
        emailData.recipient,
        emailData.subject,
        emailData.startDate ? emailData.startDate.toISOString().split('T')[0] : '',
        emailData.endDate ? emailData.endDate.toISOString().split('T')[0] : '',
        emailData.userId,
        isUser
      );
      
      setEmailSuccess(
        isUser ? "User email report sent successfully!" : "Finance email report sent successfully!"
      );
      setIsEmailModalOpen(false);
      
      // Clear success message after 3 seconds
      setTimeout(() => setEmailSuccess(null), 3000);
    } catch (err) {
      console.error("Error sending email:", err);
      setError("Failed to send email report");
    } finally {
      setIsEmailLoading(false);
    }
  };


  const pageTotals = useMemo(() => {
    return apiResponse.data.reduce(
      (acc, item) => {
        acc.debit += parseFloat(item.debit || "0") || 0;
        acc.credit += parseFloat(item.credit || "0") || 0;
        return acc;
      },
      { debit: 0, credit: 0 }
    );
  }, [apiResponse.data]);

  const formatINR = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(val || 0);

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Account Ledger" />

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Ledger Entries
            </span>
            <span className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {apiResponse.meta.total}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {searchQuery ? `Filtered by "${searchQuery}"` : "All recorded ledger entries"}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Page Debit / Credit
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-bold font-mono">
              Dr: {formatINR(pageTotals.debit)}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold font-mono">
              Cr: {formatINR(pageTotals.credit)}
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            Current page summary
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
            Page {apiResponse.meta.page} <span className="text-sm font-medium text-gray-400">/ {apiResponse.meta.totalPages || 1}</span>
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Showing {apiResponse.data.length} of {apiResponse.meta.total} entries
          </p>
        </div>
      </div>

      {/* Main Card */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-xs space-y-5">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <svg
              className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search by User ID, Payment Type..."
              className="w-full pl-10 pr-8 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/60 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 focus:border-gray-900 dark:focus:border-white transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => updateUrlParams("", 1)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-sm font-bold"
                title="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadData(currentPage, searchQuery)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors disabled:opacity-50"
            >
              <svg className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>

            <button
              type="button"
              onClick={() => setIsManualModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 bg-gray-900 text-white hover:bg-black dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-gray-900/15 transition-all active:scale-95 whitespace-nowrap"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Add Manual Payment
            </button>

            <button
              onClick={() => setIsEmailModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-100 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 whitespace-nowrap"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              Send Email Report
            </button>
          </div>
        </div>

        {/* Success Message */}
        {emailSuccess && (
          <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center gap-2">
            <svg className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{emailSuccess}</p>
          </div>
        )}

        {/* Table with Skeleton / Loading Overlay */}
        {isLoading && apiResponse.data.length === 0 ? (
          <TableSkeleton rows={6} columns={6} label="Loading ledger entries..." />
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
                    Loading ledger entries...
                  </span>
                </div>
              </div>
            )}
            <AccountLedgerTable ledgers={apiResponse.data} error={error} />
          </div>
        )}

        {apiResponse.meta.total > 0 && (
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-gray-100 dark:border-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Showing page <span className="font-semibold text-gray-700 dark:text-gray-200">{apiResponse.meta.page}</span> of{" "}
              <span className="font-semibold text-gray-700 dark:text-gray-200">{apiResponse.meta.totalPages}</span> ({apiResponse.meta.total} total entries)
            </p>
            <Pagination
              currentPage={Number(apiResponse.meta.page)}
              totalPages={Number(apiResponse.meta.totalPages)}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </div>

      {/* Email Modal */}
      <EmailModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        onSendEmail={handleSendEmail}
        isLoading={isEmailLoading}
        searchQuery={searchQuery}
      />

      {/* Add Manual Payment Modal */}
      <ManualPaymentModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onSuccess={() => loadData(currentPage, searchQuery)}
      />
    </div>
  );
} 
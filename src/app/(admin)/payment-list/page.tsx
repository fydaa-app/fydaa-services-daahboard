"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PaymentUserListTable from "@/components/tables/PaymentUserListTable";
import TableSkeleton from "@/components/common/TableSkeleton";
import Cookies from 'js-cookie';
import { toast } from "react-hot-toast";
import Pagination from "@/components/tables/Pagination";
import { useRouter, useSearchParams } from "next/navigation";

interface PaymentUser {
  user: number;
  name: string;
  invoice_no: string;
  invoice_date: string;
  state: string;
  cgst: string;
  sgst: string;
  igst: string;
  total_amount: string;
  mobile_number: string;
  email: string;
  payment_type: string;
}


interface PaymentApiResponse {
  success: boolean;
  message: string;
  data: PaymentUser[];
  total?: number;
  limit?: number;
}

async function fetchPaymentUsers(
    fromDate?: string,
    toDate?: string,
    limit: number = 1000,
    offset: number = 0,
    searchQuery: string = ""
): Promise<{
    paymentUsers: PaymentUser[];
    error: string | null;
    totalUsers?: number;
    limit?: number;
}> {
    try {
        let url = `${process.env.NEXT_PUBLIC_PAYMENT_API_URL}/subscription/payment-user-list?limit=${limit}&offset=${offset}`;
        
        if (fromDate) {
            url += `&fromDate=${encodeURIComponent(fromDate)}`;
        }
        if (toDate) {
            url += `&toDate=${encodeURIComponent(toDate)}`;
        }
        if (searchQuery) {
            url += `&search=${encodeURIComponent(searchQuery)}`;
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${document.cookie.split("; ").find(row => row.startsWith("authToken="))?.split("=")[1] || ""}`,
            }
        });

        if (response.status === 401) {
            Cookies.remove('authToken');
            window.location.href = "/signin";
        }

        if (!response.ok) {
            throw new Error("Failed to fetch payment users");
        }

        const apiResponse: PaymentApiResponse = await response.json();

        return {
            paymentUsers: Array.isArray(apiResponse.data) ? apiResponse.data : [],
            error: null,
            totalUsers: apiResponse.total || apiResponse.data?.length || 0,
            limit: apiResponse.limit || limit
        };
    } catch (err) {
        console.error("Error fetching payment data:", err);
        return { paymentUsers: [], error: "Error fetching payment data" };
    }
}

async function downloadCSV(
    fromDate?: string,
    toDate?: string,
    limit: number = 1000,
    offset: number = 0
): Promise<{ success: boolean; error?: string }> {
    try {
        let url = `${process.env.NEXT_PUBLIC_PAYMENT_API_URL}/subscription/download-csv-all?limit=${limit}&offset=${offset}`;
        
        if (fromDate) {
            url += `&fromDate=${encodeURIComponent(fromDate)}`;
        }
        if (toDate) {
            url += `&toDate=${encodeURIComponent(toDate)}`;
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${document.cookie.split("; ").find(row => row.startsWith("authToken="))?.split("=")[1] || ""}`,
            }
        });

        if (response.status === 401) {
            Cookies.remove('authToken');
            window.location.href = "/signin";
        }

        if (!response.ok) {
            throw new Error("Failed to download CSV");
        }

        // Handle CSV download
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = `payment-users-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(downloadUrl);

        return { success: true };
    } catch (err) {
        console.error("Error downloading CSV:", err);
        return { success: false, error: "Error downloading CSV" };
    }
}

export default function UserTablesPage() {
    const [paymentUsers, setPaymentUsers] = useState<PaymentUser[]>([]);
    const [paymentError, setPaymentError] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalUsers, setTotalUsers] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [isDownloading, setIsDownloading] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const router = useRouter();
    const searchParams = useSearchParams();
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const query = searchParams.get('search') || "";
        setSearchQuery(query);
    }, [searchParams]);

    const fetchData = useCallback(async () => {
        try {
            setIsLoading(true);
            const offset = (page - 1) * 10;
            const { paymentUsers, error, totalUsers: apiTotalUsers, limit } = await fetchPaymentUsers(
                fromDate, 
                toDate, 
                10, 
                offset, 
                searchQuery
            );
            setPaymentUsers(paymentUsers);
            setPaymentError(error);
            
            if (apiTotalUsers !== undefined && limit) {
                const calculatedTotalPages = Math.max(1, Math.ceil(apiTotalUsers / limit));
                setTotalPages(calculatedTotalPages);
                setTotalUsers(apiTotalUsers);
            }
        } catch (err) {
            console.error("Error in fetchData:", err);            
            setPaymentError("Failed to load payment data");
        } finally {
            setIsLoading(false);
        }
    }, [page, searchQuery, fromDate, toDate]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        setPage(1);
    }, [searchQuery, fromDate, toDate]);

    const handlePageChange = (newPage: number) => {
        setPage(newPage);
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setIsSearching(true);
        
        // Update URL with search query
        const params = new URLSearchParams();
        if (searchQuery) {
            params.set('search', searchQuery);
        } else {
            params.delete('search');
        }
        
        router.push(`?${params.toString()}`, { scroll: false });
        
        // Reset to first page when searching
        setPage(1);
        
        // Reset searching state after a delay
        setTimeout(() => setIsSearching(false), 1000);
    };

    const handleDownloadCSV = async () => {
        setIsDownloading(true);
        const result = await downloadCSV(fromDate, toDate, 1000, 0);
        if (!result.success) {
            toast.error(result.error || "Failed to download CSV");
        } else {
            toast.success("CSV downloaded!");
        }
        setIsDownloading(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
        if ((event.metaKey || event.ctrlKey) && event.key === "k") {
            event.preventDefault();
            inputRef.current?.focus();
        }
    };
    
    useEffect(() => {
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    const pageTotalAmount = useMemo(
        () => paymentUsers.reduce((sum, u) => sum + (parseFloat(u.total_amount) || 0), 0),
        [paymentUsers]
    );

    const formatINR = (val: number) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(val || 0);

    return (
        <div className="space-y-6">
            <PageBreadcrumb pageTitle="Payments" />

            {/* Top KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Total Payments
                        </span>
                        <span className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                        </span>
                    </div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {totalUsers}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {searchQuery || fromDate || toDate ? "Matching current filters" : "Total subscription invoices"}
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Page Collection
                        </span>
                        <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </span>
                    </div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {formatINR(pageTotalAmount)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Sum of {paymentUsers.length} invoices on this page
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
                        Showing {paymentUsers.length} of {totalUsers} records
                    </p>
                </div>
            </div>

            {/* Main Table Card */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-xs space-y-5">
                {/* Unified Toolbar */}
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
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
                                ref={inputRef}
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by name, invoice, email or phone... (⌘K)"
                                className="w-full pl-10 pr-14 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/60 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 focus:border-gray-900 dark:focus:border-white transition-all"
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchQuery("");
                                            router.push("?", { scroll: false });
                                        }}
                                        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-sm font-bold px-1"
                                        title="Clear search"
                                    >
                                        ×
                                    </button>
                                )}
                                {isSearching && (
                                    <svg className="animate-spin h-4 w-4 text-gray-900" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                )}
                            </div>
                        </div>
                    </form>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="flex items-center gap-2">
                            <input
                                type="date"
                                value={fromDate}
                                onChange={(e) => setFromDate(e.target.value)}
                                className="px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20"
                                title="From Date"
                            />
                            <span className="text-gray-400 text-xs">to</span>
                            <input
                                type="date"
                                value={toDate}
                                onChange={(e) => setToDate(e.target.value)}
                                className="px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20"
                                title="To Date"
                            />
                            {(fromDate || toDate) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFromDate("");
                                        setToDate("");
                                    }}
                                    className="px-2.5 py-2 text-xs font-medium text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                                    title="Clear date filter"
                                >
                                    Clear
                                </button>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={fetchData}
                            disabled={isLoading}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors disabled:opacity-50"
                        >
                            <svg className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            Refresh
                        </button>

                        <button
                            onClick={handleDownloadCSV}
                            disabled={isDownloading}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm shadow-emerald-600/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            {isDownloading ? (
                                <>
                                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    Downloading...
                                </>
                            ) : (
                                <>
                                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    Export CSV
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Table with Skeleton / Loading Overlay */}
                {isLoading && paymentUsers.length === 0 ? (
                    <TableSkeleton rows={6} columns={6} label="Loading payments..." />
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
                                        Loading payments...
                                    </span>
                                </div>
                            </div>
                        )}
                        <PaymentUserListTable paymentUsers={paymentUsers} error={paymentError} />
                    </div>
                )}

                {totalUsers > 0 && (
                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-gray-100 dark:border-gray-800">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Showing page <span className="font-semibold text-gray-700 dark:text-gray-200">{page}</span> of{" "}
                            <span className="font-semibold text-gray-700 dark:text-gray-200">{totalPages}</span> ({totalUsers} total payments)
                        </p>
                        <Pagination
                            currentPage={page}
                            totalPages={totalPages}
                            onPageChange={handlePageChange}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
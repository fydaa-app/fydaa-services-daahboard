"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PaymentApproveTable from "@/components/tables/PaymentApproveTable";
import TableSkeleton from "@/components/common/TableSkeleton";
import { LedgerDetailsModal } from "@/components/ui/modal/LedgerDetailsModal";
import Cookies from 'js-cookie';
import { useRouter, useSearchParams } from "next/navigation";
import Pagination from "@/components/tables/Pagination";

// Custom debounce function with proper typing
const debounce = <T extends unknown[]>(func: (...args: T) => void, delay: number) => {
    let timeoutId: NodeJS.Timeout;
    const debouncedFunc = (...args: T) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func(...args), delay);
    };

    debouncedFunc.cancel = () => {
        clearTimeout(timeoutId);
    };

    return debouncedFunc;
};

interface Payment {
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

interface ApiResponse {
    data: Payment[];
    meta: {
        total: number;
        page: number;
        limit: number;
    };
}

async function fetchPayments(
    page: number = 1,
    limit: number = 10,
    searchQuery: string = ""
): Promise<ApiResponse> {
    try {
        let url = `${process.env.NEXT_PUBLIC_PAYMENT_API_URL}/subscription/negative-balances?page=${page}&limit=${limit}`;

        if (searchQuery) {
            url += `&search=${encodeURIComponent(searchQuery)}`;
        }

        const token = Cookies.get('authToken') || '';

        const response = await fetch(url, {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        });

        if (response.status === 401) {
            Cookies.remove('authToken');
            window.location.href = "/signin";
        }

        if (!response.ok) {
            throw new Error("Failed to fetch");
        }

        return await response.json();
    } catch (err) {
        console.error("Error fetching data:", err);
        return {
            data: [],
            meta: {
                total: 0,
                page: 1,
                limit: 10
            }
        };
    }
}

export default function PaymentApprovalPage() {
    const [apiResponse, setApiResponse] = useState<ApiResponse>({
        data: [],
        meta: {
            total: 0,
            page: 1,
            limit: 10
        }
    });
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const limit = 10;

    // Ledger Details Modal State
    const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
    const [selectedUserInfo, setSelectedUserInfo] = useState<{
        name: string;
        userId: number;
        mobile: string;
    }>({
        name: '',
        userId: 0,
        mobile: ''
    });

    const router = useRouter();
    const searchParams = useSearchParams();
    const inputRef = useRef<HTMLInputElement>(null);

    // Handle ledger details modal
    const handleLedgerClick = useCallback((userInfo: { name: string; userId: number; mobile: string }) => {
        setSelectedUserInfo(userInfo);
        setIsLedgerModalOpen(true);
    }, []);

    const handleCloseLedgerModal = useCallback(() => {
        setIsLedgerModalOpen(false);
    }, []);

    // Parse URL parameters on mount and when they change
    useEffect(() => {
        const query = searchParams.get('search') || "";
        const pageParam = searchParams.get('page') || "1";
        const page = parseInt(pageParam, 10);

        setSearchQuery(query);
        setCurrentPage(isNaN(page) ? 1 : page);
    }, [searchParams]);

    const fetchData = useCallback(async () => {
        try {
            setIsSearching(true);
            const data = await fetchPayments(currentPage, limit, searchQuery);
            setApiResponse(data);
            setError(null);
        } catch (err) {
            console.error("Error in fetchData:", err);
            setError("Failed to load data");
            setApiResponse({
                data: [],
                meta: {
                    total: 0,
                    page: 1,
                    limit: 10
                }
            });
        } finally {
            setIsSearching(false);
        }
    }, [currentPage, searchQuery]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const updateUrlParams = useCallback((search: string, page: number) => {
        const params = new URLSearchParams();

        if (search) {
            params.set('search', search);
        }

        params.set('page', String(page));
        router.push(`?${params.toString()}`, { scroll: false });
    }, [router]);

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        updateUrlParams(searchQuery, page);
    };

    // 🔁 Debounced live search
    useEffect(() => {
        const debouncedSearch = debounce(() => {
            setCurrentPage(1);
            updateUrlParams(searchQuery, 1);
        }, 400);

        debouncedSearch();

        return () => {
            debouncedSearch.cancel();
        };
    }, [searchQuery, updateUrlParams]);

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

    const pageTotalBalance = useMemo(
        () => apiResponse.data.reduce((sum, p) => sum + Math.abs(parseFloat(p.balance || "0") || 0), 0),
        [apiResponse.data]
    );
    const activeEmandates = useMemo(
        () => apiResponse.data.filter((p) => p.emandate_status === 1).length,
        [apiResponse.data]
    );
    const totalPages = Math.max(1, Math.ceil((apiResponse.meta.total || 0) / (apiResponse.meta.limit || limit)));

    const formatINR = (val: number) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(val || 0);

    return (
        <div className="space-y-6">
            <PageBreadcrumb pageTitle="Payment Approval" />

            {/* Top KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Pending Approvals
                        </span>
                        <span className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </span>
                    </div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {apiResponse.meta.total}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {searchQuery ? `Filtered by "${searchQuery}"` : "Total negative balance accounts"}
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Page Due Balance
                        </span>
                        <span className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </span>
                    </div>
                    <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                        {formatINR(pageTotalBalance)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Across {apiResponse.data.length} records on this page
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Emandate Readiness
                        </span>
                        <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                        </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                            Active: {activeEmandates}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-bold">
                            Inactive: {Math.max(0, apiResponse.data.length - activeEmandates)}
                        </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                        Page {currentPage} of {totalPages}
                    </p>
                </div>
            </div>

            {/* Main Card */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-xs space-y-5">
                {/* Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                        <svg
                            className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                            placeholder="Search payments by name, mobile... (⌘K)"
                            className="w-full pl-10 pr-14 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/60 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 focus:border-gray-900 dark:focus:border-white transition-all"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchQuery("");
                                        updateUrlParams("", 1);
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

                    <button
                        type="button"
                        onClick={fetchData}
                        disabled={isSearching}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors disabled:opacity-50 self-start sm:self-auto"
                    >
                        <svg className={`w-4 h-4 ${isSearching ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        Refresh
                    </button>
                </div>

                {/* Table with Skeleton / Loading Overlay */}
                {isSearching && apiResponse.data.length === 0 ? (
                    <TableSkeleton rows={6} columns={6} label="Loading approvals..." />
                ) : (
                    <div className="relative">
                        {isSearching && (
                            <div className="absolute inset-0 bg-white/60 dark:bg-gray-900/60 z-10 flex items-center justify-center rounded-2xl backdrop-blur-[1px]">
                                <div className="flex flex-col items-center gap-2">
                                    <svg className="animate-spin h-7 w-7 text-gray-900" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                                        Loading approvals...
                                    </span>
                                </div>
                            </div>
                        )}
                        <PaymentApproveTable
                            payments={apiResponse.data}
                            error={error}
                            onRefresh={fetchData}
                            onLedgerClick={handleLedgerClick}
                        />
                    </div>
                )}

                {apiResponse.meta.total > 0 && (
                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-gray-100 dark:border-gray-800">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Showing page <span className="font-semibold text-gray-700 dark:text-gray-200">{currentPage}</span> of{" "}
                            <span className="font-semibold text-gray-700 dark:text-gray-200">{totalPages}</span> ({apiResponse.meta.total} total records)
                        </p>
                        <Pagination
                            currentPage={Number(currentPage)}
                            totalPages={totalPages}
                            onPageChange={handlePageChange}
                        />
                    </div>
                )}
            </div>

            {/* Ledger Details Modal */}
            <LedgerDetailsModal
                isOpen={isLedgerModalOpen}
                onClose={handleCloseLedgerModal}
                userInfo={selectedUserInfo}
            />
        </div>
    );
}

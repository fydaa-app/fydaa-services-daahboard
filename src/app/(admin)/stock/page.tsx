"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import StockListTable from "@/components/tables/StockListTable";
import TableSkeleton from "@/components/common/TableSkeleton";
import CreateStock from "@/components/form/admin-form/CreateStock";
import Cookies from 'js-cookie';
import { useRouter, useSearchParams } from "next/navigation";
import Pagination from "@/components/tables/Pagination";

interface Stock {
    id: number;
    scriptcode: number;
    stockName: string;
    ticker: string;
    isin?: string;
    currentPrice: string;
    yesterdayPrice: string;
    StockType: string;
    recommendationStock: number;
    CapType: string;
    sector: number;
    geography?: string;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
}

interface ApiResponse {
    items: Stock[];
    totalItems: number;
    totalPages: number;
    currentPage: number;
    limit: number;
}

async function fetchStocks(
    page: number = 1,
    limit: number = 10,
    searchQuery: string = ""
): Promise<ApiResponse> {
    try {
        let url = `${process.env.NEXT_PUBLIC_STOCK_API_URL}${process.env.NEXT_PUBLIC_STOCK_LIST_ENDPOINT}?page=${page}&limit=${limit}`;
        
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
            items: [],
            totalItems: 0,
            totalPages: 0,
            currentPage: 1,
            limit: 10
        };
    }
}

export default function StockTablesPage() { 
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [apiResponse, setApiResponse] = useState<ApiResponse>({
        items: [],
        totalItems: 0,
        totalPages: 0,
        currentPage: 1,
        limit: 10
    });
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const limit = 10;

    const router = useRouter();
    const searchParams = useSearchParams();
    const inputRef = useRef<HTMLInputElement>(null);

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
            const pageNum = Number(currentPage);
            const data = await fetchStocks(pageNum, limit, searchQuery);
            setApiResponse(data);
            
            if (Number(data.currentPage) !== pageNum) {
                setCurrentPage(Number(data.currentPage));
            }
            
            setError(null);
        } catch (err) {
            console.error("Error in fetchData:", err);
            setError("Failed to load data");
            setApiResponse({
                items: [],
                totalItems: 0,
                totalPages: 0,
                currentPage: 1,
                limit: 10
            });
        } finally {
            setIsSearching(false);
        }
    }, [currentPage, searchQuery]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        updateUrlParams(searchQuery, 1);
    };

    const updateUrlParams = (search: string, page: number) => {
        const params = new URLSearchParams();
        
        if (search) {
            params.set('search', search);
        }
        
        params.set('page', String(page));
        router.push(`?${params.toString()}`, { scroll: false });
    };

    const handlePageChange = (page: number) => {
        const pageNum = Number(page);
        if (pageNum !== Number(currentPage)) {
            updateUrlParams(searchQuery, pageNum);
        }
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
    
    const buyCount = apiResponse.items.filter((s) => Number(s.recommendationStock) === 1).length;
    const holdCount = apiResponse.items.filter((s) => Number(s.recommendationStock) === 2).length;
    const sellCount = apiResponse.items.filter((s) => Number(s.recommendationStock) === 3).length;

    return (
        <div className="space-y-6">
            <PageBreadcrumb pageTitle="Stocks" />

            {/* Top KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Total Stocks
                        </span>
                        <span className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3v18h18M7 14l4-4 3 3 6-6" />
                            </svg>
                        </span>
                    </div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {apiResponse.totalItems}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {searchQuery ? `Filtered by "${searchQuery}"` : "Listed equities & ETFs"}
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Page Recommendations
                        </span>
                        <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                            Buy: {buyCount}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-xs font-bold">
                            Hold: {holdCount}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-bold">
                            Sell: {sellCount}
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
                        Page {apiResponse.currentPage} <span className="text-sm font-medium text-gray-400">/ {apiResponse.totalPages || 1}</span>
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Showing {apiResponse.items.length} of {apiResponse.totalItems} stocks
                    </p>
                </div>
            </div>

            {/* Main Table Card */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-xs space-y-5">
                {/* Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                                placeholder="Search stocks by name, ticker or ISIN... (⌘K)"
                                className="w-full pl-10 pr-16 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/60 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 focus:border-gray-900 dark:focus:border-white transition-all"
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
                                    <svg className="animate-spin h-4 w-4 text-gray-900" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                )}
                            </div>
                        </div>
                    </form>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={fetchData}
                            disabled={isSearching}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors disabled:opacity-50"
                        >
                            <svg className={`w-4 h-4 ${isSearching ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            Refresh
                        </button>

                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="inline-flex items-center justify-center gap-2 bg-gray-900 text-white hover:bg-black dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100 px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-gray-900/15 transition-all active:scale-95"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            Add New Stock
                        </button>
                    </div>
                </div>

                <CreateStock
                    isOpen={isModalOpen}
                    onClose={() => {
                        setIsModalOpen(false);
                        fetchData();
                    }}
                />

                <div className="relative">
                    {isSearching && apiResponse.items.length === 0 ? (
                        <TableSkeleton rows={6} columns={6} label="Loading stocks..." />
                    ) : (
                        <>
                            {isSearching && (
                                <div className="absolute inset-0 bg-white/60 dark:bg-gray-900/60 z-10 flex items-center justify-center rounded-2xl backdrop-blur-[1px]">
                                    <div className="flex flex-col items-center gap-2">
                                        <svg className="animate-spin h-7 w-7 text-gray-900" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Loading stocks...</span>
                                    </div>
                                </div>
                            )}
                            <StockListTable stocks={apiResponse.items} error={error} onRefresh={fetchData} />
                        </>
                    )}
                </div>

                {apiResponse.totalItems > 0 && (
                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-gray-100 dark:border-gray-800">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Showing page <span className="font-semibold text-gray-700 dark:text-gray-200">{apiResponse.currentPage}</span> of{" "}
                            <span className="font-semibold text-gray-700 dark:text-gray-200">{apiResponse.totalPages}</span> ({apiResponse.totalItems} total stocks)
                        </p>
                        <Pagination
                            currentPage={Number(apiResponse.currentPage)}
                            totalPages={Number(apiResponse.totalPages)}
                            onPageChange={handlePageChange}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
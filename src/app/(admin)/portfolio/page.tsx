"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PortfolioListTable from "@/components/tables/PortfolioListTable";
import TableSkeleton from "@/components/common/TableSkeleton";
import CreatePortfolio from "@/components/form/admin-form/CreatePortfolio"
import Cookies from 'js-cookie';
import { useRouter, useSearchParams } from "next/navigation";
import Pagination from "@/components/tables/Pagination";
import { goalManagementServiceApi } from "@/services/goalManagementServiceApi";
import { packagesManagementServiceApi } from "@/services/packagesManagementServiceApi";

interface AssetClass {    
    [key: string]: number; 
}

interface AssetClassStock {   
    [key: string]: [];
}

interface Portfolio {
    id: number;
    portfolioName: string;
    planId: string;
    goalId: string;
    packageId: string;
    termId: string;
    riskScore: string;
    planType: string;
    investMentType: string;
    minimumInvestment: string
    fundType: number;
    orderAmount: string;
    goalName: string | null;
    packageName: string | null;  
    stockIds: string;
    weights: string; 
    assetClass: AssetClass;
    assetClassStock: AssetClassStock;  
    portfolioType: string;
}

interface ApiResponse {
    items: Portfolio[];
    totalItems: number;
    totalPages: number;
    currentPage: number;
    limit: number;
}

interface ApiError {
    message: string;
    statusCode: number;
    errorType: 'auth' | 'server' | 'network' | 'unknown';
}

interface Goal {
    id: number;
    goalName: string;
}

interface Package {
    id: number;
    packageName: string;
}

interface FilterState {
    goalId: string;
    packageId: string;
    planId: string;
    termId: string;
}

// Add these interfaces for API responses
interface GoalApiResponse {
    goals?: Array<{
        id: number;
        name: string;
    }>;
}

interface PackageApiResponse {
    packages?: Array<{
        id: number;
        packagesName: string;
    }>;
}

const planNames: { [key: number]: string } = {
    1: 'Saving',
    2: 'Investment',
    3: 'Wealth',
    4: 'Savestment',
};

const planTermNames: { [key: number]: string } = {
    1: 'Short Term',
    2: 'Mid Term',
    3: 'Long Term',
};

const planOptions = Object.entries(planNames).map(([id, name]) => ({
    id: parseInt(id),
    name
}));

const termOptions = Object.entries(planTermNames).map(([id, name]) => ({
    id: parseInt(id),
    name
}));

async function fetchPortfolios(
    page: number = 1, 
    limit: number = 10, 
    searchQuery: string = "",
    filters: FilterState = { goalId: '', packageId: '', planId: '', termId: '' }
): Promise<ApiResponse | ApiError> {
    try {
        let url = `${process.env.NEXT_PUBLIC_STOCK_API_URL}${process.env.NEXT_PUBLIC_PORTFOLIO_ENDPOINT}?page=${page}&limit=${limit}`;
        
        if (searchQuery) {
            url += `&search=${encodeURIComponent(searchQuery)}`;
        }
        
        if (filters.goalId) {
            url += `&goalId=${filters.goalId}`;
        }
        
        if (filters.packageId) {
            url += `&packageId=${filters.packageId}`;
        }
        
        if (filters.planId) {
            url += `&planId=${filters.planId}`;
        }
        
        if (filters.termId) {
            url += `&termId=${filters.termId}`;
        }
        
        const token = Cookies.get('authToken') || "";
                
        const response = await fetch(url, {
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
       
        // Handle different status codes
        if (response.status === 401 || response.status === 403) {
            Cookies.remove('authToken');
            return {
                message: "Your session has expired. Please sign in again.",
                statusCode: response.status,
                errorType: 'auth'
            };
        }
        
        if (response.status === 500) {
            return {
                message: "The server encountered an error. Please try again later.",
                statusCode: response.status,
                errorType: 'server'
            };
        }
        
        if (!response.ok) {                       
            return {
                message: `Error: ${response.statusText}`,
                statusCode: response.status,
                errorType: 'unknown'
            };
        }

        const data = await response.json();
        return data;
    } catch (err) {
        return {
            message: "Failed to connect to the server. Please check your connection.",
            statusCode: 0,
            errorType: err instanceof Error ? 'network' : 'unknown'
        };
    }
}

export default function PortfolioTablesPage() { 
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [apiResponse, setApiResponse] = useState<ApiResponse>({
        items: [],
        totalItems: 0,
        totalPages: 0,
        currentPage: 1,
        limit: 10
    });
    const [error, setError] = useState<ApiError | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [goals, setGoals] = useState<Goal[]>([]);
    const [packages, setPackages] = useState<Package[]>([]);
    const [filters, setFilters] = useState<FilterState>({
        goalId: '',
        packageId: '',
        planId: '',
        termId: ''
    });
    const [showFilters, setShowFilters] = useState(false);
    const limit = 10;

    const router = useRouter();
    const searchParams = useSearchParams();
    const inputRef = useRef<HTMLInputElement>(null);

    // Load filter data on component mount
    useEffect(() => {
        const loadFilterData = async () => {
            try {
                const [goalsResponse, packagesResponse] = await Promise.all([
                    goalManagementServiceApi.getGoalList(),
                    packagesManagementServiceApi.getPackageList()
                ]);
                
                setGoals(
                    ((goalsResponse as GoalApiResponse).goals || []).map((g) => ({
                        id: g.id,
                        goalName: g.name
                    }))
                );
                setPackages(
                    ((packagesResponse as PackageApiResponse).packages || []).map((pkg) => ({
                        id: pkg.id,
                        packageName: pkg.packagesName
                    }))
                );
            } catch (error) {
                console.error('Failed to load filter data:', error);
            }
        };
        
        loadFilterData();
    }, []);

    useEffect(() => {
        const query = searchParams.get('search') || "";
        const page = parseInt(searchParams.get('page') || "1");
        const goalId = searchParams.get('goalId') || "";
        const packageId = searchParams.get('packageId') || "";
        const planId = searchParams.get('planId') || "";
        const termId = searchParams.get('termId') || "";
        
        setSearchQuery(query);
        setCurrentPage(page);
        setFilters({ goalId, packageId, planId, termId });
    }, [searchParams]);

    const fetchData = useCallback(async () => {
        try {
            setIsSearching(true);
            setError(null);
            
            const result = await fetchPortfolios(currentPage, limit, searchQuery, filters);
            // Check if result is an error object
            if ('errorType' in result) {
                setError(result);
                
                // Handle authentication errors
                if (result.errorType === 'auth') {
                    // Redirect to login page
                    window.location.href = "/signin";
                    return;
                }
            } else {
                setApiResponse(result);
            }
        } catch (err) {
            setError({
                message: "An unexpected error occurred. Please try again.",
                statusCode: 0,
                errorType: err instanceof Error ? 'unknown' : 'network'
            });
        } finally {
            setIsSearching(false);
        }
    }, [currentPage, searchQuery, filters]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const updateUrlParams = (newFilters: FilterState, newPage: number = 1, newSearch: string = searchQuery) => {
        const params = new URLSearchParams();
        
        if (newSearch) {
            params.set('search', newSearch);
        }
        
        if (newFilters.goalId) {
            params.set('goalId', newFilters.goalId);
        }
        
        if (newFilters.packageId) {
            params.set('packageId', newFilters.packageId);
        }
        
        if (newFilters.planId) {
            params.set('planId', newFilters.planId);
        }
        
        if (newFilters.termId) {
            params.set('termId', newFilters.termId);
        }
        
        params.set('page', newPage.toString());
        
        router.push(`?${params.toString()}`, { scroll: false });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        
        // Reset to first page when searching
        setCurrentPage(1);
        updateUrlParams(filters, 1, searchQuery);
    };

    const handleFilterChange = (filterKey: keyof FilterState, value: string) => {
        const newFilters = { ...filters, [filterKey]: value };
        setFilters(newFilters);
        setCurrentPage(1);
        updateUrlParams(newFilters, 1);
    };

    const handleClearFilters = () => {
        const clearedFilters = { goalId: '', packageId: '', planId: '', termId: '' };
        setFilters(clearedFilters);
        setCurrentPage(1);
        updateUrlParams(clearedFilters, 1);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        updateUrlParams(filters, page);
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

    const handleRetry = () => {
        fetchData();
    };

    const getPlanName = (planId: number) => planNames[planId] || 'Unknown';
    const getPlanTermName = (termId: number) => planTermNames[termId] || 'Unknown';

    const renderErrorState = () => {
        if (!error) return null;
        
        return (
            <div className="rounded-lg bg-red-50 p-4 dark:bg-red-900/20 my-4">
                <div className="flex">
                    <div className="flex-shrink-0">
                        <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                    </div>
                    <div className="ml-3">
                        <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                            {error.errorType === 'server' ? 'Server Error' : 
                             error.errorType === 'network' ? 'Network Error' : 
                             error.errorType === 'auth' ? 'Authentication Error' : 'Error'}
                        </h3>
                        <div className="mt-2 text-sm text-red-700 dark:text-red-300">
                            <p>{error.message}</p>
                        </div>
                        <div className="mt-4">
                            <div className="-mx-2 -my-1.5 flex">
                                <button
                                    type="button"
                                    onClick={handleRetry}
                                    className="rounded-md bg-red-50 px-2 py-1.5 text-sm font-medium text-red-800 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-200 dark:hover:bg-red-900/40"
                                >
                                    Retry
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const hasActiveFilters = filters.goalId || filters.packageId || filters.planId || filters.termId;

    return (
        <div className="space-y-6">
            <PageBreadcrumb pageTitle="Portfolios" />

            {/* Top KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Total Portfolios
                        </span>
                        <span className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                            </svg>
                        </span>
                    </div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {apiResponse.totalItems}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {hasActiveFilters ? "Filtered portfolio results" : "All configured portfolios"}
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Active Filters
                        </span>
                        <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.207A1 1 0 013 6.5V4z" />
                            </svg>
                        </span>
                    </div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {Object.values(filters).filter(Boolean).length}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Goal / Package / Plan / Term filters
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
                        Showing {apiResponse.items.length} of {apiResponse.totalItems} portfolios
                    </p>
                </div>
            </div>

            {/* Main Card */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-xs space-y-5">
                <div className="space-y-4">
                    {/* Search and Filter Controls */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <form onSubmit={handleSearch} className="flex-1 max-w-md">
                            <div className="relative">
                                <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search portfolios... (⌘K)"
                                    className="w-full pl-10 pr-12 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/60 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 focus:border-gray-900 dark:focus:border-white transition-all"
                                />
                                {isSearching && (
                                    <span className="absolute -translate-y-1/2 right-3 top-1/2">
                                        <svg className="animate-spin h-4 w-4 text-gray-900" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                    </span>
                                )}
                            </div>
                        </form>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                                    hasActiveFilters
                                        ? "bg-gray-100 border-gray-200 text-gray-900 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200"
                                        : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                                }`}
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.207A1 1 0 013 6.5V4z" />
                                </svg>
                                Filters
                                {hasActiveFilters && (
                                    <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-gray-900 rounded-full">
                                        {Object.values(filters).filter(Boolean).length}
                                    </span>
                                )}
                            </button>

                            <button
                                onClick={() => setIsModalOpen(true)}
                                className="inline-flex items-center gap-2 bg-gray-900 text-white hover:bg-black dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100 px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-gray-900/15 transition-all active:scale-95"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                                Add Portfolio
                            </button>
                        </div>
                    </div>

                    {showFilters && (
                        <div className="p-4 bg-slate-50/80 dark:bg-gray-800/50 rounded-2xl border border-gray-200 dark:border-gray-700">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Goal</label>
                                    <select
                                        value={filters.goalId}
                                        onChange={(e) => handleFilterChange('goalId', e.target.value)}
                                        className="w-full h-10 px-3 text-sm border border-gray-200 rounded-xl bg-white dark:bg-gray-900 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20"
                                    >
                                        <option value="">All Goals</option>
                                        {goals.map((goal) => (
                                            <option key={goal.id} value={goal.id}>{goal.goalName}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Package</label>
                                    <select
                                        value={filters.packageId}
                                        onChange={(e) => handleFilterChange('packageId', e.target.value)}
                                        className="w-full h-10 px-3 text-sm border border-gray-200 rounded-xl bg-white dark:bg-gray-900 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20"
                                    >
                                        <option value="">All Packages</option>
                                        {packages.map((pkg) => (
                                            <option key={pkg.id} value={pkg.id}>{pkg.packageName}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Plan</label>
                                    <select
                                        value={filters.planId}
                                        onChange={(e) => handleFilterChange('planId', e.target.value)}
                                        className="w-full h-10 px-3 text-sm border border-gray-200 rounded-xl bg-white dark:bg-gray-900 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20"
                                    >
                                        <option value="">All Plans</option>
                                        {planOptions.map((plan) => (
                                            <option key={plan.id} value={plan.id}>{plan.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">Term</label>
                                    <select
                                        value={filters.termId}
                                        onChange={(e) => handleFilterChange('termId', e.target.value)}
                                        className="w-full h-10 px-3 text-sm border border-gray-200 rounded-xl bg-white dark:bg-gray-900 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20"
                                    >
                                        <option value="">All Terms</option>
                                        {termOptions.map((term) => (
                                            <option key={term.id} value={term.id}>{term.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            {hasActiveFilters && (
                                <div className="mt-3 flex justify-end">
                                    <button
                                        onClick={handleClearFilters}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
                                    >
                                        Clear all filters
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {renderErrorState()}

                <CreatePortfolio
                    isOpen={isModalOpen}
                    onClose={() => {
                        setIsModalOpen(false);
                        fetchData();
                    }}
                />

                {!error && (
                    isSearching && apiResponse.items.length === 0 ? (
                        <TableSkeleton rows={6} columns={6} label="Loading portfolios..." />
                    ) : (
                        <div className="relative">
                            {isSearching && (
                                <div className="absolute inset-0 bg-white/60 dark:bg-gray-900/60 z-10 flex items-center justify-center rounded-2xl backdrop-blur-[1px]">
                                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Loading portfolios...</span>
                                </div>
                            )}
                            <PortfolioListTable
                                portfolios={apiResponse.items}
                                error={error}
                                getPlanName={getPlanName}
                                getPlanTermName={getPlanTermName}
                                onRefresh={fetchData}
                            />
                        </div>
                    )
                )}

                {!error && apiResponse.totalItems > 0 && (
                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-gray-100 dark:border-gray-800">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Showing page <span className="font-semibold text-gray-700 dark:text-gray-200">{apiResponse.currentPage}</span> of{" "}
                            <span className="font-semibold text-gray-700 dark:text-gray-200">{apiResponse.totalPages}</span> ({apiResponse.totalItems} total portfolios)
                        </p>
                        <Pagination
                            currentPage={apiResponse.currentPage}
                            totalPages={apiResponse.totalPages}
                            onPageChange={handlePageChange}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
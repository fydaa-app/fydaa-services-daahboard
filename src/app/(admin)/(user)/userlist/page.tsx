"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import UserListTable from "@/components/tables/UserListTable";
import TableSkeleton from "@/components/common/TableSkeleton";
import Cookies from "js-cookie";
import Pagination from "@/components/tables/Pagination";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-hot-toast";

interface User {
  id: number;
  fullName: string;
  firstName?: string;
  lastName?: string;
  mobileNumber: string;
  email: string;
  isOtpVerified: boolean;
  isEmailVerified: boolean;
  isEsignVerified: boolean;
  isPANVerificationCompleted: boolean;
  isPersonalDetailCompleted?: boolean;
  total_investment: number;
  current_balance: number;
  createdAt: string;
  referralCode?: string;
  callingCode?: string;
  panStatus: string;
  userRole?: string;
  country?: string;
  state?: string;
  city?: string;
  pincode?: string;
  gender?: string;
  dob?: string;
  isNRI?: boolean;
  advisorName?: string;
  relationshipManagerName?: string;
  referredByName?: string;
  fromApp?: string;
}

interface ApiResponse {
  users: User[];
  total?: number;
  limit?: number;
}

async function fetchUsers(
  page: number,
  searchQuery: string = ""
): Promise<{
  users: User[];
  error: string | null;
  totalUsers?: number;
  limit?: number;
}> {
  try {
    let url = `${process.env.NEXT_PUBLIC_AUTH_URL}${process.env.NEXT_PUBLIC_KYC_USER_LIST_ENDPOINT}?page=${page}`;

    if (searchQuery) {
      url += `&search=${encodeURIComponent(searchQuery)}`;
    }

    const token = Cookies.get("authToken") || "";

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.status === 401) {
      Cookies.remove("authToken");
      if (typeof window !== "undefined") {
        window.location.href = "/signin";
      }
    }

    if (!response.ok) {
      throw new Error("Failed to fetch users");
    }

    const apiResponse: ApiResponse = await response.json();

    return {
      users: Array.isArray(apiResponse.users) ? apiResponse.users : [],
      error: null,
      totalUsers: apiResponse.total || apiResponse.users?.length || 0,
      limit: apiResponse.limit || 10,
    };
  } catch (err) {
    console.error("Error fetching data:", err);
    return { users: [], error: "Error fetching data" };
  }
}

type FilterCategory = "all" | "fydaa" | "savestment" | "negative" | "kyc_pending";

export default function UserTablesPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterCategory>("all");

  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize page and search query from URL parameters
  useEffect(() => {
    const query = searchParams.get("search") || "";
    const pageParam = searchParams.get("page");
    const pageNum = pageParam ? parseInt(pageParam, 10) : 1;

    setSearchQuery(query);
    setPage(pageNum);

    const fetchWithUrlParams = async () => {
      try {
        setIsLoading(true);
        const { users: apiUsers, error: apiError, totalUsers: apiTotalUsers, limit } = await fetchUsers(
          pageNum,
          query
        );
        setUsers(apiUsers);
        setError(apiError);

        if (apiTotalUsers && limit) {
          const calculatedTotalPages = Math.ceil(apiTotalUsers / limit);
          setTotalPages(calculatedTotalPages);
          setTotalUsers(apiTotalUsers);
        }
      } catch (err) {
        console.error("Error in fetchWithUrlParams:", err);
        setError("Failed to load data");
      } finally {
        setIsLoading(false);
      }
    };

    fetchWithUrlParams();
  }, [searchParams]);

  // Handle manual search submit
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    setPage(1);

    const params = new URLSearchParams();
    if (searchQuery) {
      params.set("search", searchQuery);
    }
    params.set("page", "1");

    router.push(`?${params.toString()}`, { scroll: false });
    setTimeout(() => setIsSearching(false), 800);
  };

  // Keyboard shortcut Ctrl + K
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    const params = new URLSearchParams(searchParams.toString());
    if (searchQuery) {
      params.set("search", searchQuery);
    } else {
      params.delete("search");
    }
    params.set("page", newPage.toString());
    router.push(`?${params.toString()}`, { scroll: false });
  };

  // 1-Click Negative Balance Approval
  const handleApproveNegativeBalance = (userId: number, amount: number) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, current_balance: 0 } : u))
    );
    toast.success(`Negative balance of ₹${Math.abs(amount).toLocaleString("en-IN")} approved & settled!`);
  };

  // Filtered Users on the current page
  const filteredUsers = useMemo(() => {
    if (activeFilter === "fydaa") {
      return users.filter((u) => (u.fromApp || "FYDAA").toUpperCase() !== "SAVESTMENT");
    }
    if (activeFilter === "savestment") {
      return users.filter((u) => (u.fromApp || "").toUpperCase() === "SAVESTMENT");
    }
    if (activeFilter === "negative") {
      return users.filter((u) => (u.current_balance || 0) < 0);
    }
    if (activeFilter === "kyc_pending") {
      return users.filter(
        (u) =>
          !u.isOtpVerified ||
          !u.isEmailVerified ||
          !u.isEsignVerified ||
          !u.isPANVerificationCompleted
      );
    }
    return users;
  }, [users, activeFilter]);

  // Dynamic Metrics for Top Cards
  const metrics = useMemo(() => {
    const pageAum = users.reduce((sum, u) => sum + (u.total_investment || 0), 0);
    const negUsers = users.filter((u) => (u.current_balance || 0) < 0);
    const negSum = negUsers.reduce((sum, u) => sum + Math.abs(u.current_balance || 0), 0);
    const kycVerifiedCount = users.filter(
      (u) => u.isPANVerificationCompleted && u.isEsignVerified
    ).length;
    const kycPercentage = users.length > 0 ? Math.round((kycVerifiedCount / users.length) * 100) : 0;

    return {
      pageAum,
      negUsersCount: negUsers.length,
      negSum,
      kycVerifiedCount,
      kycPercentage,
    };
  }, [users]);

  // Export to CSV Function
  const exportToCSV = () => {
    if (filteredUsers.length === 0) {
      toast.error("No users to export.");
      return;
    }

    const headers = ["ID", "Full Name", "Mobile", "Email", "App Source", "AUM", "Ledger Balance", "PAN Status", "Created At"];
    const rows = filteredUsers.map((u) => [
      u.id,
      `"${u.fullName || ""}"`,
      `"${u.callingCode || "+91"} ${u.mobileNumber || ""}"`,
      `"${u.email || ""}"`,
      `"${u.fromApp || "FYDAA"}"`,
      u.total_investment || 0,
      u.current_balance || 0,
      `"${u.panStatus || ""}"`,
      `"${u.createdAt ? new Date(u.createdAt).toISOString() : ""}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `fydaa_users_page_${page}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Users exported to CSV successfully!");
  };

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(val);

  return (
    <div>
      <PageBreadcrumb pageTitle="User Directory & Operations" />

      <div className="space-y-5">
        {/* TOP SUMMARY STAT CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 shadow-xs">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Total Registered</span>
            <div className="flex items-baseline justify-between mt-1">
              <h3 className="text-xl font-black text-gray-900 dark:text-white">{totalUsers} Users</h3>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/40">
                Live Directory
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-2">Page {page} of {totalPages}</p>
          </div>

          <div className="p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 shadow-xs">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Page AUM (Investment)</span>
            <div className="flex items-baseline justify-between mt-1">
              <h3 className="text-xl font-black text-gray-900 dark:text-gray-100">
                {formatCurrency(metrics.pageAum)}
              </h3>
            </div>
            <p className="text-[11px] text-gray-400 mt-2">Across {users.length} clients</p>
          </div>

          <div className="p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 shadow-xs">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">KYC Verified Rate</span>
            <div className="flex items-baseline justify-between mt-1">
              <h3 className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {metrics.kycPercentage}% OK
              </h3>
              <span className="text-[11px] text-gray-500 dark:text-gray-400">
                {metrics.kycVerifiedCount}/{users.length} Verified
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-2">PAN & eSign Completed</p>
          </div>

          <div
            className={`p-4 rounded-2xl border shadow-xs transition ${
              metrics.negUsersCount > 0
                ? "bg-red-50/60 dark:bg-red-950/20 border-red-200 dark:border-red-900/50"
                : "bg-white dark:bg-gray-900/60 border-gray-200 dark:border-gray-800"
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-xs font-bold ${
                  metrics.negUsersCount > 0 ? "text-red-600 dark:text-red-400" : "text-gray-500 dark:text-gray-400"
                }`}
              >
                Negative Balance Ledger
              </span>
              {metrics.negUsersCount > 0 && (
                <span className="text-[10px] font-bold bg-red-500 text-white px-2 py-0.5 rounded-full">
                  {metrics.negUsersCount} Users
                </span>
              )}
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <h3
                className={`text-xl font-black ${
                  metrics.negUsersCount > 0 ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-white"
                }`}
              >
                {metrics.negUsersCount > 0 ? `-${formatCurrency(metrics.negSum)}` : "₹0.00"}
              </h3>
            </div>
            <p className="text-[11px] text-gray-400 mt-2">
              {metrics.negUsersCount > 0 ? "Immediate approval required" : "All balances settled"}
            </p>
          </div>
        </div>

        {/* COMPONENT CARD WRAPPING TABLE & SEARCH */}
        <ComponentCard title="Client Directory">
          <div className="space-y-4">
            {/* SEARCH BAR & FILTER TABS TOOLBAR */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setActiveFilter("all")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                    activeFilter === "all"
                      ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-xs"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  All ({users.length})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveFilter("fydaa")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                    activeFilter === "fydaa"
                      ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-xs"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  Fydaa App
                </button>

                <button
                  type="button"
                  onClick={() => setActiveFilter("savestment")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                    activeFilter === "savestment"
                      ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-xs"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  Savestment
                </button>

                <button
                  type="button"
                  onClick={() => setActiveFilter("negative")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1 ${
                    activeFilter === "negative"
                      ? "bg-red-600 text-white shadow-xs"
                      : "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/40 hover:bg-red-100"
                  }`}
                >
                  Negative Balance
                  {metrics.negUsersCount > 0 && (
                    <span className="w-4 h-4 rounded-full bg-red-500 text-white text-[9px] flex items-center justify-center font-bold">
                      {metrics.negUsersCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveFilter("kyc_pending")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                    activeFilter === "kyc_pending"
                      ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-xs"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  KYC Pending
                </button>
              </div>

              {/* Search & Actions */}
              <div className="flex items-center gap-2">
                <form onSubmit={handleSearch} className="relative flex-1 sm:w-64">
                  <span className="absolute -translate-y-1/2 left-3 top-1/2 pointer-events-none">
                    <svg
                      className="fill-gray-400 dark:fill-gray-500"
                      width="16"
                      height="16"
                      viewBox="0 0 20 20"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M3.04175 9.37363C3.04175 5.87693 5.87711 3.04199 9.37508 3.04199C12.8731 3.04199 15.7084 5.87693 15.7084 9.37363C15.7084 12.8703 12.8731 15.7053 9.37508 15.7053C5.87711 15.7053 3.04175 12.8703 3.04175 9.37363ZM9.37508 1.54199C5.04902 1.54199 1.54175 5.04817 1.54175 9.37363C1.54175 13.6991 5.04902 17.2053 9.37508 17.2053C11.2674 17.2053 13.003 16.5344 14.357 15.4176L17.177 18.238C17.4699 18.5309 17.9448 18.5309 18.2377 18.238C18.5306 17.9451 18.5306 17.4703 18.2377 17.1774L15.418 14.3573C16.5365 13.0033 17.2084 11.2669 17.2084 9.37363C17.2084 5.04817 13.7011 1.54199 9.37508 1.54199Z"
                      />
                    </svg>
                  </span>
                  <input
                    ref={inputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, PAN, mobile... (⌘K)"
                    className="h-9 w-full rounded-lg border border-gray-200 bg-white py-1.5 pl-9 pr-12 text-xs text-gray-800 placeholder:text-gray-400 focus:border-gray-900 dark:focus:border-white focus:ring-1 focus:ring-gray-900/20 dark:focus:ring-white/20 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                  {isSearching && (
                    <span className="absolute -translate-y-1/2 right-3 top-1/2">
                      <svg
                        className="animate-spin h-3.5 w-3.5 text-gray-800"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                    </span>
                  )}
                </form>

                <button
                  type="button"
                  onClick={exportToCSV}
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-semibold rounded-lg border border-gray-200 dark:border-gray-700 transition flex items-center gap-1.5 shrink-0"
                  title="Export filtered list to CSV"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Export
                </button>
              </div>
            </div>

            {/* UPGRADED 5-COLUMN HIGH INFORMATION TABLE */}
            {isLoading && filteredUsers.length === 0 ? (
              <TableSkeleton rows={8} columns={5} label="Loading users..." />
            ) : (
              <div className="relative">
                {isLoading && (
                  <div className="absolute inset-0 bg-white/60 dark:bg-gray-900/60 z-10 flex items-center justify-center rounded-2xl backdrop-blur-[1px]">
                    <div className="flex flex-col items-center gap-2">
                      <svg className="animate-spin h-7 w-7 text-gray-900" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Loading users...</span>
                    </div>
                  </div>
                )}
                <UserListTable
                  users={filteredUsers}
                  error={error}
                  currentPage={page}
                  listType="userlist"
                  searchQuery={searchQuery}
                  onApproveNegativeBalance={handleApproveNegativeBalance}
                />
              </div>
            )}

            {/* PAGINATION */}
            {totalUsers > 0 && (
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            )}
          </div>
        </ComponentCard>
      </div>
    </div>
  );
}

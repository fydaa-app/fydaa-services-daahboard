"use client";

import React, { useState, useEffect } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import UserTab, { Transaction } from "@/components/user-detail/UserTab";
import Cookies from "js-cookie";
import { useRouter, useSearchParams } from "next/navigation";

// Detailed interfaces matching the API response

interface Goal {
  id: number;
  name: string;
  termId: number;
  feePricing: string;
  tenureMin: number;
  tenureMax: number;
  goalAmountMin: string;
  goalAmountMax: string;
  brandName: string | null;
  discount: string;
  imageUrl: string;
  recommendationUrl: string | null;
  iconUrl: string | null;
  pendingUrl: string;
  description: string;
  items: Array<{
    image: string;
    title: string;
    description: string;
  }>;
  suggestion: string | null;
  recommendations: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

interface SipDetails {
  id: number;
  userId: number;
  portfolioId: number;
  goalId: number;
  feePricing: number;
  planId: number | null;
  sipTenure: number;
  sipName: string;
  userSipName: string | null;
  sipAmount: number;
  goalAmount: number;
  autoRenewDate: string;
  startDate: string;
  sipDate: string;
  endDate: string;
  status: string;
  paymentStatus: number;
  isRegister: boolean;
  isProgress: boolean;
  isAllocation: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

interface Address {
  addressLine1: string;
  addressLine2: string;
}

interface UserGoal {
  sipAmount: number;
  goalAmount: number;
  timePeriod: number;
  interestRate: number;
}

interface UserDetails {
  id: number;
  firstName: string;
  lastName: string;
  referredBy: string | null;
  referralCode: string;
  deeplink: string | null;
  callingCode: string;
  mobileNumber: string;
  email: string;
  panStatus: string;
  total_investment: number;
  current_balance: number;
  userRole: string;
  country: string;
  state: string;
  city: string;
  pincode: string;
  gender: string;
  dob: string;
  address: Address;
  userGoal: UserGoal;
  subscription_date: string;
  main_subscription_status: number;
  fromApp: string;
  old_user?: number;
}

interface ReferralDetails {
  firstName: string;
  lastName: string;
  callingCode: string;
  mobileNumber: string;
}

interface UserSubscription {
  plan_id: number;
  plan_name: string;
}

interface UserTransaction {
  transactionId: string;
  orderType: string;
  portfolioId: number;
  totalAmount: number;
  totalTradeQty: string | number;
  createdAt: string;
  orderStatus?: string;
  status?: string;
  tradeStatus?: string;
  stockStatus?: string;
  details?: unknown[];
  [key: string]: unknown;
}

interface StockDetails {
  portfolioName: string;
  portfolioId: number;
  stockName: string;
  capType: string;
  stockType: string;
  sector: number;
  ticker: string;
  ltp: string;
  balanceQty: number;
  totalQty: number;
  averagePrice: number;
  unrealizedReturn: number;
  realizedReturn: number;
  totalProfit: number;
  investedValue: number;
  currentValue: number;
  stockId: number;
}

interface PortfolioDetail {
  portfolioId: number;
  portfolioName: string;
  currentValue: number;
  unrealizedReturn: number;
  realizedReturn: number;
  totalProfit: number;
  stocks: StockDetails[];
  totalInvestedValue: number;
}

// Mutual Fund Interfaces
interface MutualFundStock {
  portfolioName: string;
  portfolioId: number | null;
  sipId?: number | null;
  lumpsumId?: number | null;
  stockName: string;
  capType: string;
  stockType: string;
  sector: number;
  ticker: string;
  ltp: string | number;
  balanceQty: number;
  totalQty: number;
  averagePrice: number;
  unrealizedReturn: number;
  realizedReturn: number;
  totalProfit: number;
  investedValue: number;
  currentValue: number;
  stockId: number;
  origin?: "finprim" | "manual";
  transactable?: boolean;
  source?: string;
  folioNumber?: string;
  arnCode?: string;
  asOn?: string | null;
  nav?: number;
  goalId?: number | null;
  goalName?: string | null;
}

interface MutualFundDetail {
  portfolioId: number | null;
  portfolioName: string;
  sipId?: number | null;
  lumpsumId?: number | null;
  currentValue: number;
  unrealizedReturn: number;
  realizedReturn: number;
  totalProfit: number;
  mutualFunds: MutualFundStock[];
  goal: Goal[];
  sip: SipDetails[];
  lumpsum?: unknown[];
}

interface StockOrder {
  stockId: number;
  buyQuantity: string;
  sellQuantity: string;
  quantityDifference: string;
  totalValue: number;
  avgValue: number;
  netValue: number;
  "stock.stockName": string;
  "stock.ticker": string;
}

interface Advisor {
  id: number;
  name: string;
  email: string;
  mobile: string;
  age: number;
  experienceInYears: number;
  description: string;
  photo: string;
  attachment1: string;
  attachment2: string;
}

interface RelationshipManager {
  id: number;
  name: string;
  email: string;
  mobileNumber: string;
  description: string;
  type: string;
  photo: string | null;
}

interface MutualFundTransaction {
  transactionId: string;
  userId: number;
  userInfo: {
    firstName: string;
    lastName: string;
    email: string | null;
  };
  sipId: number;
  totalOrders: number;
  successfulOrders: number;
  failedOrders: number;
  submittedOrders: number;
  totalAmount: number;
  processedAmount: number;
  status: string;
  createdAt: string;
  orders: Array<{
    id: number;
    scheme: string;
    schemeName: string;
    state: string;
    amount: number;
    processed_amount: number;
    failure_code: string | null;
    last_error: string | null;
  }>;
}

interface UserData {
  userDetails: UserDetails;
  userSubscriptionDetails: UserSubscription[];
  userTransactionDetails: UserTransaction[];
  portfolioDetails: PortfolioDetail[];
  mutualFundDetails: MutualFundDetail[];
  stockOrders: StockOrder[];
  xirr: Record<string, unknown>;
  referralDetails: ReferralDetails;
  advisor: Advisor;
  relationshipManager: RelationshipManager;
  transactionsMF?: MutualFundTransaction[];
}

interface PageProps {
  params: Promise<{ userId: string }>;
}

export default function UserDetails({ params }: PageProps) {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const resolvedParams = await params;
        const { userId } = resolvedParams;

        const authToken =
          document.cookie
            .split("; ")
            .find((row) => row.startsWith("authToken="))
            ?.split("=")[1] || "";

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_CRM_API_URL}${process.env.NEXT_PUBLIC_USER_DETAILS_ENDPOINT}/${userId}`,
          {
            headers: {
              Authorization: `Bearer ${authToken}`,
            },
          }
        );

        if (response.status === 401) {
          Cookies.remove("authToken");
          window.location.href = "/signin";
        }

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data: UserData = await response.json();

        console.log("Fetched user data:", data);

        // Transform the fetched data to match the expected structure
        const transformedData = {
          ...data,
          userTransactionDetails: data.userTransactionDetails.map((transaction) => ({
            ...transaction,
            orderType: transaction.orderType === "BUY" || transaction.orderType === "SELL"
              ? transaction.orderType
              : "BUY",
          })),
          // Ensure mutualFundDetails exists, default to empty array if not present
          mutualFundDetails: data.mutualFundDetails || [],
        };

        setUserData(transformedData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch user data");
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [params]);

  const handleBackToList = () => {
    const returnPage = searchParams.get('returnPage') || '1';
    const listType = searchParams.get('listType') || 'userlist';
    const searchQuery = searchParams.get('search') || '';

    let returnUrl = '';
    const queryParams = new URLSearchParams();
    queryParams.set('page', returnPage);
    if (searchQuery) {
      queryParams.set('search', searchQuery);
    }

    if (listType === 'fydaa') {
      returnUrl = `/fydaauserlist?${queryParams.toString()}`;
    } else if (listType === 'savestment') {
      returnUrl = `/savestmentuserlist?${queryParams.toString()}`;
    } else if (listType === 'mapped') {
      returnUrl = `/mappeduserlist?${queryParams.toString()}`;
    } else if (listType === 'Unmapped') {
      returnUrl = `/unmappeduserlist?${queryParams.toString()}`;
    } else if (listType === 'external') {
      returnUrl = `/externaluserlist?${queryParams.toString()}`;
    } else {
      returnUrl = `/userlist?${queryParams.toString()}`;
    }

    router.push(returnUrl);
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <PageBreadcrumb pageTitle="User Profile" />
        <div className="h-9 w-40 rounded-xl bg-gray-200 dark:bg-gray-800" />
        {/* Hero Skeleton */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-gray-200 dark:bg-gray-800" />
              <div className="space-y-2.5">
                <div className="h-6 w-48 rounded-lg bg-gray-200 dark:bg-gray-800" />
                <div className="h-4 w-64 rounded-lg bg-gray-200 dark:bg-gray-800" />
                <div className="flex gap-2">
                  <div className="h-6 w-20 rounded-full bg-gray-200 dark:bg-gray-800" />
                  <div className="h-6 w-24 rounded-full bg-gray-200 dark:bg-gray-800" />
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="h-10 w-28 rounded-xl bg-gray-200 dark:bg-gray-800" />
              <div className="h-10 w-32 rounded-xl bg-gray-200 dark:bg-gray-800" />
            </div>
          </div>
        </div>
        {/* KPI Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5" />
          ))}
        </div>
        {/* Main Grid Skeleton */}
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 xl:col-span-4 h-96 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900" />
          <div className="col-span-12 xl:col-span-8 h-96 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageBreadcrumb pageTitle="User Profile" />
        <div className="rounded-2xl border border-red-200 dark:border-red-900/40 bg-white dark:bg-gray-900 p-8 text-center max-w-lg mx-auto mt-10 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
            Unable to load user profile
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{error}</p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={handleBackToList}
              className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Back to User List
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-black text-white dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-sm font-medium transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="space-y-6">
        <PageBreadcrumb pageTitle="User Profile" />
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-10 text-center max-w-lg mx-auto mt-10">
          <p className="text-gray-600 dark:text-gray-400 mb-4">No user data found</p>
          <button
            onClick={handleBackToList}
            className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-black text-white dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-sm font-medium transition-colors"
          >
            Back to User List
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageBreadcrumb pageTitle="User Profile" />

      {/* Top Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={handleBackToList}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 shadow-xs transition-all"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 text-gray-500"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
          Back to User List
        </button>

        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <span className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 font-mono font-semibold text-gray-700 dark:text-gray-300">
            ID #{userData.userDetails.id}
          </span>
          {userData.userDetails.fromApp && (
            <span className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-200 font-medium capitalize">
              {userData.userDetails.fromApp}
            </span>
          )}
        </div>
      </div>

      {/* Main Profile Dashboard */}
      <UserTab
        userDetails={userData.userDetails}
        portfolioDetails={userData.portfolioDetails}
        mutualFundDetails={userData.mutualFundDetails}
        transactions={userData.userTransactionDetails as Transaction[]}
        subscriptions={userData.userSubscriptionDetails}
        stockOrders={userData.stockOrders}
        referralDetails={userData.referralDetails}
        advisor={userData.advisor}
        relationshipManager={userData.relationshipManager}
        transactionsMF={userData.transactionsMF}
        onDeactivateSuccess={handleBackToList}
      />
    </div>
  );
}
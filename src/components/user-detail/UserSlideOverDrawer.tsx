"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Cookies from "js-cookie";
import { toast } from "react-hot-toast";
import { CloseIcon } from "@/icons";

interface PortfolioHoldings {
  portfolioName?: string;
  totalInvestedValue?: number;
  currentValue?: number;
  unrealizedReturn?: number;
}

interface CRMDetails {
  portfolioDetails?: PortfolioHoldings[];
  relationshipManager?: { name?: string };
}

export interface DrawerUser {
  id: number;
  fullName: string;
  firstName?: string;
  lastName?: string;
  callingCode?: string;
  mobileNumber: string;
  email: string;
  isOtpVerified?: boolean;
  isEmailVerified?: boolean;
  isEsignVerified?: boolean;
  isPANVerificationCompleted?: boolean;
  isPersonalDetailCompleted?: boolean;
  total_investment?: number;
  current_balance?: number;
  createdAt?: string;
  panStatus?: string;
  fromApp?: string;
  referralCode?: string;
  advisorName?: string;
  relationshipManagerName?: string;
  referredByName?: string;
}

interface UserSlideOverDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: DrawerUser | null;
  onApproveBalance?: (userId: number, amount: number) => void;
}

export const UserSlideOverDrawer: React.FC<UserSlideOverDrawerProps> = ({
  isOpen,
  onClose,
  user,
  onApproveBalance,
}) => {
  const [details, setDetails] = useState<CRMDetails | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !user?.id) {
      setDetails(null);
      return;
    }

    const fetchDetailedUserData = async () => {
      try {
        setLoading(true);
        const authToken = Cookies.get("authToken") || "";
        const crmUrl = process.env.NEXT_PUBLIC_CRM_API_URL || "https://crm-prod.fydaa.com";
        const endpoint = process.env.NEXT_PUBLIC_USER_DETAILS_ENDPOINT || "/referrals/view-user";

        const res = await fetch(`${crmUrl}${endpoint}/${user.id}`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        if (res.ok) {
          const data = await res.json();
          setDetails(data);
        }
      } catch (err) {
        console.error("Failed to load user detailed CRM data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDetailedUserData();
  }, [isOpen, user?.id]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !user) return null;

  const formatCurrency = (val: number | undefined) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val || 0);

  const isNegative = (user.current_balance || 0) < 0;

  const handleWhatsApp = () => {
    const cleanPhone = (user.mobileNumber || "").replace(/[^0-9]/g, "");
    const code = (user.callingCode || "91").replace(/[^0-9]/g, "");
    const text = encodeURIComponent(
      `Hello ${user.fullName || "User"}, this is from Fydaa Advisory Support regarding your account verification and portfolio updates.`
    );
    window.open(`https://wa.me/${code}${cleanPhone}?text=${text}`, "_blank");
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  const portfolios = details?.portfolioDetails || [];

  return (
    <div className="fixed inset-0 z-[100000] overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-fadeIn"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 p-6 flex flex-col justify-between overflow-y-auto shadow-2xl transition-all">
          {/* Header */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-gray-900 to-purple-600 text-white font-black flex items-center justify-center text-base shadow-md shadow-gray-900/15">
                  {user.fullName
                    ?.split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("") || "U"}
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    {user.fullName || "User Details"}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      ID: #{user.id}
                    </span>
                    <span className="text-gray-300 dark:text-gray-600">•</span>
                    <span className="px-2 py-0.2 rounded text-[10px] font-bold bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40">
                      {user.fromApp || "FYDAA"}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-lg bg-gray-100 dark:bg-gray-800 transition"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-gray-50 dark:bg-gray-800/60 p-3 rounded-xl border border-gray-200/70 dark:border-gray-700/60">
                <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold block uppercase tracking-wider">
                  Invested AUM
                </span>
                <span className="text-xs font-black text-gray-900 dark:text-white mt-1 block">
                  {formatCurrency(user.total_investment)}
                </span>
              </div>
              <div
                className={`p-3 rounded-xl border ${
                  isNegative
                    ? "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/50"
                    : "bg-gray-50 dark:bg-gray-800/60 border-gray-200/70 dark:border-gray-700/60"
                }`}
              >
                <span
                  className={`text-[10px] font-bold block uppercase tracking-wider ${
                    isNegative ? "text-red-600 dark:text-red-400" : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  Ledger Balance
                </span>
                <span
                  className={`text-xs font-black mt-1 block ${
                    isNegative ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-white"
                  }`}
                >
                  {formatCurrency(user.current_balance)}
                </span>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800/60 p-3 rounded-xl border border-gray-200/70 dark:border-gray-700/60">
                <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold block uppercase tracking-wider">
                  KYC Status
                </span>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1 block truncate">
                  {user.panStatus || "Verified"}
                </span>
              </div>
            </div>

            {/* Contact Details with Copy */}
            <div className="bg-gray-50 dark:bg-gray-800/40 p-3.5 rounded-xl border border-gray-200/70 dark:border-gray-700/60 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">Mobile Phone:</span>
                <button
                  onClick={() =>
                    handleCopy(`${user.callingCode || "+91"} ${user.mobileNumber}`, "Mobile")
                  }
                  className="font-medium text-gray-800 dark:text-gray-200 hover:text-gray-900 flex items-center gap-1"
                >
                  {user.callingCode || "+91"} {user.mobileNumber}
                  <span className="text-[10px] text-gray-400">📋</span>
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">Email Address:</span>
                <button
                  onClick={() => handleCopy(user.email, "Email")}
                  className="font-medium text-gray-800 dark:text-gray-200 hover:text-gray-900 truncate max-w-[200px]"
                >
                  {user.email}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">Referral Code:</span>
                <span className="font-mono text-gray-700 dark:text-gray-300">
                  {user.referralCode || "DIRECT"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">Relationship Manager:</span>
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  {user.relationshipManagerName || details?.relationshipManager?.name || "Unassigned"}
                </span>
              </div>
            </div>

            {/* KYC & Identity Checklist */}
            <div className="bg-gray-50 dark:bg-gray-800/40 p-3.5 rounded-xl border border-gray-200/70 dark:border-gray-700/60 space-y-2.5">
              <h4 className="font-bold text-gray-800 dark:text-gray-200 text-xs">
                Verification & Identity Checklist
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-semibold">
                    PAN VERIFICATION
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      user.isPANVerificationCompleted
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-500"
                    }`}
                  >
                    {user.isPANVerificationCompleted ? "✓ Verified" : "Pending"}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-semibold">
                    AADHAAR ESIGN
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      user.isEsignVerified
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-500"
                    }`}
                  >
                    {user.isEsignVerified ? "✓ Completed" : "Pending"}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-semibold">
                    MOBILE OTP
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      user.isOtpVerified
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-500"
                    }`}
                  >
                    {user.isOtpVerified ? "✓ Verified" : "Not Verified"}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-semibold">
                    EMAIL CONFIRMATION
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      user.isEmailVerified
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-500"
                    }`}
                  >
                    {user.isEmailVerified ? "✓ Verified" : "Pending"}
                  </span>
                </div>
              </div>
            </div>

            {/* Active Portfolios & Holdings Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-gray-800 dark:text-gray-200 text-xs">
                  Active Portfolios & Subscriptions
                </h4>
                {loading && (
                  <span className="text-[10px] text-gray-400 animate-pulse">Loading holdings...</span>
                )}
              </div>

              {portfolios.length > 0 ? (
                portfolios.slice(0, 3).map((p: PortfolioHoldings, idx: number) => (
                  <div
                    key={idx}
                    className="p-2.5 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200 dark:border-gray-700/60 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-gray-900 dark:text-white block">
                        {p.portfolioName}
                      </span>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        Invested: {formatCurrency(p.totalInvestedValue || p.currentValue)}
                      </span>
                    </div>
                    {p.unrealizedReturn !== undefined && (
                      <span
                        className={`text-xs font-bold ${
                          p.unrealizedReturn >= 0 ? "text-emerald-500" : "text-red-500"
                        }`}
                      >
                        {p.unrealizedReturn >= 0 ? "+" : ""}
                        {Number(p.unrealizedReturn).toFixed(2)}%
                      </span>
                    )}
                  </div>
                ))
              ) : !loading ? (
                <div className="p-3 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-gray-200/70 dark:border-gray-700/60 text-xs text-gray-400 text-center">
                  No active portfolio subscriptions found.
                </div>
              ) : null}
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-5 border-t border-gray-100 dark:border-gray-800 mt-6 space-y-2.5">
            {isNegative && (
              <button
                onClick={() => {
                  onApproveBalance?.(user.id, user.current_balance || 0);
                  toast.success(`Deduction approved for ${user.fullName}`);
                }}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-gray-950 font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5"
              >
                Approve Negative Balance ({formatCurrency(user.current_balance)})
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleWhatsApp}
                className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-1.5"
              >
                <span>💬</span> WhatsApp
              </button>

              <Link
                href={`/user/${user.id}`}
                className="py-2 px-3 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 font-semibold text-xs rounded-xl border border-gray-200 dark:border-gray-700 transition flex items-center justify-center gap-1.5 text-center"
              >
                Full Profile ↗
              </Link>
            </div>

            <button
              onClick={onClose}
              className="w-full py-2 bg-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-300 text-xs font-medium rounded-xl transition"
            >
              Close Drawer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { EyeIcon } from "@/icons";
import { UserSlideOverDrawer } from "@/components/user-detail/UserSlideOverDrawer";

export interface UserItem {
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
  external_balance?: number;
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

export interface UserTableProps {
  users: UserItem[];
  error: string | null;
  currentPage?: number;
  listType?: string;
  searchQuery?: string;
  onApproveNegativeBalance?: (userId: number, amount: number) => void;
}

const formatCurrency = (value: number | undefined): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const getUserStatus = (user: UserItem): string => {
  if (
    user.isOtpVerified &&
    user.isEmailVerified &&
    user.isEsignVerified &&
    user.isPANVerificationCompleted
  ) {
    return "Active";
  }
  return "KYC Pending";
};

const getCompletionPercentage = (user: UserItem): number => {
  const checks = [
    user.isOtpVerified,
    user.isEmailVerified,
    user.isEsignVerified,
    user.isPANVerificationCompleted,
    user.isPersonalDetailCompleted,
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

export default function UserListTable({
  users,
  error,
  currentPage = 1,
  listType = "userlist",
  searchQuery = "",
  onApproveNegativeBalance,
}: UserTableProps) {
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = (user: UserItem) => {
    setSelectedUser(user);
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  if (error) {
    return (
      <div className="p-4 text-red-500 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-xl">
        <p className="font-semibold text-sm">Error loading users: {error}</p>
      </div>
    );
  }

  if (!users || users.length === 0) {
    return (
      <div className="p-12 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900/40 rounded-2xl border border-gray-200 dark:border-gray-800">
        <p className="text-sm font-medium">No users found matching the criteria.</p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900/60 shadow-xs">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full text-left text-xs">
            {/* Table Header */}
            <thead className="bg-gray-50/90 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400 uppercase text-[10px] tracking-wider border-b border-gray-200 dark:border-gray-800">
              <tr>
                <th className="py-3.5 px-4 font-bold">User & Contact</th>
                <th className="py-3.5 px-4 font-bold">App & Advisory</th>
                <th className="py-3.5 px-4 font-bold">KYC Step Matrix</th>
                <th className="py-3.5 px-4 font-bold">
                  {listType === "external" ? "AUM & External Balance" : "AUM & Ledger Balance"}
                </th>
                <th className="py-3.5 px-4 font-bold">Onboarded</th>
                <th className="py-3.5 px-4 font-bold text-right">Quick Management</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
              {users.map((user) => {
                const isNegative = (user.current_balance || 0) < 0;
                const status = getUserStatus(user);
                const completion = getCompletionPercentage(user);
                const appSource = (user.fromApp || "FYDAA").toUpperCase();

                return (
                  <tr
                    key={user.id}
                    className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition group"
                  >
                    {/* 1. User & Contact Card */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          onClick={() => openDrawer(user)}
                          className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 font-black flex items-center justify-center text-xs shrink-0 cursor-pointer shadow-xs group-hover:scale-105 transition"
                        >
                          {user.fullName
                            ?.split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("") || "U"}
                        </div>
                        <div>
                          <button
                            onClick={() => openDrawer(user)}
                            className="font-bold text-gray-900 dark:text-white hover:text-gray-900 dark:hover:text-white text-xs text-left transition"
                          >
                            {user.fullName || `${user.firstName || ""} ${user.lastName || ""}`.trim() || "User"}
                          </button>
                          <span className="block text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {user.callingCode || "+91"} {user.mobileNumber}
                          </span>
                          <span className="block text-[10px] text-gray-400 dark:text-gray-500 truncate max-w-[180px]">
                            {user.email} • ID: #{user.id}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* 2. App Source & Advisory */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${
                          appSource === "SAVESTMENT"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/40"
                            : "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-300 dark:border-purple-800/40"
                        }`}
                      >
                        {appSource}
                      </span>
                      <span className="block text-[11px] text-gray-600 dark:text-gray-400 mt-1">
                        RM: {user.relationshipManagerName || user.advisorName || "Unassigned"}
                      </span>
                      <span className="text-[10px] text-gray-400 dark:text-gray-500 block">
                        Ref: {user.referralCode || user.referredByName || "DIRECT"}
                      </span>
                    </td>

                    {/* 3. KYC Step Matrix */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                            user.isOtpVerified
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/30"
                              : "bg-gray-100 text-gray-500 border-gray-200 dark:bg-gray-800 dark:text-gray-400"
                          }`}
                        >
                          OTP {user.isOtpVerified ? "✓" : "✗"}
                        </span>

                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                            user.isPANVerificationCompleted || user.panStatus === "KYC_SUCCESS"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/30"
                              : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800/30"
                          }`}
                        >
                          PAN {user.isPANVerificationCompleted || user.panStatus === "KYC_SUCCESS" ? "✓" : "Pend"}
                        </span>

                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                            user.isEsignVerified
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/30"
                              : "bg-red-50 text-red-600 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900/30"
                          }`}
                        >
                          eSign {user.isEsignVerified ? "✓" : "Pend"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-1.5">
                        <div className="w-16 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              completion === 100
                                ? "bg-emerald-500"
                                : completion >= 60
                                ? "bg-amber-500"
                                : "bg-red-500"
                            }`}
                            style={{ width: `${completion}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-semibold text-gray-400 dark:text-gray-500">
                          {completion}% Complete
                        </span>
                      </div>
                    </td>

                    {/* 4. AUM & Ledger Balance */}
                    <td className="py-3.5 px-4">
                      <span className="font-black text-gray-900 dark:text-white text-xs block">
                        {formatCurrency(user.total_investment)}
                      </span>
                      {listType === "external" ? (
                        <span className="text-[10px] text-gray-500 dark:text-gray-400 block mt-0.5">
                          External: {formatCurrency(user.external_balance ?? 0)}
                        </span>
                      ) : isNegative ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 px-1.5 py-0.5 rounded mt-1">
                          Ledger: {formatCurrency(user.current_balance)} ⚠️
                        </span>
                      ) : (
                        <span className="text-[10px] text-gray-500 dark:text-gray-400 block mt-0.5">
                          Ledger: {formatCurrency(user.current_balance)}
                        </span>
                      )}
                    </td>

                    {/* 5. Date & Status */}
                    <td className="py-3.5 px-4">
                      <span className="text-xs text-gray-600 dark:text-gray-400 block">
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "-"}
                      </span>
                      <span
                        className={`inline-block text-[10px] font-semibold mt-0.5 ${
                          status === "Active"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-500"
                        }`}
                      >
                        {status}
                      </span>
                    </td>

                    {/* 6. Quick Management Actions */}
                    <td className="py-3.5 px-4 text-right space-x-1.5">
                      <button
                        onClick={() => openDrawer(user)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 transition"
                      >
                        Quick 360°
                      </button>

                      {isNegative && (
                        <button
                          onClick={() =>
                            onApproveNegativeBalance?.(user.id, user.current_balance)
                          }
                          className="px-2.5 py-1 text-xs font-bold rounded-lg bg-amber-500 hover:bg-amber-600 text-gray-950 shadow-xs transition"
                          title="Approve Negative Balance Deduction"
                        >
                          Approve
                        </button>
                      )}

                      <Link
                        href={`/user/${user.id}?returnPage=${currentPage}&listType=${listType}${
                          searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : ""
                        }`}
                        className="inline-flex p-1.5 text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition align-middle"
                        title="View Full Profile"
                      >
                        <EyeIcon className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-Over Drawer */}
      {selectedUser && (
        <UserSlideOverDrawer
          isOpen={isDrawerOpen}
          onClose={closeDrawer}
          user={selectedUser}
          onApproveBalance={onApproveNegativeBalance}
        />
      )}
    </>
  );
}

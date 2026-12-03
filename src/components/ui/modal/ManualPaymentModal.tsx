"use client";

import React, { useState, useEffect } from "react";
import Cookies from "js-cookie";
import { toast } from "react-hot-toast";
import {
  addManualLedgerPayment,
  ManualPaymentPayload,
} from "@/services/paymentSearchDataServiceApi";

interface UserOption {
  id: number;
  fullName: string;
  mobileNumber?: string;
  email?: string;
}

interface ManualPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const PAYMENT_MODES = [
  "NEFT",
  "UPI",
  "IMPS",
  "RTGS",
  "BANK_TRANSFER",
  "CHEQUE",
  "CASH",
  "Receipt",
];

export const ManualPaymentModal: React.FC<ManualPaymentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const todayStr = new Date().toISOString().split("T")[0];

  const [userSearch, setUserSearch] = useState("");
  const [userOptions, setUserOptions] = useState<UserOption[]>([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);
  const [manualUserId, setManualUserId] = useState("");

  const [paymentDate, setPaymentDate] = useState(todayStr);
  const [amount, setAmount] = useState("");
  const [paymentType, setPaymentType] = useState("NEFT");
  const [paymentNo, setPaymentNo] = useState("");
  const [particulars, setParticulars] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const q = userSearch.trim();
    if (q.length < 2) {
      setUserOptions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearchingUsers(true);
        const token = Cookies.get("authToken") || "";
        const url = `${process.env.NEXT_PUBLIC_AUTH_URL}${process.env.NEXT_PUBLIC_KYC_USER_LIST_ENDPOINT}?page=1&limit=8&search=${encodeURIComponent(
          q
        )}`;
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        setUserOptions(Array.isArray(data?.users) ? data.users : []);
      } catch {
        // Silent fail; manual ID fallback remains available
      } finally {
        setIsSearchingUsers(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [userSearch, isOpen]);

  const resetForm = () => {
    setUserSearch("");
    setUserOptions([]);
    setSelectedUser(null);
    setManualUserId("");
    setPaymentDate(todayStr);
    setAmount("");
    setPaymentType("NEFT");
    setPaymentNo("");
    setParticulars("");
    setError(null);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const resolvedUserId = selectedUser?.id || Number(manualUserId);
    if (!resolvedUserId || resolvedUserId <= 0) {
      setError("Please select a user or enter a valid User ID.");
      return;
    }

    const numericAmount = parseFloat(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError("Please enter a valid payment amount greater than 0.");
      return;
    }

    if (!paymentDate) {
      setError("Please select a payment date.");
      return;
    }

    const payload: ManualPaymentPayload = {
      userId: resolvedUserId,
      paymentDate,
      amount: numericAmount,
      paymentType,
      paymentNo: paymentNo.trim() || undefined,
      particulars: particulars.trim() || undefined,
    };

    try {
      setIsSubmitting(true);
      const res = await addManualLedgerPayment(payload);
      toast.success(
        res.message ||
          `Payment added and ledger recalculated${
            res.data ? ` (Closing Balance: ₹${res.data.closingBalance})` : ""
          }`
      );
      resetForm();
      onSuccess();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to add manual payment";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const inputClass =
    "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/70 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 focus:border-gray-900 dark:focus:border-white transition-all";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5";

  return (
    <div className="fixed inset-0 z-99999 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Add Manual Payment
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Inserts payment at selected date and recalculates user ledger from that date.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            aria-label="Close modal"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* User Search / Select */}
          <div className="space-y-2">
            <label className={labelClass}>Search User or Enter User ID *</label>
            {selectedUser ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-gray-900/30 dark:border-white/30 bg-slate-50 dark:bg-gray-800">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                    {selectedUser.fullName} (ID: #{selectedUser.id})
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {selectedUser.mobileNumber || selectedUser.email || "Selected user"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUser(null);
                    setUserSearch("");
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline shrink-0 ml-2"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2 relative">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search by name, mobile, email..."
                    className={inputClass}
                  />
                  {isSearchingUsers && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-gray-400">
                      ...
                    </span>
                  )}
                  {userOptions.length > 0 && (
                    <div className="absolute left-0 right-0 mt-1 max-h-44 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg z-20 divide-y divide-gray-100 dark:divide-gray-800">
                      {userOptions.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setSelectedUser(u);
                            setManualUserId(String(u.id));
                            setUserOptions([]);
                          }}
                          className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors"
                        >
                          <div className="text-xs font-semibold text-gray-900 dark:text-white">
                            {u.fullName} <span className="text-gray-400">#{u.id}</span>
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                            {u.mobileNumber} {u.email ? `• ${u.email}` : ""}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <input
                    type="number"
                    min="1"
                    value={manualUserId}
                    onChange={(e) => setManualUserId(e.target.value)}
                    placeholder="Or User ID"
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Backdated Payment Date */}
            <div>
              <label className={labelClass}>Payment Date *</label>
              <input
                type="date"
                value={paymentDate}
                max={todayStr}
                onChange={(e) => setPaymentDate(e.target.value)}
                className={inputClass}
                required
              />
            </div>

            {/* Amount */}
            <div>
              <label className={labelClass}>Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 15000"
                className={inputClass}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Payment Type */}
            <div>
              <label className={labelClass}>Payment Mode *</label>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value)}
                className={inputClass}
              >
                {PAYMENT_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </div>

            {/* Reference / UTR */}
            <div>
              <label className={labelClass}>Reference / UTR No</label>
              <input
                type="text"
                value={paymentNo}
                onChange={(e) => setPaymentNo(e.target.value)}
                placeholder="e.g. UTR26319004812"
                className={inputClass}
              />
            </div>
          </div>

          {/* Particulars */}
          <div>
            <label className={labelClass}>Particulars / Remarks</label>
            <input
              type="text"
              value={particulars}
              onChange={(e) => setParticulars(e.target.value)}
              placeholder="Manual payment received via NEFT (optional)"
              className={inputClass}
            />
          </div>

          <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 text-[11.5px] text-amber-800 dark:text-amber-200">
            Note: Submitting will insert this credit on <strong>{paymentDate || "selected date"}</strong> and automatically recalculate all subsequent ledger balances for this user.
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-gray-100 dark:border-gray-800">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100 text-sm font-semibold shadow-sm disabled:opacity-50 transition-all"
            >
              {isSubmitting ? "Saving & Resetting Ledger..." : "Submit Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

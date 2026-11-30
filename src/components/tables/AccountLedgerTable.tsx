"use client";
import React, { useState } from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import Cookies from "js-cookie";

interface AccountLedger {
  ledgerId: number;
  userId: number;
  date: string;
  particulars: string;
  paymentType: string;
  paymentNo: string;
  debit: string;
  credit: string;
  balance: string;
  balanceType: string;
  status: string;
  firstName: string | null;
  lastName: string | null;
  mobile: string | null;
}

export interface AccountLedgerTableProps {
  ledgers: AccountLedger[];
  error: string | null;
}

const formatCurrency = (value: string | null): string => {
  if (!value || value === "0" || value === "0.00") return "—";
  const numValue = parseFloat(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numValue || 0);
};

const getStatusBadgeColor = (status: string) => {
  switch (status?.toLowerCase()) {
    case "active":
    case "completed":
    case "success":
      return "success";
    case "pending":
    case "processing":
      return "warning";
    case "failed":
    case "rejected":
    case "cancelled":
      return "error";
    default:
      return "light";
  }
};

const getBalanceTypeColor = (balanceType: string) => {
  switch (balanceType?.toLowerCase()) {
    case "credit":
      return "text-emerald-600 dark:text-emerald-400";
    case "debit":
      return "text-rose-600 dark:text-rose-400";
    default:
      return "text-gray-700 dark:text-gray-300";
  }
};

function DownloadInvoiceButton({
  userId,
  ledgerId,
}: {
  userId: number;
  ledgerId: number;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const url = `${process.env.NEXT_PUBLIC_PAYMENT_API_URL}/subscription/download-ledger-invoice/${userId}/${ledgerId}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${Cookies.get("authToken") || ""}`,
        },
      });

      if (response.status === 401) {
        Cookies.remove("authToken");
        window.location.href = "/signin";
        return;
      }

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.message || "Failed to download invoice");
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `invoice_${userId}_inv_l00${ledgerId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error("Error downloading invoice:", err);
      const errorMessage = err instanceof Error ? err.message : "Download failed";
      setError(errorMessage);
      setTimeout(() => setError(null), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={handleDownload}
        disabled={isLoading}
        title="Download Invoice PDF"
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
          isLoading
            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed dark:bg-gray-800 dark:border-gray-700 dark:text-gray-500"
            : "border-gray-200 dark:border-gray-700 bg-gray-100/80 dark:bg-gray-800 text-gray-900 dark:text-gray-200 hover:bg-gray-900 hover:text-white hover:border-gray-900 dark:border-white dark:hover:bg-gray-900 dark:hover:text-white"
        }`}
      >
        {isLoading ? (
          <>
            <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            PDF...
          </>
        ) : (
          <>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Invoice
          </>
        )}
      </button>

      {error && (
        <span className="text-[11px] text-rose-500 dark:text-rose-400 max-w-[140px] leading-tight text-right">
          {error}
        </span>
      )}
    </div>
  );
}

export default function AccountLedgerTable({
  ledgers,
  error,
}: AccountLedgerTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900 shadow-xs">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[1250px]">
          {error && (
            <div className="p-6 text-center bg-red-50 dark:bg-red-900/10 border-b border-red-100 dark:border-red-900/20">
              <p className="text-red-600 dark:text-red-400 text-sm font-medium">{error}</p>
            </div>
          )}

          {!error && ledgers.length > 0 ? (
            <Table>
              <TableHeader className="bg-slate-50/80 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-800">
                <TableRow>
                  <TableCell
                    isHeader
                    className="px-5 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    User Details
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Date & Ledger ID
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Particulars
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Payment Info
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Debit
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Credit
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Balance
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Status
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3.5 font-semibold text-slate-600 text-end text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Invoice
                  </TableCell>
                </TableRow>
              </TableHeader>

              <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                {ledgers.map((ledger) => {
                  const hasDebit = parseFloat(ledger.debit || "0") > 0;
                  const fullName =
                    ledger.firstName || ledger.lastName
                      ? `${ledger.firstName || ""} ${ledger.lastName || ""}`.trim()
                      : "N/A";
                  const initials =
                    fullName === "N/A"
                      ? "U"
                      : fullName
                          .split(" ")
                          .filter(Boolean)
                          .map((n) => n[0]?.toUpperCase())
                          .slice(0, 2)
                          .join("");

                  return (
                    <TableRow
                      key={ledger.ledgerId}
                      className="hover:bg-slate-50/70 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <TableCell className="px-5 py-4 text-start">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gray-100 to-blue-50 dark:from-gray-900/60 dark:to-blue-950/40 border border-gray-200 dark:border-gray-700 flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-gray-900 dark:text-gray-200">
                              {initials}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/user/${ledger.userId}`}
                              className="block font-semibold text-gray-900 text-sm dark:text-white hover:text-gray-900 dark:hover:text-white transition-colors truncate max-w-[170px]"
                              title={fullName}
                            >
                              {fullName}
                            </Link>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400 text-[11px] font-mono">
                                ID #{ledger.userId}
                              </span>
                              {ledger.mobile && (
                                <span className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                                  {ledger.mobile}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start whitespace-nowrap">
                        <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">
                          {new Date(ledger.date).toLocaleDateString("en-IN", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        <span className="inline-flex items-center px-1.5 py-0.5 mt-0.5 rounded bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400 text-[11px] font-mono">
                          #{ledger.ledgerId}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <span className="text-sm text-gray-700 dark:text-gray-200 line-clamp-2 max-w-[240px]" title={ledger.particulars}>
                          {ledger.particulars || "—"}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">
                          {ledger.paymentType || "—"}
                        </span>
                        {ledger.paymentNo && (
                          <span className="block text-[11px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                            Ref: {ledger.paymentNo}
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <span className="font-mono text-sm font-semibold text-rose-600 dark:text-rose-400">
                          {formatCurrency(ledger.debit)}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <span className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(ledger.credit)}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <span
                          className={`font-mono text-sm font-semibold ${getBalanceTypeColor(
                            ledger.balanceType
                          )}`}
                        >
                          {formatCurrency(ledger.balance)}
                        </span>
                        {ledger.balanceType && (
                          <span className="block text-[11px] text-gray-500 dark:text-gray-400 capitalize mt-0.5">
                            {ledger.balanceType}
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <Badge color={getStatusBadgeColor(ledger.status)}>
                          {ledger.status || "—"}
                        </Badge>
                      </TableCell>

                      <TableCell className="px-5 py-3 text-end">
                        {hasDebit ? (
                          <DownloadInvoiceButton
                            userId={ledger.userId}
                            ledgerId={ledger.ledgerId}
                          />
                        ) : (
                          <span className="text-gray-300 dark:text-gray-600 text-xs">
                            —
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            !error && (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-slate-50/30 dark:bg-gray-800/20">
                <div className="h-14 w-14 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-2xl flex items-center justify-center mb-4">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                  No Account Ledger Entries Found
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
                  Try searching by User ID or Payment Type to view ledger records.
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

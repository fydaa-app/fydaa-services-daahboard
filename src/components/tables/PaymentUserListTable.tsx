"use client";
import React from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";

export interface PaymentUserTableProps {
  paymentUsers: {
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
  }[];
  error: string | null;
}

const formatCurrency = (value: string | number): string => {
  const numValue = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(numValue || 0);
};

const formatDate = (dateString: string): string => {
  if (!dateString) return "—";
  try {
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateString;
  }
};

export default function PaymentUserListTable({
  paymentUsers,
  error,
}: PaymentUserTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900 shadow-xs">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[1050px]">
          {error && (
            <div className="p-6 text-center bg-red-50 dark:bg-red-900/10 border-b border-red-100 dark:border-red-900/20">
              <p className="text-red-600 dark:text-red-400 text-sm font-medium">{error}</p>
            </div>
          )}

          {!error && paymentUsers.length > 0 ? (
            <Table>
              <TableHeader className="bg-slate-50/80 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-800">
                <TableRow>
                  <TableCell
                    isHeader
                    className="px-5 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    User
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Invoice & Date
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Contact
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    State
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Tax (CGST / SGST / IGST)
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Total Amount
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3.5 font-semibold text-slate-600 text-end text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Payment Type
                  </TableCell>
                </TableRow>
              </TableHeader>

              <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                {paymentUsers.map((paymentUser, index) => {
                  const initials = (paymentUser.name || "U")
                    .split(" ")
                    .filter(Boolean)
                    .map((n) => n[0]?.toUpperCase())
                    .slice(0, 2)
                    .join("");

                  return (
                    <TableRow
                      key={`${paymentUser.user}-${paymentUser.invoice_no || "inv"}-${index}`}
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
                              href={`/user/${paymentUser.user}`}
                              className="block font-semibold text-gray-900 text-sm dark:text-white hover:text-gray-900 dark:hover:text-white transition-colors truncate max-w-[180px]"
                              title={paymentUser.name}
                            >
                              {paymentUser.name || "—"}
                            </Link>
                            <span className="inline-flex items-center px-1.5 py-0.5 mt-0.5 rounded bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400 text-[11px] font-mono">
                              ID #{paymentUser.user}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-gray-800 text-slate-800 dark:text-gray-200 font-mono text-xs font-semibold">
                          {paymentUser.invoice_no || "—"}
                        </span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {formatDate(paymentUser.invoice_date)}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <span className="block text-sm font-medium text-gray-800 dark:text-gray-200 font-mono">
                          {paymentUser.mobile_number || "—"}
                        </span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400 truncate max-w-[200px]" title={paymentUser.email}>
                          {paymentUser.email || "—"}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {paymentUser.state || "—"}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                          <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                            C: {formatCurrency(paymentUser.cgst)}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                            S: {formatCurrency(paymentUser.sgst)}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                            I: {formatCurrency(paymentUser.igst)}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/50 font-mono text-sm font-semibold">
                          {formatCurrency(paymentUser.total_amount)}
                        </span>
                      </TableCell>

                      <TableCell className="px-5 py-3 text-end">
                        <Badge
                          color={
                            paymentUser.payment_type === "One Time"
                              ? "info"
                              : "success"
                          }
                        >
                          {paymentUser.payment_type || "—"}
                        </Badge>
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
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.6}
                      d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                  No Payment Records Found
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
                  Try adjusting your search query or date range filters.
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

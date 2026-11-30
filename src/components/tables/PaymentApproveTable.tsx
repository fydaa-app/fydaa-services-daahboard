import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import ConfirmationDialog from "../ui/dialog/ConfirmationDialog";
import ResultDialog from "../ui/dialog/ResultDialog";
import { ApproveAmountModal } from "../ui/modal/ApproveAmountModal";
import Cookies from 'js-cookie';

// Define the Payment interface that matches your API response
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

interface PaymentResult {
  ledgerId: number;
  userId?: number;
  status?: string;
  [key: string]: unknown;
}

interface ResultData {
  success?: PaymentResult[];
  failed?: PaymentResult[];
  message: string;
  status?: string;
  error?: string;
}

export interface PaymentApproveTableProps {
  payments: Payment[];
  error: string | null;
  onRefresh?: () => void;
  onLedgerClick?: (userInfo: { name: string; userId: number; mobile: string }) => void;
}

const formatCurrency = (value: string): string => {
  const numValue = parseFloat(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Math.abs(numValue)); // Use absolute value for display
};

const getBalanceStatus = (balance: string) => {
  const numValue = parseFloat(balance);
  return {
    isNegative: numValue < 0,
    isPositive: numValue > 0,
    isZero: numValue === 0
  };
};

export default function PaymentApproveTable({ payments, error, onRefresh, onLedgerClick }: PaymentApproveTableProps) {
  const [isProcessing, setIsProcessing] = useState<number | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'disapprove' | null>(null);
  
  // Store savestment autopay status for each userId
  const [savestmentAutopayStatus, setSavestmentAutopayStatus] = useState<Map<number, boolean>>(new Map());
  
  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    action: 'approve' | 'disapprove';
    ledgerId?: number;
    paymentName?: string;
  }>({
    isOpen: false,
    action: 'approve'
  });

  // Result dialog state
  const [resultDialog, setResultDialog] = useState<{
    isOpen: boolean;
    result: ResultData | null;
    isSuccess: boolean;
  }>({
    isOpen: false,
    result: null,
    isSuccess: false
  });

  // Approve amount modal (for single payment approve - collect amount to collect)
  const [approveAmountModal, setApproveAmountModal] = useState<{
    isOpen: boolean;
    ledgerId: number;
    fullBalance: number;
    paymentName: string;
  }>({ isOpen: false, ledgerId: 0, fullBalance: 0, paymentName: '' });

  // Function to handle opening ledger details modal for a specific user
  const handleLedgerClick = (payment: Payment) => {
    if (onLedgerClick) {
      onLedgerClick({
        name: `${payment.firstName} ${payment.lastName}`,
        userId: payment.userId,
        mobile: payment.mobile
      });
    }
  };

  // Fetch savestment autopay status for a user
  const fetchSavestmentAutopayStatus = async (userId: number): Promise<boolean> => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_PAYMENT_API_URL;
      const token = Cookies.get('authToken') || '';
      
      const response = await fetch(`${apiUrl}/subscription/savestment-autopay-status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ userId }),
      });

      if (response.ok) {
        const result = await response.json();
        // Response is directly true or false
        return result === true;
      }
      return false;
    } catch (err) {
      console.error(`Error fetching savestment autopay status for user ${userId}:`, err);
      return false;
    }
  };

  // Calculate emandate amount based on autopay status and emandate_status
  const getEmandateAmount = (payment: Payment): number => {
    const hasSavestmentAutopay = savestmentAutopayStatus.get(payment.userId) || false;
    const isEmandateActive = payment.emandate_status === 1;

    if (hasSavestmentAutopay && isEmandateActive) {
      return 15000;
    } else if (isEmandateActive) {
      return 100000;
    } else {
      return 0;
    }
  };

  // Fetch savestment autopay status for all payments when they change
  useEffect(() => {
    const fetchAllStatuses = async () => {
      const uniqueUserIds = [...new Set(payments.map(p => p.userId))];
      const statusMap = new Map<number, boolean>();

      await Promise.all(
        uniqueUserIds.map(async (userId) => {
          const status = await fetchSavestmentAutopayStatus(userId);
          statusMap.set(userId, status);
        })
      );

      setSavestmentAutopayStatus(statusMap);
    };

    if (payments.length > 0) {
      fetchAllStatuses();
    }
  }, [payments]);

  const handlePaymentAction = (ledgerId: number, action: 'approve' | 'disapprove') => {
    const payment = payments.find(p => Number(p.ledgerId) === Number(ledgerId));
    const paymentName = payment ? `${payment.firstName} ${payment.lastName}` : 'Unknown User';

    if (action === 'approve') {
      const fullBalance = payment ? Math.abs(parseFloat(String(payment.balance))) : 0;
      setApproveAmountModal({
        isOpen: true,
        ledgerId,
        fullBalance,
        paymentName
      });
      return;
    }

    setConfirmDialog({
      isOpen: true,
      action: 'disapprove',
      ledgerId,
      paymentName
    });
  };

  const executePaymentAction = async (ledgerId: number, action: 'approve' | 'disapprove', amount?: number[]) => {
    setIsProcessing(ledgerId);
    setActionType(action);
    
    try {
      const apiUrl = process.env.NEXT_PUBLIC_PAYMENT_API_URL;
      const token = Cookies.get('authToken') || '';
      
      const payload: { ledgerIds: number[]; status: boolean; amount?: number[] } = {
        ledgerIds: [ledgerId],
        status: action === 'approve',
      };
      
      if (action === 'approve' && amount && Array.isArray(amount) && amount.length > 0) {
        payload.amount = amount;
      }

      const response = await fetch(`${apiUrl}/subscription/approve-payment`, {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        Cookies.remove('authToken'); 
        window.location.href = "/signin";
        return;        
      }

      if (!response.ok) {
        throw new Error(`Failed to ${action} payment`);
      }

      const result = await response.json();
      
      // Check if there are any failures - if so, treat as error
      const hasFailures = result.failed && result.failed.length > 0;
      
      if (hasFailures) {
        // Show error dialog for any failures
        setResultDialog({
          isOpen: true,
          result: {
            status: 'error',
            message: result.message || `Failed to process ${result.failed.length} payment(s)`,
            error: `${result.failed.length} payment(s) failed to process. Please try again or contact support.`
          },
          isSuccess: false
        });
      } else {
        // Show success dialog only if everything succeeded
        setResultDialog({
          isOpen: true,
          result: result,
          isSuccess: true
        });
      }
      
      onRefresh?.();
    } catch (err) {
      console.error(`Error ${action}ing payment:`, err);
      
      // Show error result dialog
      setResultDialog({
        isOpen: true,
        result: {
          status: 'error',
          message: `Failed to process payment: ${err instanceof Error ? err.message : 'Unknown error'}`,
          error: err instanceof Error ? err.stack : String(err)
        },
        isSuccess: false
      });
    } finally {
      setIsProcessing(null);
      setActionType(null);
    }
  };

  const handleApproveAmountConfirm = (amount: number) => {
    executePaymentAction(approveAmountModal.ledgerId, 'approve', [amount]);
    setApproveAmountModal(prev => ({ ...prev, isOpen: false }));
  };

  // Handle confirmation dialog actions
  const handleConfirmAction = () => {
    if (confirmDialog.ledgerId) {
      executePaymentAction(confirmDialog.ledgerId, confirmDialog.action);
    }
    setConfirmDialog({ ...confirmDialog, isOpen: false });
  };

  const handleCancelAction = () => {
    setConfirmDialog({ ...confirmDialog, isOpen: false });
  };

  const handleResultDialogClose = () => {
    setResultDialog({ ...resultDialog, isOpen: false });
  };

  // Generate dialog content
  const getDialogContent = () => {
    const action = confirmDialog.action;
    const actionText = action === 'approve' ? 'approve' : 'disapprove';
    
    return {
      title: `${action === 'approve' ? 'Approve' : 'Disapprove'} Payment`,
      message: `Are you sure you want to ${actionText} the payment for ${confirmDialog.paymentName}? This action cannot be undone.`,
      confirmText: action === 'approve' ? 'Approve Payment' : 'Disapprove Payment',
      variant: action === 'approve' ? 'info' as const : 'danger' as const
    };
  };

  const dialogContent = getDialogContent();

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900 shadow-xs">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[1150px]">
          {error && (
            <div className="p-6 text-center bg-red-50 dark:bg-red-900/10 border-b border-red-100 dark:border-red-900/20">
              <p className="text-red-600 dark:text-red-400 text-sm font-medium">{error}</p>
            </div>
          )}
          {!error && payments.length > 0 ? (
            <Table>
              <TableHeader className="bg-slate-50/80 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-800">
                <TableRow>
                  <TableCell isHeader className="px-5 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    User Details
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Balance
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Emandate
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Limit
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Date & Ledger
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Remark
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3.5 font-semibold text-slate-600 text-end text-xs uppercase tracking-wider dark:text-gray-400">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                {payments.map((payment) => {
                  const balanceStatus = getBalanceStatus(payment.balance);
                  const fullName = `${payment.firstName || ""} ${payment.lastName || ""}`.trim() || "Unknown User";
                  const initials = fullName
                    .split(" ")
                    .filter(Boolean)
                    .map((n) => n[0]?.toUpperCase())
                    .slice(0, 2)
                    .join("");

                  return (
                    <TableRow
                      key={payment.ledgerId}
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
                              href={`/user/${payment.userId}`}
                              className="block font-semibold text-gray-900 text-sm dark:text-white hover:text-gray-900 dark:hover:text-white transition-colors truncate max-w-[180px]"
                              title={fullName}
                            >
                              {fullName}
                            </Link>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400 text-[11px] font-mono">
                                ID #{payment.userId}
                              </span>
                              {payment.mobile && (
                                <span className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                                  {payment.mobile}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg font-mono text-sm font-semibold border ${
                            balanceStatus.isNegative
                              ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-900/50"
                              : balanceStatus.isPositive
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-900/50"
                              : "bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700"
                          }`}
                        >
                          {balanceStatus.isNegative ? "-" : ""}
                          {formatCurrency(payment.balance)}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <Badge color={payment.emandate_status === 1 ? "success" : "error"}>
                          {payment.emandate_status === 1 ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start">
                        <span className="font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {formatCurrency(String(getEmandateAmount(payment)))}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-start whitespace-nowrap">
                        <span className="block text-xs text-gray-500 dark:text-gray-400">
                          {new Date(payment.date).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        <button
                          onClick={() => handleLedgerClick(payment)}
                          className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-mono font-semibold transition-colors"
                          title={`View ledger details for ${fullName} (User ID: ${payment.userId})`}
                        >
                          #{payment.ledgerId}
                        </button>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-gray-600 text-xs dark:text-gray-400 max-w-[180px]">
                        <span className="line-clamp-2" title={payment.remark || ""}>
                          {payment.remark || "—"}
                        </span>
                      </TableCell>

                      <TableCell className="px-5 py-3 text-end">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            onClick={() => handlePaymentAction(payment.ledgerId, "approve")}
                            disabled={isProcessing === payment.ledgerId || payment.emandate_status !== 1}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/90 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 dark:hover:bg-emerald-600 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                            aria-label={`Approve payment for ${fullName}`}
                            title={
                              payment.emandate_status !== 1
                                ? "Cannot approve: Emandate status is inactive"
                                : `Approve payment for ${fullName}`
                            }
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                            {isProcessing === payment.ledgerId && actionType === "approve"
                              ? "Approving..."
                              : "Approve"}
                          </button>
                          <button
                            onClick={() => handlePaymentAction(payment.ledgerId, "disapprove")}
                            disabled={isProcessing === payment.ledgerId}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200/90 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white hover:border-rose-600 dark:hover:bg-rose-600 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                            aria-label={`Disapprove payment for ${fullName}`}
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            {isProcessing === payment.ledgerId && actionType === "disapprove"
                              ? "Disapproving..."
                              : "Disapprove"}
                          </button>
                        </div>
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
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                  No Pending Approvals
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
                  All negative-balance payment approvals are clear or no records match your search.
                </p>
              </div>
            )
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={confirmDialog.isOpen}
        onClose={handleCancelAction}
        onConfirm={handleConfirmAction}
        title={dialogContent.title}
        message={dialogContent.message}
        confirmText={dialogContent.confirmText}
        variant={dialogContent.variant}
        isLoading={isProcessing !== null}
      />

      {/* Result Dialog */}
      <ResultDialog
        isOpen={resultDialog.isOpen}
        onClose={handleResultDialogClose}
        result={resultDialog.result}
        isSuccess={resultDialog.isSuccess}
      />

      {/* Approve amount modal - enter amount to collect */}
      <ApproveAmountModal
        isOpen={approveAmountModal.isOpen}
        onClose={() => setApproveAmountModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleApproveAmountConfirm}
        fullBalance={approveAmountModal.fullBalance}
        paymentName={approveAmountModal.paymentName}
        isLoading={isProcessing === approveAmountModal.ledgerId}
      />
    </div>
  );
} 
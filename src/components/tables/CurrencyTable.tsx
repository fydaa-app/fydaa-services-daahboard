"use client";
import React, { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import { toast } from "react-hot-toast";
import { currencyServiceApi, Currency } from "@/services/currencyServiceApi";
import EditCurrencyModal from "@/components/form/admin-form/EditCurrency";
import ConfirmationDialog from "@/components/ui/dialog/ConfirmationDialog";
import TableActionButtons from "@/components/common/TableActionButtons";

export interface CurrencyTableProps {
  currencies: Currency[];
  error: string | null;
  onRefresh?: () => void;
}

const formatCurrency = (value: number | string): string => {
  const numValue = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numValue || 0);
};

const CurrencyAvatar: React.FC<{ currency: Currency }> = ({ currency }) => {
  const [imgError, setImgError] = useState(false);
  const iconVal = (currency.icon || "").trim();
  const isImageUrl =
    iconVal.startsWith("http://") ||
    iconVal.startsWith("https://") ||
    iconVal.startsWith("/");

  return (
    <div className="relative h-11 w-11 rounded-xl bg-gradient-to-br from-gray-100 to-blue-50 dark:from-gray-900/60 dark:to-blue-950/40 flex items-center justify-center overflow-hidden border border-gray-200 dark:border-gray-700 shrink-0 shadow-2xs">
      {isImageUrl && !imgError ? (
        <img
          src={iconVal}
          alt={currency.name}
          onError={() => setImgError(true)}
          className="h-7 w-7 object-contain"
        />
      ) : (
        <span className="text-base font-bold text-gray-900 dark:text-gray-200">
          {iconVal && !isImageUrl ? iconVal : currency.name.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
};

export default function CurrencyTable({
  currencies,
  error,
  onRefresh,
}: CurrencyTableProps) {
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Currency | null>(null);
  const [editingCurrency, setEditingCurrency] = useState<Currency | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setIsDeleting(id);
    try {
      await currencyServiceApi.deleteCurrency(id.toString());
      toast.success("Currency deleted successfully");
      setDeleteTarget(null);
      onRefresh?.();
    } catch (err) {
      console.error("Error deleting currency:", err);
      toast.error(err instanceof Error ? err.message : "Failed to delete currency");
    } finally {
      setIsDeleting(null);
    }
  };

  const handleOpenEditModal = (currency: Currency) => {
    setEditingCurrency(currency);
    setIsModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsModalOpen(false);
    setEditingCurrency(null);
    onRefresh?.();
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900 shadow-xs transition-all duration-300">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-full">
          {error && (
            <div className="p-8 text-center bg-red-50 dark:bg-red-900/10 border-b border-red-100 dark:border-red-900/20">
              <p className="text-red-600 dark:text-red-400 font-medium flex items-center justify-center gap-2 text-sm">
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {error}
              </p>
            </div>
          )}

          {!error && currencies.length > 0 ? (
            <Table>
              <TableHeader className="bg-slate-50/80 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-800">
                <TableRow>
                  <TableCell
                    isHeader
                    className="px-6 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Currency
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-6 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Exchange Price (INR)
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-6 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Last Updated
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-6 py-3.5 font-semibold text-slate-600 text-end text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Actions
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                {currencies.map((currency) => (
                  <TableRow
                    key={currency.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    <TableCell className="px-6 py-4">
                      <div className="flex items-center gap-3.5">
                        <CurrencyAvatar currency={currency} />
                        <div>
                          <span className="block font-semibold text-gray-900 text-sm dark:text-white">
                            {currency.name}
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 mt-1 rounded-md bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400 text-[11px] font-mono">
                            ID #{currency.id}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-6 py-4">
                      <span
                        suppressHydrationWarning
                        className="inline-flex items-center px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/50 font-mono text-sm font-semibold"
                      >
                        {formatCurrency(currency.price)}
                      </span>
                    </TableCell>
                    <TableCell className="px-6 py-4">
                      <span
                        suppressHydrationWarning
                        className="text-slate-500 text-sm dark:text-gray-400"
                      >
                        {isMounted
                          ? currency.updatedAt
                            ? new Date(currency.updatedAt).toLocaleString()
                            : "N/A"
                          : "Loading…"}
                      </span>
                    </TableCell>
                    <TableCell className="px-6 py-4 text-end">
                      <TableActionButtons
                        onEdit={() => handleOpenEditModal(currency)}
                        onDelete={() => setDeleteTarget(currency)}
                        isDeleting={isDeleting === currency.id}
                        editTitle={`Edit ${currency.name}`}
                        deleteTitle={`Delete ${currency.name}`}
                      />
                    </TableCell>
                  </TableRow>
                ))}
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
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                  No Currencies Found
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
                  Add a new currency or clear your search filter to view exchange rates.
                </p>
              </div>
            )
          )}

          {editingCurrency && (
            <EditCurrencyModal
              isOpen={isModalOpen}
              onClose={handleCloseEditModal}
              currency={editingCurrency}
            />
          )}

          <ConfirmationDialog
            isOpen={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDelete}
            title="Delete Currency"
            message={`Are you sure you want to delete "${deleteTarget?.name || ""}"? This action cannot be undone.`}
            confirmText="Delete"
            cancelText="Cancel"
            variant="danger"
            isLoading={isDeleting !== null}
          />
        </div>
      </div>
    </div>
  );
}

import React, { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import { toast } from "react-hot-toast";
import EditMyMutualFundModal from "@/components/form/admin-form/EditMyMutualFund";
import TableActionButtons from "@/components/common/TableActionButtons";

interface ReturnEntry {
  period: string;
  returnValue: string;
  asOfDate: string;
}

interface MutualFund {
  id: number;
  scriptcode: number;
  stockName: string;
  ticker: string;
  currentPrice: string;
  yesterdayPrice: string;
  StockType: string;
  CapType: string;
  sector: number;
  riskType: string;
  planType: string;
  returns: ReturnEntry[];
  geography?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

// Define mutualFundData type for the form (with optional fields)
type MutualFundData = Omit<MutualFund, 'id'> & { id?: number };

export interface MutualFundTableProps {
  mutualfunds: MutualFund[];
  error: string | null;
  onRefresh?: () => void;
}

const formatCurrency = (value: string): string => {
  const numValue = parseFloat(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(numValue);
};

const getPriceChange = (current: string, previous: string) => {
  const currentPrice = parseFloat(current);
  const prevPrice = parseFloat(previous);
  const change = currentPrice - prevPrice;
  const percentChange = (change / prevPrice) * 100;

  return {
    value: change.toFixed(2),
    percent: percentChange.toFixed(2),
    isPositive: change >= 0
  };
};

export default function MutualFundListTable({ mutualfunds, error, onRefresh }: MutualFundTableProps) {
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  const [editingMutualFund, setEditingMutualFund] = useState<MutualFundData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleDeleteMutualFund = async (id: number) => {
    if (!confirm('Are you sure you want to delete this mutual fund? This action cannot be undone.')) {
      return;
    }

    setIsDeleting(id);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_STOCK_API_URL;
      const response = await fetch(`${apiUrl}mutualFund/${id}`, {
        method: 'DELETE',
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${document.cookie.split("; ").find(row => row.startsWith("authToken="))?.split("=")[1] || ""}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete mutual fund');
      }

      toast.success('Mutual Fund deleted successfully');
      onRefresh?.();
    } catch (err) {
      console.error('Error deleting mutual fund:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to delete mutual fund. Please try again.');
    } finally {
      setIsDeleting(null);
    }
  };

  const handleOpenEditModal = (mutualfund: typeof mutualfunds[0]) => {
    const mutualFundData: MutualFundData = {
      ...mutualfund,
    };
    setEditingMutualFund(mutualFundData);
    setIsModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsModalOpen(false);
    setEditingMutualFund(null);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[1102px]">
          {error && <p className="text-red-500 p-4">{error}</p>}
          {!error && mutualfunds.length > 0 ? (
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Mutual Fund Name
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    ISIN
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Current Price
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Change
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Type
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Cap Type
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Geography
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Risk Type
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Plan Type
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Updated At
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {mutualfunds.map((mutualfund) => {
                  const change = getPriceChange(mutualfund.currentPrice, mutualfund.yesterdayPrice);

                  return (
                    <TableRow key={mutualfund.id}>
                      <TableCell className="px-5 py-4 sm:px-6 text-start">
                        <div className="flex items-center gap-3">
                          <div>
                            <span className="block font-medium text-gray-800 text-theme-sm dark:text-white/90">
                              {mutualfund.stockName}
                            </span>
                            <span className="block text-gray-500 text-xs mt-1">
                              #{mutualfund.scriptcode}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        {mutualfund.ticker}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        {formatCurrency(mutualfund.currentPrice)}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <Badge color={change.isPositive ? "success" : "error"}>
                          {change.value} ({change.percent}%)
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        {mutualfund.StockType}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        <Badge color="primary">
                          {mutualfund.CapType}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        {mutualfund.geography ? (
                          <Badge color="warning">
                            {mutualfund.geography === 'GreaterChina' ? 'Greater China'
                              : mutualfund.geography === 'MiddleEast' ? 'Middle East'
                                : mutualfund.geography === 'LatinAmerica' ? 'Latin America'
                                  : mutualfund.geography}
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400 italic">—</span>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        {mutualfund.riskType}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        {mutualfund.planType}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                        {new Date(mutualfund.updatedAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <TableActionButtons
                          size="sm"
                          onEdit={() => handleOpenEditModal(mutualfund)}
                          onDelete={() => handleDeleteMutualFund(mutualfund.id)}
                          isDeleting={isDeleting === mutualfund.id}
                          editTitle={`Edit ${mutualfund.stockName}`}
                          deleteTitle={`Delete ${mutualfund.stockName}`}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            !error && (
              <div className="m-4 p-4 text-center">
                <p className="text-gray-500">No mutual funds found.</p>
              </div>
            )
          )}


          {editingMutualFund && (
            <EditMyMutualFundModal
              isOpen={isModalOpen}
              onClose={handleCloseEditModal}
              mutualFundData={editingMutualFund}
              onSuccess={() => {
                onRefresh?.();
                handleCloseEditModal();
              }}
            />
          )}

        </div>
      </div>
    </div>
  );
}
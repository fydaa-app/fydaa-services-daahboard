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
import EditRecommendedStockModal from "@/components/form/admin-form/EditRecommendedStock";
import TableActionButtons from "../common/TableActionButtons";

interface Stock {
  id: number;
  stockName: string;
  ticker: string;
  currentPrice: string;
}

interface RecommendedStock {
  id: number;
  stockId: number;
  currentPrice: string;
  entryPrice: string;
  targetPrice: string;
  entryType: string;
  frequency: string;
  stock?: Stock;
  stopLossPrice?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface RecommendedStockTableProps {
  recommendedStocks: RecommendedStock[];
  error: string | null;
  onUpdate?: () => void;
  onDelete?: () => void;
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

const getPriceComparison = (current: string, buy: string, sell: string) => {
  const currentPrice = parseFloat(current);
  const entryPrice = parseFloat(buy);
  const targetPrice = parseFloat(sell);
  
  let status = 'neutral';
  let message = 'Hold';
  
  if (entryPrice > 0 && currentPrice <= entryPrice) {
    status = 'buy';
    message = 'Buy';
  } else if (targetPrice > 0 && currentPrice >= targetPrice) {
    status = 'sell';
    message = 'Sell';
  }
  
  return { status, message };
};

const getRecommendationBadge = (status: string) => {
  switch (status) {
    case 'buy':
      return <Badge color="success">Buy</Badge>;
    case 'sell':
      return <Badge color="error">Sell</Badge>;
    default:
      return <Badge color="warning">Hold</Badge>;
  }
};

export default function RecommendedStockListTable({ 
  recommendedStocks, 
  error, 
  onUpdate,
  onDelete 
}: RecommendedStockTableProps) {
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  const [editingStock, setEditingStock] = useState<RecommendedStock | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleDeleteStock = async (id: number) => {
    if (!confirm('Are you sure you want to delete this recommended stock? This action cannot be undone.')) {
      return;
    }

    setIsDeleting(id);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_STOCK_API_URL;
      const response = await fetch(`${apiUrl}recommended-stock/${id}`, {
        method: 'DELETE',
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${document.cookie.split("; ").find(row => row.startsWith("authToken="))?.split("=")[1] || ""}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete recommended stock');
      }

      const result = await response.json();
      toast.success(result.message || 'Recommended stock deleted successfully');
      onDelete?.();
    } catch (err) {
      console.error('Error deleting recommended stock:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to delete recommended stock');
    } finally {
      setIsDeleting(null);
    }
  };

  const handleOpenEditModal = (recommendedStock: RecommendedStock) => {
    // Transform the data to match EditRecommendedStock interface
    const transformedStock = {
      id: recommendedStock.id,
      stockId: recommendedStock.stockId,
      currentPrice: recommendedStock.currentPrice,
      entryPrice: recommendedStock.entryPrice || '0',
      targetPrice: recommendedStock.targetPrice || '0',
      stopLossPrice: recommendedStock.stopLossPrice ?? '', // Ensure always a string
      entryType: recommendedStock.entryType || 'Buy',
      frequency: recommendedStock.frequency || 'Daily',
      stock: recommendedStock.stock ? {
        id: recommendedStock.stock.id,
        stockName: recommendedStock.stock.stockName,
        ticker: recommendedStock.stock.ticker,
        currentPrice: recommendedStock.stock.currentPrice
      } : undefined,
      createdAt: recommendedStock.createdAt,
      updatedAt: recommendedStock.updatedAt,
      deletedAt: recommendedStock.deletedAt
    };
    
    setEditingStock(transformedStock);
    setIsModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsModalOpen(false);
    setEditingStock(null);
  };

  const handleUpdateSuccess = () => {
    onUpdate?.();
    handleCloseEditModal();
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900 shadow-xs">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[1100px]">
          {error && (
            <div className="p-6 text-center bg-red-50 dark:bg-red-900/10 border-b border-red-100 dark:border-red-900/20">
              <p className="text-red-600 dark:text-red-400 text-sm font-medium">{error}</p>
            </div>
          )}
          {!error && recommendedStocks.length > 0 ? (
            <Table>
              <TableHeader className="bg-slate-50/80 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-800">
                <TableRow>
                  <TableCell isHeader className="px-5 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Stock Name
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Symbol
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Current Price
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Entry Price
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Target Price
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Stop Loss
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Recommendation
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Updated At
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3.5 font-semibold text-slate-600 text-end text-xs uppercase tracking-wider dark:text-gray-400">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                {recommendedStocks.map((recommendedStock) => {
                  const recommendation = getPriceComparison(
                    recommendedStock.currentPrice,
                    recommendedStock.entryPrice,
                    recommendedStock.targetPrice
                  );
                  const ticker = recommendedStock.stock?.ticker || "STK";

                  return (
                    <TableRow
                      key={recommendedStock.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <TableCell className="px-5 py-4 text-start">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gray-100 to-blue-50 dark:from-gray-900/60 dark:to-blue-950/40 border border-gray-200 dark:border-gray-700 flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-gray-900 dark:text-gray-200">
                              {ticker.slice(0, 3).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <span className="block font-semibold text-gray-900 text-sm dark:text-white">
                              {recommendedStock.stock?.stockName || `Stock ID: ${recommendedStock.stockId}`}
                            </span>
                            <span className="inline-flex items-center px-1.5 py-0.5 mt-0.5 rounded bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400 text-[11px] font-mono">
                              ID #{recommendedStock.id}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-200">
                          {ticker}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <span className="font-mono text-sm font-semibold text-gray-900 dark:text-white">
                          {formatCurrency(recommendedStock.currentPrice)}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start font-mono text-sm text-gray-700 dark:text-gray-300">
                        {!recommendedStock.entryPrice || recommendedStock.entryPrice === '0' ? (
                          <span className="text-xs text-gray-400 font-sans italic">Not set</span>
                        ) : (
                          formatCurrency(recommendedStock.entryPrice)
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start font-mono text-sm text-emerald-600 dark:text-emerald-400 font-semibold">
                        {!recommendedStock.targetPrice || recommendedStock.targetPrice === '0' ? (
                          <span className="text-xs text-gray-400 font-sans font-normal italic">Not set</span>
                        ) : (
                          formatCurrency(recommendedStock.targetPrice)
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start font-mono text-sm text-rose-600 dark:text-rose-400">
                        {!recommendedStock.stopLossPrice || recommendedStock.stopLossPrice === '0' ? (
                          <span className="text-xs text-gray-400 font-sans italic">Not set</span>
                        ) : (
                          formatCurrency(recommendedStock.stopLossPrice)
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        {getRecommendationBadge(recommendation.status)}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-slate-500 text-xs dark:text-gray-400 whitespace-nowrap">
                        {new Date(recommendedStock.updatedAt).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </TableCell>
                      <TableCell className="px-5 py-3 text-end">
                        <TableActionButtons
                          onEdit={() => handleOpenEditModal(recommendedStock)}
                          onDelete={() => handleDeleteStock(recommendedStock.id)}
                          isDeleting={isDeleting === recommendedStock.id}
                          editTitle={`Edit ${recommendedStock.stock?.stockName || "stock"}`}
                          deleteTitle={`Delete ${recommendedStock.stock?.stockName || "stock"}`}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            !error && (
              <div className="py-16 px-6 text-center bg-slate-50/30 dark:bg-gray-800/20">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No recommended stocks found.</p>
              </div>
            )
          )}
          
          {editingStock && (
            <EditRecommendedStockModal
              isOpen={isModalOpen}
              onClose={handleCloseEditModal}
              recommendedStock={editingStock}
              onSuccess={handleUpdateSuccess}
            />
          )}
         
        </div>
      </div>
    </div>
  );
}
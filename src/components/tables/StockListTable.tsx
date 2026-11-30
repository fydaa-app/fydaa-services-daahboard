import React, { useState } from "react";
import Cookies from "js-cookie";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import { toast } from "react-hot-toast";
import EditStockModal from "@/components/form/admin-form/EditStock";
import ConfirmationDialog from "../ui/dialog/ConfirmationDialog";
import TableActionButtons from "../common/TableActionButtons";
import AffectedTemplatesModal, {
  AffectedData,
  AffectedPortfolioItem,
  AffectedTemplateItem,
} from "../ui/modal/AffectedTemplatesModal";
import { portfolioManagementServiceApi } from "@/services/portfolioManagementServiceApi";

interface TemplateStockItem {
  id?: number | string;
  selectValue?: number | string;
  weight?: number | string;
  geography?: string;
}

interface RawTemplateItem {
  id: number;
  templateName?: string;
  category?: string;
  portfolioType?: string;
  geography?: string;
  targetWeight?: number;
  stocks?: string | TemplateStockItem[];
}

interface PortfolioStockFieldItem {
  id?: number | string;
  selectValue?: number | string;
  weight?: string | number;
}

interface RawPortfolioItem {
  id: number;
  portfolioName?: string;
  planId?: string | number;
  goalId?: string | number;
  goalName?: string | null;
  packageId?: string | number;
  packageName?: string | null;
  riskScore?: string | number;
  portfolioType?: string;
  planType?: string;
  stockIds?: string;
  assetClassStock?: string | Record<string, PortfolioStockFieldItem[]>;
}

interface Rationale {
  id: number;
  stockId: number;
  file: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

interface Stock {
  id: number;
  scriptcode: number;
  stockName: string;
  ticker: string;
  isin?: string;
  currentPrice: string;
  yesterdayPrice: string;
  StockType: string;
  recommendationStock: number;
  CapType: string;
  sector: number;
  geography?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  rationales?: Rationale[];
}

type StockData = Omit<Stock, 'id'> & { id?: number };

export interface StockTableProps {
  stocks: Stock[];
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

const RECOMMENDATION_LABELS: Record<number, string> = {
  0: "None",
  1: "Buy",
  2: "Hold",
  3: "Sell",
};

const getPriceChange = (current: string, previous: string) => {
  const currentPrice = parseFloat(current) || 0;
  const prevPrice = parseFloat(previous) || 0;
  const change = currentPrice - prevPrice;
  const percentChange = prevPrice !== 0 ? (change / prevPrice) * 100 : 0;

  return {
    value: change.toFixed(2),
    percent: percentChange.toFixed(2),
    isPositive: change >= 0,
  };
};

export default function StockListTable({ stocks, error, onRefresh }: StockTableProps) {
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  const [editingStock, setEditingStock] = useState<StockData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUpdatingRecommendation, setIsUpdatingRecommendation] = useState(false);
  const [affectedModal, setAffectedModal] = useState<{
    isOpen: boolean;
    data: AffectedData | null;
    stockId?: number;
    newType?: number;
    previousType?: number;
  }>({ isOpen: false, data: null });
  const [isCheckingAffected, setIsCheckingAffected] = useState(false);

  const [recommendationConfirm, setRecommendationConfirm] = useState<{
    isOpen: boolean;
    stockId?: number;
    stockName?: string;
    newType?: number;
    previousType?: number;
  }>({ isOpen: false });

  const [deleteTarget, setDeleteTarget] = useState<Stock | null>(null);

  const handleConfirmDeleteStock = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;

    setIsDeleting(id);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_STOCK_API_URL;
      const response = await fetch(`${apiUrl}stocks/${id}`, {
        method: 'DELETE',
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${Cookies.get('authToken') || document.cookie.split("; ").find(row => row.startsWith("authToken="))?.split("=")[1] || ""}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete stock');
      }

      toast.success('Stock deleted successfully');
      setDeleteTarget(null);
      onRefresh?.();
    } catch (err) {
      console.error('Error deleting stock:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to delete stock');
    } finally {
      setIsDeleting(null);
    }
  };

  const handleOpenEditModal = (stock: typeof stocks[0]) => {
    const stockData: StockData = {
      ...stock,      
    };
    setEditingStock(stockData);
    setIsModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsModalOpen(false);
    setEditingStock(null);
  };

  const [localStocks, setLocalStocks] = useState<Stock[]>(stocks);

  React.useEffect(() => {
    setLocalStocks(stocks);
  }, [stocks]);

  const handleStockTypeChange = async (id: number, newType: number) => {
    const previousStocks = [...localStocks];
    // Optimistic update
    setLocalStocks(prev => prev.map(s => s.id === id ? { ...s, recommendationStock: newType } : s));

    try {
      const apiUrl = process.env.NEXT_PUBLIC_STOCK_API_URL || '';
      const baseUrl = apiUrl.endsWith('/') ? apiUrl : `${apiUrl}/`;
      const authToken = Cookies.get('authToken') || document.cookie.split("; ").find((row) => row.startsWith("authToken="))?.split("=")[1] || "";
      
      let response = await fetch(`${baseUrl}stock/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ recommendationStock: newType }),
      });

      if (response.status === 404) {
        response = await fetch(`${baseUrl}stocks/${id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ recommendationStock: newType }),
        });
      }
  
      if (!response.ok) {
        const errJson = (await response.json().catch(() => ({}))) as { message?: string };
        throw new Error(errJson.message || `Failed to update stock type (${response.status})`);
      }
  
      toast.success("Stock recommendation type updated!");
      onRefresh?.();
    } catch (error: unknown) {
      console.error("Error updating stock type:", error);
      // Revert optimistic update on failure
      setLocalStocks(previousStocks);
      const errorMessage = error instanceof Error ? error.message : "Error updating stock recommendation type";
      toast.error(errorMessage);
      throw error;
    }
  };

  const handleRecommendationSelect = async (stock: Stock, newType: number) => {
    const currentType = Number(stock.recommendationStock);
    if (newType === currentType) return;

    setIsCheckingAffected(true);
    let matchedAffectedData: AffectedData | null = null;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_STOCK_API_URL || process.env.NEXT_PUBLIC_API_URL || '';
      const baseUrl = apiUrl.endsWith('/') ? apiUrl : `${apiUrl}/`;
      const authToken = Cookies.get('authToken') || document.cookie.split("; ").find(row => row.startsWith("authToken="))?.split("=")[1] || "";
      
      let response: Response | null = null;
      try {
        response = await fetch(`${baseUrl}stock/${stock.id}/affected-templates`, {
          method: 'GET',
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
        });

        // If singular 'stock/' returns 404, try plural 'stocks/'
        if (response.status === 404) {
          response = await fetch(`${baseUrl}stocks/${stock.id}/affected-templates`, {
            method: 'GET',
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${authToken}`,
            },
          });
        }
      } catch (networkErr) {
        console.warn("Backend affected-templates endpoint not reachable:", networkErr);
      }

      if (response && response.ok) {
        const resData = (await response.json()) as { data?: AffectedData } & AffectedData;
        const rawData = resData?.data || resData;
        
        matchedAffectedData = {
          stock: rawData?.stock || {
            id: stock.id,
            stockName: stock.stockName,
            ticker: stock.ticker,
            currentPrice: stock.currentPrice,
            recommendationStock: currentType,
          },
          summary: rawData?.summary || {
            totalTemplatesAffected: rawData?.affectedTemplates?.length || 0,
            totalPortfoliosAffected: rawData?.affectedPortfolios?.length || 0,
          },
          affectedTemplates: rawData?.affectedTemplates || [],
          affectedPortfolios: rawData?.affectedPortfolios || [],
        };
      } else {
        // Fallback: Check active asset class templates directly from template management API
        try {
          const templatesRes = await portfolioManagementServiceApi.getAssetClassTemplates();
          const rawTemplates = (templatesRes?.data || []) as RawTemplateItem[] | { data?: RawTemplateItem[] };
          const templatesList: RawTemplateItem[] = Array.isArray(rawTemplates)
            ? rawTemplates
            : Array.isArray(rawTemplates?.data)
              ? rawTemplates.data
              : [];

          const affectedTemplates: AffectedTemplateItem[] = [];
          for (const template of templatesList) {
            let templateStocks: TemplateStockItem[] = [];
            if (typeof template.stocks === 'string') {
              try {
                templateStocks = JSON.parse(template.stocks) as TemplateStockItem[];
              } catch {
                templateStocks = [];
              }
            } else if (Array.isArray(template.stocks)) {
              templateStocks = template.stocks;
            }

            const foundStock = templateStocks.find(
              (item) => String(item.selectValue ?? item.id) === String(stock.id)
            );
            if (foundStock) {
              affectedTemplates.push({
                id: template.id,
                templateName: template.templateName || `Template #${template.id}`,
                category: template.category || 'Asset Class',
                portfolioType: template.portfolioType || 'STOCK',
                geography: template.geography || foundStock.geography,
                targetWeight: template.targetWeight,
                stockWeight: parseFloat(String(foundStock.weight || '0')) || 0,
                totalStocks: templateStocks.length,
              });
            }
          }

          if (affectedTemplates.length > 0) {
            matchedAffectedData = {
              stock: {
                id: stock.id,
                stockName: stock.stockName,
                ticker: stock.ticker,
                currentPrice: stock.currentPrice,
                recommendationStock: currentType,
              },
              summary: {
                totalTemplatesAffected: affectedTemplates.length,
                totalPortfoliosAffected: 0,
              },
              affectedTemplates,
              affectedPortfolios: [],
            };
          }
        } catch (templateErr) {
          console.error("Error checking asset class templates fallback:", templateErr);
        }
      }

      // Check portfolios if not already provided or if fallback is active
      if (!matchedAffectedData || matchedAffectedData.affectedPortfolios.length === 0) {
        try {
          const portfolioEndpoint = process.env.NEXT_PUBLIC_PORTFOLIO_ENDPOINT || '/portfolio';
          const portEndpointClean = portfolioEndpoint.startsWith('/') ? portfolioEndpoint.slice(1) : portfolioEndpoint;
          const portRes = await fetch(`${baseUrl}${portEndpointClean}?limit=500`, {
            headers: {
              Authorization: `Bearer ${authToken}`,
              'Content-Type': 'application/json'
            }
          });

          if (portRes.ok) {
            const portData = (await portRes.json()) as
              | RawPortfolioItem[]
              | { items?: RawPortfolioItem[]; data?: RawPortfolioItem[] };
            const portList: RawPortfolioItem[] = Array.isArray(portData)
              ? portData
              : Array.isArray(portData?.items)
                ? portData.items
                : Array.isArray(portData?.data)
                  ? portData.data
                  : [];
            const foundPortfolios: AffectedPortfolioItem[] = [];

            for (const p of portList) {
              let weight = 0;
              let categoryName = '';
              let totalStocksCount = 0;
              let isStockFound = false;

              // Check stockIds string if present
              if (p.stockIds) {
                const sIds = String(p.stockIds).split(',').map((s: string) => s.trim());
                if (sIds.includes(String(stock.id))) {
                  isStockFound = true;
                }
              }

              // Check assetClassStock structured fields
              let acStock: Record<string, PortfolioStockFieldItem[]> = {};
              if (typeof p.assetClassStock === 'string') {
                try {
                  acStock = JSON.parse(p.assetClassStock) as Record<string, PortfolioStockFieldItem[]>;
                } catch {
                  acStock = {};
                }
              } else if (p.assetClassStock && typeof p.assetClassStock === 'object') {
                acStock = p.assetClassStock;
              }

              if (acStock && typeof acStock === 'object') {
                for (const catKey of Object.keys(acStock)) {
                  const fields = Array.isArray(acStock[catKey]) ? acStock[catKey] : [];
                  totalStocksCount += fields.length;
                  for (const f of fields) {
                    if (String(f.selectValue) === String(stock.id) || String(f.id) === String(stock.id)) {
                      isStockFound = true;
                      weight = parseFloat(String(f.weight || '0')) || weight;
                      categoryName = catKey;
                    }
                  }
                }
              }

              if (isStockFound) {
                foundPortfolios.push({
                  id: p.id,
                  portfolioName: p.portfolioName || `Portfolio #${p.id}`,
                  planId: p.planId,
                  goalId: p.goalId,
                  goalName: p.goalName || undefined,
                  packageId: p.packageId,
                  packageName: p.packageName || undefined,
                  riskScore: p.riskScore,
                  portfolioType: p.portfolioType || p.planType,
                  stockWeight: weight,
                  totalStocks: totalStocksCount || undefined,
                  category: categoryName || undefined,
                });
              }
            }

            if (foundPortfolios.length > 0) {
              if (!matchedAffectedData) {
                matchedAffectedData = {
                  stock: {
                    id: stock.id,
                    stockName: stock.stockName,
                    ticker: stock.ticker,
                    currentPrice: stock.currentPrice,
                    recommendationStock: currentType,
                  },
                  summary: {
                    totalTemplatesAffected: 0,
                    totalPortfoliosAffected: foundPortfolios.length,
                  },
                  affectedTemplates: [],
                  affectedPortfolios: foundPortfolios,
                };
              } else {
                matchedAffectedData.affectedPortfolios = foundPortfolios;
                matchedAffectedData.summary.totalPortfoliosAffected = foundPortfolios.length;
              }
            }
          }
        } catch (portErr) {
          console.warn("Fallback portfolio check error:", portErr);
        }
      }

      const totalTemplates = matchedAffectedData?.summary?.totalTemplatesAffected || matchedAffectedData?.affectedTemplates?.length || 0;
      const totalPortfolios = matchedAffectedData?.summary?.totalPortfoliosAffected || matchedAffectedData?.affectedPortfolios?.length || 0;

      if (matchedAffectedData && (totalTemplates > 0 || totalPortfolios > 0)) {
        setAffectedModal({
          isOpen: true,
          data: matchedAffectedData,
          stockId: stock.id,
          newType,
          previousType: currentType,
        });
        return;
      }
    } catch (err) {
      console.error("Error in handleRecommendationSelect:", err);
    } finally {
      setIsCheckingAffected(false);
    }

    setRecommendationConfirm({
      isOpen: true,
      stockId: stock.id,
      stockName: stock.stockName,
      newType,
      previousType: currentType,
    });
  };

  const handleConfirmAffectedRecommendationChange = async () => {
    const { stockId, newType } = affectedModal;
    if (stockId === undefined || newType === undefined) return;

    setIsUpdatingRecommendation(true);
    try {
      await handleStockTypeChange(stockId, newType);
      setAffectedModal({ isOpen: false, data: null });
    } catch {
      // Error toast is shown in handleStockTypeChange
    } finally {
      setIsUpdatingRecommendation(false);
    }
  };

  const handleConfirmRecommendationChange = async () => {
    const { stockId, newType } = recommendationConfirm;
    if (stockId === undefined || newType === undefined) return;

    setIsUpdatingRecommendation(true);
    try {
      await handleStockTypeChange(stockId, newType);
      setRecommendationConfirm({ isOpen: false });
    } catch {
      // Error toast is shown in handleStockTypeChange
    } finally {
      setIsUpdatingRecommendation(false);
    }
  };

  const handleCancelRecommendationChange = () => {
    setRecommendationConfirm({ isOpen: false });
  };

  const viewRationaleFile = (fileUrl: string) => {
    window.open(fileUrl, '_blank');
  };

  const getLatestRationale = (rationales?: Rationale[]): Rationale | null => {
    if (!rationales || rationales.length === 0) return null;
    
    const activeRationales = rationales.filter(r => !r.deletedAt);
    if (activeRationales.length === 0) return null;
    
    return activeRationales.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900 shadow-xs">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[1250px]">
          {error && (
            <div className="p-6 text-center bg-red-50 dark:bg-red-900/10 border-b border-red-100 dark:border-red-900/20">
              <p className="text-red-600 dark:text-red-400 text-sm font-medium">{error}</p>
            </div>
          )}
          {!error && stocks.length > 0 ? (
            <Table>
              <TableHeader className="bg-slate-50/80 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-800">
                <TableRow>
                  <TableCell isHeader className="px-5 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Stock Name
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Ticker / ISIN
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Current Price
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Day Change
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Type & Cap
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Geography
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Recommendation
                  </TableCell>
                  <TableCell isHeader className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400">
                    Rationale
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
                {localStocks.map((stock) => {
                  const change = getPriceChange(stock.currentPrice, stock.yesterdayPrice);
                  const latestRationale = getLatestRationale(stock.rationales);
                  const recVal = Number(stock.recommendationStock) || 0;
                  const recStyles =
                    recVal === 1
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : recVal === 2
                      ? "border-amber-200 bg-amber-50/70 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                      : recVal === 3
                      ? "border-rose-200 bg-rose-50/70 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                      : "border-gray-200 bg-white text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200";

                  return (
                    <TableRow
                      key={stock.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <TableCell className="px-5 py-4 text-start">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gray-100 to-blue-50 dark:from-gray-900/60 dark:to-blue-950/40 border border-gray-200 dark:border-gray-700 flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-gray-900 dark:text-gray-200">
                              {(stock.ticker || stock.stockName || "ST").slice(0, 3).toUpperCase()}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <span className="block font-semibold text-gray-900 text-sm dark:text-white truncate max-w-[200px]" title={stock.stockName}>
                              {stock.stockName}
                            </span>
                            <span className="inline-flex items-center px-1.5 py-0.5 mt-0.5 rounded bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400 text-[11px] font-mono">
                              #{stock.scriptcode}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <span className="block font-semibold text-sm text-gray-900 dark:text-gray-100">
                          {stock.ticker}
                        </span>
                        {stock.isin && (
                          <span className="block text-[11px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                            {stock.isin}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <span className="font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {formatCurrency(stock.currentPrice)}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <Badge color={change.isPositive ? "success" : "error"}>
                          {change.isPositive ? "▲" : "▼"} {change.value} ({change.percent}%)
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <div className="flex flex-col gap-1 items-start">
                          <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                            {stock.StockType || "—"}
                          </span>
                          {stock.CapType && <Badge color="primary">{stock.CapType}</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        {stock.geography ? (
                          <Badge color="warning">
                            {stock.geography === 'GreaterChina' ? 'Greater China'
                              : stock.geography === 'MiddleEast' ? 'Middle East'
                              : stock.geography === 'LatinAmerica' ? 'Latin America'
                              : stock.geography}
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400 italic">—</span>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <select
                          value={recVal}
                          onChange={(e) => handleRecommendationSelect(stock, Number(e.target.value))}
                          disabled={isCheckingAffected || isUpdatingRecommendation}
                          className={`w-full min-w-[115px] rounded-xl border px-2.5 py-1.5 text-xs font-semibold shadow-2xs focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 disabled:opacity-50 transition-colors ${recStyles}`}
                        >
                          <option value="0" disabled>Select</option>
                          <option value="1">Buy</option>
                          <option value="2">Hold</option>
                          <option value="3">Sell</option>
                        </select>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        {latestRationale ? (
                          <button
                            onClick={() => viewRationaleFile(latestRationale.file)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-900 hover:text-white bg-gray-100 hover:bg-gray-900 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-900 dark:hover:text-white border border-gray-200 dark:border-gray-700 rounded-xl transition-all"
                            title="View rationale PDF"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            PDF
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400 dark:text-gray-500 italic">
                            No file
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-slate-500 text-xs dark:text-gray-400 whitespace-nowrap">
                        {new Date(stock.updatedAt).toLocaleString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </TableCell>
                      <TableCell className="px-5 py-3 text-end">
                        <TableActionButtons
                          onEdit={() => handleOpenEditModal(stock)}
                          onDelete={() => setDeleteTarget(stock)}
                          isDeleting={isDeleting === stock.id}
                          editTitle={`Edit ${stock.stockName}`}
                          deleteTitle={`Delete ${stock.stockName}`}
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
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No stocks found.</p>
              </div>
            )
          )}

          {editingStock && (
            <EditStockModal
              isOpen={isModalOpen}
              onClose={handleCloseEditModal}
              stockData={editingStock}
              onSuccess={() => {
                onRefresh?.();
                handleCloseEditModal();
              }}
            />
          )}

          {/* Delete stock confirmation dialog */}
          <ConfirmationDialog
            isOpen={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDeleteStock}
            title="Delete Stock"
            message={`Are you sure you want to delete "${deleteTarget?.stockName || ""}"? This action cannot be undone.`}
            confirmText="Delete"
            cancelText="Cancel"
            variant="danger"
            isLoading={isDeleting !== null}
          />

          {/* Simple confirmation dialog when no templates/portfolios are affected */}
          <ConfirmationDialog
            isOpen={recommendationConfirm.isOpen}
            onClose={handleCancelRecommendationChange}
            onConfirm={handleConfirmRecommendationChange}
            title="Change Stock Recommendation"
            message={
              recommendationConfirm.stockName &&
              recommendationConfirm.previousType !== undefined &&
              recommendationConfirm.newType !== undefined
                ? `Are you sure you want to change the recommendation for ${recommendationConfirm.stockName} from ${RECOMMENDATION_LABELS[recommendationConfirm.previousType]} to ${RECOMMENDATION_LABELS[recommendationConfirm.newType]}?`
                : "Are you sure you want to continue?"
            }
            confirmText="Yes, Continue"
            cancelText="Cancel"
            variant="warning"
            isLoading={isUpdatingRecommendation}
          />

          {/* Detailed warning modal when stock is used in asset class templates or portfolios */}
          <AffectedTemplatesModal
            isOpen={affectedModal.isOpen}
            onClose={() => setAffectedModal({ isOpen: false, data: null })}
            onConfirm={handleConfirmAffectedRecommendationChange}
            data={affectedModal.data}
            newRecommendationLabel={
              affectedModal.newType !== undefined
                ? RECOMMENDATION_LABELS[affectedModal.newType]
                : undefined
            }
            previousRecommendationLabel={
              affectedModal.previousType !== undefined
                ? RECOMMENDATION_LABELS[affectedModal.previousType]
                : undefined
            }
            isLoading={isUpdatingRecommendation}
          />
        </div>
      </div>
    </div>
  );
}
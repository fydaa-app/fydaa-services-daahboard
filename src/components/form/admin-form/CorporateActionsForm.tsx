"use client";
import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import Cookies from 'js-cookie';

interface StockOption {
  value: number;
  label: string;
  sector: string;
  capType: string;
  stockType: string;
  currentPrice: number;
}

interface CorporateActionFormData {
  stockId: string;
  actionType: "BONUS" | "SPLIT" | "DEMERGER" | "DEMERGER_NEW_STOCK" | "";
  ratio: string;
  remarks: string;
  actionDate: string;
  newStockId: string;
  costPrice: string;
}

interface PreviewData {
  userId: number;
  portfolioId: number;
  currentHolding: number;
  additionalQty?: number;
  newTotalQty?: number;
  currentAvgPrice?: number;
  newAvgPrice?: number;
  newStockId?: number;
  newStockName?: string;
  costPrice?: number;
}

interface PreviewResponse {
  success: boolean;
  message: string;
  data: {
    stockId: number;
    stockName: string;
    actionType: string;
    ratio: string;
    actionDate: string;
    totalUsersAffected: number;
    newStockId?: number;
    newStockName?: string;
    costPrice?: number;
    priceAdjustment?: {
      message: string;
      example: string;
    };
    preview: PreviewData[];
  };
}

interface UserDetail {
  userId: number;
  portfolioId: number;
  userName: string;
  email: string;
  qtyReceived: number;
  purchasePrice: number;
}

interface HistoryAction {
  actionType: string;
  actionDate: string;
  ratio: string;
  remarks: string;
  totalUsersAffected: number;
  totalQtyAdded: number;
  newStockId?: number;
  costPrice?: number;
  users: UserDetail[];
}

interface HistoryResponse {
  success: boolean;
  message: string;
  data: {
    stockId: number;
    stockName: string;
    totalActions: number;
    latestAction: HistoryAction;
    history: HistoryAction[];
  };
}

export default function CorporateActionsForm() {
  const [stockOptions, setStockOptions] = useState<StockOption[]>([]);
  const [selectedStock, setSelectedStock] = useState<StockOption | null>(null);
  const [selectedNewStock, setSelectedNewStock] = useState<StockOption | null>(null);
  const [previewData, setPreviewData] = useState<PreviewResponse | null>(null);
  const [historyData, setHistoryData] = useState<HistoryResponse | null>(null);
  const [formData, setFormData] = useState<CorporateActionFormData>({
    stockId: "",
    actionType: "",
    ratio: "",
    remarks: "",
    actionDate: new Date().toISOString().split('T')[0],
    newStockId: "",
    costPrice: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingStocks, setIsLoadingStocks] = useState(true);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  useEffect(() => {
    fetchStocks();
  }, []);

  const fetchStocks = async () => {
    try {
      setIsLoadingStocks(true);
      const authToken = Cookies.get('authToken') || '';
      const response = await fetch(`${process.env.NEXT_PUBLIC_STOCK_API_URL}${process.env.NEXT_PUBLIC_STOCK_ENDPOINT}`,{
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        }
      });
      const data = await response.json();
      const items = (data ?? []) as Array<Record<string, unknown>>;

      const options = items.map((stock) => ({
        value: Number(stock["id"] as number | string | undefined) || 0,
        label: String(stock["stockName"] as string | undefined ?? ""),
        sector: String(stock["sector"] as string | undefined ?? ""),
        capType: String(stock["CapType"] as string | undefined ?? ""),
        stockType: String(stock["StockType"] as string | undefined ?? ""),
        currentPrice: Number(stock["currentPrice"] as number | string | undefined) || 0,
      }));

      setStockOptions(options);
    } catch (error) {
      console.error("Error fetching stocks:", error);
      toast.error("Failed to load stocks");
    } finally {
      setIsLoadingStocks(false);
    }
  };

  const fetchHistory = async (stockId: number) => {
    try {
      setIsLoadingHistory(true);
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_STOCK_API_URL}orders/historyCorporateActions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ StockId: stockId }),
        }
      );

      const data: HistoryResponse = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Failed to fetch history");
        return;
      }

      setHistoryData(data);
    } catch (error) {
      console.error("History error:", error);
      toast.error("Failed to fetch corporate action history");
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (showPreview) {
      setShowPreview(false);
      setPreviewData(null);
    }
  };

  const handleStockChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const stockId = e.target.value;
    const stock = stockOptions.find((s) => s.value === parseInt(stockId));
    setSelectedStock(stock || null);
    setFormData((prev) => ({
      ...prev,
      stockId: stockId,
    }));

    if (showPreview) {
      setShowPreview(false);
      setPreviewData(null);
    }

    if (stockId) {
      fetchHistory(parseInt(stockId));
    } else {
      setHistoryData(null);
    }
  };

  const handleNewStockChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStockId = e.target.value;
    const stock = stockOptions.find((s) => s.value === parseInt(newStockId));
    setSelectedNewStock(stock || null);
    setFormData((prev) => ({
      ...prev,
      newStockId: newStockId,
    }));

    if (showPreview) {
      setShowPreview(false);
      setPreviewData(null);
    }
  };

  const handlePreview = async () => {
    if (!formData.stockId || !formData.actionType || !formData.ratio || !formData.actionDate) {
      toast.error("Please fill all required fields");
      return;
    }

    if (formData.actionType === 'DEMERGER_NEW_STOCK') {
      if (!formData.newStockId || !formData.costPrice) {
        toast.error("Please select new stock and enter cost price for DEMERGER_NEW_STOCK");
        return;
      }
    }

    setIsLoading(true);

    try {
      const requestBody: Record<string, unknown> = {
        stockId: parseInt(formData.stockId, 10),
        actionType: formData.actionType,
        ratio: formData.ratio,
        actionDate: new Date(formData.actionDate).toISOString(),
      };

      if (formData.actionType === 'DEMERGER_NEW_STOCK') {
        requestBody.newStockId = parseInt(formData.newStockId, 10);
        requestBody.costPrice = parseFloat(formData.costPrice);
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_STOCK_API_URL}orders/previewCorporateAction`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        }
      );

      const data: PreviewResponse = await response.json();

      if (!response.ok) {
        toast.error(data?.message || "Failed to generate preview");
        return;
      }

      setPreviewData(data);
      setShowPreview(true);
      toast.success("Preview generated successfully");
    } catch (error) {
      console.error("Preview error:", error);
      toast.error("Failed to generate preview");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.stockId || !formData.actionType || !formData.ratio || !formData.actionDate) {
      toast.error("Please fill all required fields");
      return;
    }

    if (formData.actionType === 'DEMERGER_NEW_STOCK') {
      if (!formData.newStockId || !formData.costPrice) {
        toast.error("Please select new stock and enter cost price for DEMERGER_NEW_STOCK");
        return;
      }
    }

    setIsLoading(true);

    try {
      const requestBody: Record<string, unknown> = {
        stockId: parseInt(formData.stockId, 10),
        actionType: formData.actionType,
        ratio: formData.ratio,
        remarks: formData.remarks,
        actionDate: new Date(formData.actionDate).toISOString(),
      };

      if (formData.actionType === 'DEMERGER_NEW_STOCK') {
        requestBody.newStockId = parseInt(formData.newStockId, 10);
        requestBody.costPrice = parseFloat(formData.costPrice);
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_STOCK_API_URL}orders/applyCorporateAction`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        }
      );

      const data = (await response.json()) as { message?: string };

      if (!response.ok) {
        toast.error(data.message || "Failed to apply corporate action");
        return;
      }

      toast.success(data.message || "Corporate action applied successfully");

      if (formData.stockId) {
        fetchHistory(parseInt(formData.stockId));
      }

      setFormData({
        stockId: "",
        actionType: "",
        ratio: "",
        remarks: "",
        actionDate: new Date().toISOString().split('T')[0],
        newStockId: "",
        costPrice: "",
      });
      setSelectedStock(null);
      setSelectedNewStock(null);
      setShowPreview(false);
      setPreviewData(null);
    } catch (error) {
      console.error("Submit error:", error);
      toast.error("Failed to apply corporate action");
    } finally {
      setIsLoading(false);
    }
  };

  const getActionTypeLabel = (actionType: string) => {
    const labels: { [key: string]: string } = {
      BONUS: "Bonus",
      SPLIT: "Split",
      DEMERGER: "Demerger (Price Adjustment)",
      DEMERGER_NEW_STOCK: "Demerger (New Stock)",
    };
    return labels[actionType] || actionType;
  };

  const getActionTypeBadgeColor = (actionType: string) => {
    const colors: { [key: string]: string } = {
      BONUS: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      SPLIT: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      DEMERGER: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      DEMERGER_NEW_STOCK: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
    };
    return colors[actionType] || "bg-gray-100 text-gray-800";
  };

  if (isLoadingStocks) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 h-28">
              <div className="h-3 w-24 rounded bg-slate-200 dark:bg-gray-800 mb-4" />
              <div className="h-7 w-20 rounded bg-slate-200 dark:bg-gray-800" />
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-5 animate-pulse">
          <div className="h-6 w-48 rounded bg-slate-200 dark:bg-gray-800" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="h-11 rounded-xl bg-slate-100 dark:bg-gray-800 sm:col-span-2" />
            <div className="h-11 rounded-xl bg-slate-100 dark:bg-gray-800" />
            <div className="h-11 rounded-xl bg-slate-100 dark:bg-gray-800" />
            <div className="h-11 rounded-xl bg-slate-100 dark:bg-gray-800" />
            <div className="h-11 rounded-xl bg-slate-100 dark:bg-gray-800" />
          </div>
        </div>
      </div>
    );
  }

  const showDemergerFields = formData.actionType === 'DEMERGER_NEW_STOCK';

  const inputClass =
    "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/70 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 focus:border-gray-900 dark:focus:border-white transition-all";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-2";

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Available Stocks
            </span>
            <span className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 17l6-6 4 4 8-8" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 7h4v4" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{stockOptions.length}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Stocks eligible for actions</p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Selected Stock
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <p className="text-xl font-bold text-gray-900 dark:text-white truncate">
            {selectedStock ? selectedStock.label : "None selected"}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {selectedStock ? `CMP: ₹${selectedStock.currentPrice} • ${selectedStock.sector || "N/A"}` : "Choose a stock below"}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Past Actions
            </span>
            <span className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {selectedStock ? (isLoadingHistory ? "..." : (historyData?.data.totalActions ?? 0)) : "—"}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {selectedStock ? "Recorded for selected stock" : "Select stock to view history"}
          </p>
        </div>
      </div>

      {/* Main Corporate Action Card */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Configure Corporate Action</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Apply bonus, split, or demerger adjustments and preview user holding impact before execution.
            </p>
          </div>
          {selectedStock && historyData && (
            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 text-xs font-semibold transition-colors shrink-0"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
              View History ({historyData.data.totalActions})
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Stock Selection */}
          <div className="col-span-full">
            <label className={labelClass}>Select Stock *</label>
            <select
              name="stockId"
              value={formData.stockId}
              onChange={handleStockChange}
              className={inputClass}
              required
            >
              <option value="">Select a stock</option>
              {stockOptions.map((stock) => (
                <option key={stock.value} value={stock.value}>
                  {stock.label} ({stock.sector}) - ₹{stock.currentPrice}
                </option>
              ))}
            </select>
          </div>

          {/* Stock Details */}
          {selectedStock && (
            <div className="col-span-full">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-slate-50/80 dark:bg-gray-800/50">
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Sector</span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedStock.sector || "N/A"}</span>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Cap Type</span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedStock.capType || "N/A"}</span>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Stock Type</span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedStock.stockType || "N/A"}</span>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Current Price</span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">₹{selectedStock.currentPrice}</span>
                </div>
              </div>
            </div>
          )}

          {/* Action Type */}
          <div>
            <label className={labelClass}>Action Type *</label>
            <select
              name="actionType"
              value={formData.actionType}
              onChange={handleChange}
              className={inputClass}
              required
            >
              <option value="">Select action type</option>
              <option value="BONUS">Bonus</option>
              <option value="SPLIT">Split</option>
              <option value="DEMERGER">Demerger (Price Adjustment)</option>
              <option value="DEMERGER_NEW_STOCK">Demerger (New Stock)</option>
            </select>
          </div>

          {/* Ratio */}
          <div>
            <label className={labelClass}>Ratio * (e.g., 1:1, 1:2)</label>
            <input
              name="ratio"
              type="text"
              placeholder="Enter ratio (e.g., 1:1)"
              value={formData.ratio}
              onChange={handleChange}
              className={inputClass}
              required
            />
            {formData.actionType && (
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                {formData.actionType === "BONUS" && "1:1 means 1 bonus share for every 1 share held"}
                {formData.actionType === "SPLIT" && "1:2 means 1 share becomes 2 shares"}
                {formData.actionType === "DEMERGER" && "1:1 means price will be divided by 2 (halved)"}
                {formData.actionType === "DEMERGER_NEW_STOCK" && "Same quantity of new stock will be issued"}
              </p>
            )}
          </div>

          {/* Demerger New Stock Fields */}
          {showDemergerFields && (
            <>
              <div>
                <label className={labelClass}>New Stock (Demerged Stock) *</label>
                <select
                  name="newStockId"
                  value={formData.newStockId}
                  onChange={handleNewStockChange}
                  className={inputClass}
                  required
                >
                  <option value="">Select demerged stock</option>
                  {stockOptions.map((stock) => (
                    <option key={stock.value} value={stock.value}>
                      {stock.label} ({stock.sector}) - ₹{stock.currentPrice}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Cost Price (Purchase Price) *</label>
                <input
                  name="costPrice"
                  type="number"
                  step="0.01"
                  placeholder="Enter cost price"
                  value={formData.costPrice}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              {selectedNewStock && (
                <div className="col-span-full grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-slate-50/80 dark:bg-gray-800/50">
                  <div>
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">New Sector</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedNewStock.sector || "N/A"}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Cap Type</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedNewStock.capType || "N/A"}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Stock Type</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{selectedNewStock.stockType || "N/A"}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Current Price</span>
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">₹{selectedNewStock.currentPrice}</span>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Action Date */}
          <div>
            <label className={labelClass}>Action Date * (Record Date)</label>
            <input
              name="actionDate"
              type="date"
              value={formData.actionDate}
              onChange={handleChange}
              className={inputClass}
              required
              max={new Date().toISOString().split('T')[0]}
            />
          </div>

          {/* Remarks */}
          <div>
            <label className={labelClass}>Remarks</label>
            <input
              name="remarks"
              type="text"
              placeholder="Enter remarks (optional)"
              value={formData.remarks}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

          {/* Preview Button */}
          <div className="col-span-full pt-1">
            <button
              type="button"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-gray-900 hover:bg-black text-white dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100 rounded-xl text-sm font-semibold shadow-sm shadow-gray-900/15 disabled:opacity-50 transition-all"
              onClick={handlePreview}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Generating Preview...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  Preview Impact
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Preview Section */}
      {showPreview && previewData && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-gray-800">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Preview Results</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Showing up to first 10 impacted holdings before applying changes.
              </p>
            </div>
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getActionTypeBadgeColor(previewData.data.actionType)}`}>
              {getActionTypeLabel(previewData.data.actionType)}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Stock</span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">{previewData.data.stockName}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Action</span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">{previewData.data.actionType}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Ratio</span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">{previewData.data.ratio}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">Users Affected</span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">{previewData.data.totalUsersAffected}</span>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                <thead className="bg-slate-50 dark:bg-gray-800/80">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">User ID</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Current Holding</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Additional Qty</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">New Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-gray-900">
                  {previewData.data.preview.slice(0, 10).map((item, index) => (
                    <tr key={index} className="hover:bg-slate-50/70 dark:hover:bg-gray-800/40 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white tabular-nums">#{item.userId}</td>
                      <td className="px-4 py-3 text-sm text-right text-gray-600 dark:text-gray-300 tabular-nums">{item.currentHolding}</td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {item.additionalQty !== undefined ? `+${item.additionalQty}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-bold text-gray-900 dark:text-white tabular-nums">{item.newTotalQty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm shadow-emerald-600/20 disabled:opacity-50 transition-all"
              onClick={handleSubmit}
              disabled={isLoading}
            >
              {isLoading ? "Processing..." : "Apply Corporate Action"}
            </button>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && historyData && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-99999">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b dark:border-gray-700">
              <div>
                <h3 className="text-xl font-bold">Corporate Action History</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {historyData.data.stockName}
                </p>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {isLoadingHistory ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 dark:border-white mx-auto"></div>
                    <p className="mt-4 text-gray-600 dark:text-gray-400">Loading history...</p>
                  </div>
                </div>
              ) : historyData.data.totalActions === 0 ? (
                <div className="text-center py-12">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="mt-4 text-gray-600 dark:text-gray-400">
                    No corporate actions found for this stock
                  </p>
                </div>
              ) : (
                <>
                  {/* Latest Action Highlight */}
                  {historyData.data.latestAction && (
                    <div className="mb-6 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg border-2 border-gray-200">
                      <div className="flex items-center gap-2 mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-900 dark:text-gray-100" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <p className="text-sm text-gray-900 dark:text-gray-100 font-semibold">
                          LATEST ACTION
                        </p>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Type</p>
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getActionTypeBadgeColor(historyData.data.latestAction.actionType)}`}>
                            {getActionTypeLabel(historyData.data.latestAction.actionType)}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Date</p>
                          <p className="text-sm font-semibold">
                            {new Date(historyData.data.latestAction.actionDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Ratio</p>
                          <p className="text-sm font-semibold">{historyData.data.latestAction.ratio}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Users Affected</p>
                          <p className="text-sm font-semibold">{historyData.data.latestAction.totalUsersAffected}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Summary Stats */}
                  <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Total Corporate Actions</span>
                      <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                        {historyData.data.totalActions}
                      </span>
                    </div>
                  </div>

                  {/* Full History Table */}
                  <div className="border dark:border-gray-700 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-100 dark:bg-gray-800">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                              Date
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                              Action
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                              Ratio
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                              User ID
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                              Name
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                              Email
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                              Portfolio
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                              Qty Received
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                              Price
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                          {historyData.data.history.map((action, actionIndex) => (
                            action.users && action.users.length > 0 ? (
                              action.users.map((user, userIndex) => (
                                <tr key={`${actionIndex}-${userIndex}`} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                                  {userIndex === 0 && (
                                    <>
                                      <td className="px-4 py-3 text-sm border-r border-gray-300 dark:border-gray-600" rowSpan={action.users.length}>
                                        {new Date(action.actionDate).toLocaleDateString()}
                                      </td>
                                      <td className="px-4 py-3 text-sm border-r border-gray-300 dark:border-gray-600" rowSpan={action.users.length}>
                                        <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getActionTypeBadgeColor(action.actionType)}`}>
                                          {getActionTypeLabel(action.actionType)}
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 text-sm font-medium border-r border-gray-300 dark:border-gray-600" rowSpan={action.users.length}>
                                        {action.ratio}
                                      </td>
                                    </>
                                  )}
                                  <td className="px-4 py-3 text-sm">{user.userId}</td>
                                  <td className="px-4 py-3 text-sm">{user.userName}</td>
                                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{user.email}</td>
                                  <td className="px-4 py-3 text-sm">{user.portfolioId}</td>
                                  <td className="px-4 py-3 text-sm text-right font-semibold text-green-600 dark:text-green-400">
                                    {user.qtyReceived}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-right">₹{user.purchasePrice.toFixed(2)}</td>
                                </tr>
                              ))
                            ) : (
                              <tr key={actionIndex} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                                <td className="px-4 py-3 text-sm">
                                  {new Date(action.actionDate).toLocaleDateString()}
                                </td>
                                <td className="px-4 py-3 text-sm">
                                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getActionTypeBadgeColor(action.actionType)}`}>
                                    {getActionTypeLabel(action.actionType)}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm font-medium">{action.ratio}</td>
                                <td colSpan={6} className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 text-center">
                                  No user data available
                                </td>
                              </tr>
                            )
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800">
              <button
                onClick={() => setShowHistoryModal(false)}
                className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
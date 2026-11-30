import React, { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import PaRRVAPortfolioSyncModal from '@/components/parrva/PaRRVAPortfolioSyncModal';
import { getPortfolioComplianceStatus } from '@/utils/parrvaStorage';


interface AssetClass {    
  [key: string]: number; 
}

interface PortfolioStockField {
  weight: string;
  recommendationStock?: number;
}

interface AssetClassStock {   
  [key: string]: PortfolioStockField[];
}
export interface Portfolio {
  id: number;
  portfolioName: string;
  planId: string;
  goalId: string;
  packageId: string;
  termId: string;
  riskScore: string;
  investMentType: string;
  minimumInvestment: string
  fundType: number;
  orderAmount: string;
  goalName: string | null;
  packageName: string | null;  
  stockIds: string;
  weights: string; 
  assetClass: AssetClass | string;
  assetClassStock: AssetClassStock | string;  
  portfolioType: string; 
  planType: string;
} 

export interface PortfolioTableProps {
  portfolios: Portfolio[];
  error: string | null;
  getPlanName: (id: number) => string;
  getPlanTermName: (id: number) => string;
  onRefresh?: () => void;
}

const formatCurrency = (value: string | number): string => {
  const numValue = typeof value === 'string' ? parseFloat(value) : value;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(numValue);
};

const hasInvalidWeightsSum = (portfolio: Portfolio): boolean => {
  let assetClass: AssetClass = {};
  if (typeof portfolio.assetClass === 'string') {
    try {
      assetClass = JSON.parse(portfolio.assetClass);
    } catch {
      assetClass = {};
    }
  } else if (portfolio.assetClass && typeof portfolio.assetClass === 'object') {
    assetClass = portfolio.assetClass;
  }
  
  let assetClassStock: AssetClassStock = {};
  if (typeof portfolio.assetClassStock === 'string') {
    try {
      assetClassStock = JSON.parse(portfolio.assetClassStock);
    } catch {
      assetClassStock = {};
    }
  } else if (portfolio.assetClassStock && typeof portfolio.assetClassStock === 'object') {
    assetClassStock = portfolio.assetClassStock;
  }

  if (!assetClass || !assetClassStock) return false;

  const activeCategories = Object.keys(assetClass);
  if (activeCategories.length === 0) return false;

  for (const category of activeCategories) {
    const fields = assetClassStock[category] || [];
    if (!Array.isArray(fields)) continue;

    const currentSum = fields.reduce((sum: number, f: PortfolioStockField) => {
      if (f.recommendationStock === 2 || f.recommendationStock === 3) {
        return sum;
      }
      return sum + (parseFloat(f.weight) || 0);
    }, 0);

    if (Math.abs(currentSum - 100) > 0.001) {
      return true;
    }
  }

  return false;
};

export default function PortfolioListTableNew({ portfolios, error, getPlanName, getPlanTermName, onRefresh }: PortfolioTableProps) {
  const router = useRouter();
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [currentPortfolio, setCurrentPortfolio] = useState<Portfolio | null>(null);

  const handleEdit = (portfolio: Portfolio) => { 
    router.push(`/portfolio-new/edit/${portfolio.id}`);
  };

  const handleClone = (portfolio: Portfolio) => { 
    router.push(`/portfolio-new/clone/${portfolio.id}`);
  };

  const handleSyncPaRRVA = (portfolio: Portfolio) => {
    setCurrentPortfolio({ ...portfolio });
    setIsSyncModalOpen(true);
  };

  const handleSyncModalClose = () => {
    setIsSyncModalOpen(false);
    setCurrentPortfolio(null);
  };


  const getAuthToken = () => {
      const cookies = document.cookie.split(';');
      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i].trim();
        if (cookie.startsWith('authToken=')) {
          return cookie.substring('authToken='.length, cookie.length);
        }
      }
      return '';
    };
  
    const handleDelete = async (id: number) => {
      if (!confirm('Are you sure you want to delete this portfolio?')) return;
      
      try {
        const apiUrl = process.env.NEXT_PUBLIC_STOCK_API_URL;
        const endpoint = `${process.env.NEXT_PUBLIC_ADD_PORTFOLIO_ENDPOINT || '/portfolio'}/${id}`;
        const authToken = getAuthToken();
        if (!authToken) {
          toast.error('Authentication token not found. Please log in again.');
          return;
        }
        const response = await fetch(`${apiUrl}${endpoint}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
        });
        

        if (!response.ok) {
          throw new Error('Failed to delete portfolio');
        }
        
        toast.success('Portfolio deleted successfully');
        onRefresh?.(); 
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to delete portfolio');
      }
    }

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[1102px]">
          {error && <p className="text-red-500 p-4">{error}</p>}
          {!error && portfolios.length > 0 ? (
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Portfolio Name
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Goal Name
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Package Name
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Plan Name
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Term Name
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Minimum Investment
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Order Amount
                  </TableCell>                  
                  <TableCell isHeader className="px-5 py-3 font-bold text-gray-900 text-start text-theme-xs dark:text-gray-400">
                    Action
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {portfolios.map((portfolio, index) => {
                  return (
                    <TableRow key={portfolio.id || index}>
                      <TableCell className="px-5 py-4 sm:px-6 text-start">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-gray-900 dark:text-white">
                              {portfolio.portfolioName || 'N/A'}
                            </span>
                            {portfolio.id !== undefined && portfolio.id !== null && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700">
                                ID: {portfolio.id}
                              </span>
                            )}
                          </div>
                          {(Number(portfolio.planId) === 4 || (Number(portfolio.id) >= 72 && Number(portfolio.id) <= 80)) && (
                            <div className="flex items-center gap-1 mt-0.5">
                              {(() => {
                                const compliance = getPortfolioComplianceStatus(portfolio.id, portfolio.portfolioName);
                                if (compliance?.status === 'SYNCED') {
                                  return (
                                    <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                      PDC Compliant ✓
                                    </span>
                                  );
                                }
                                return (
                                  <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                    PDC Sync Pending
                                  </span>
                                );
                              })()}
                            </div>
                          )}
                          {hasInvalidWeightsSum(portfolio) && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 dark:text-red-400">
                              <svg className="w-3.5 h-3.5 text-red-500 dark:text-red-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                              Individual weights sum is not 100%
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-5 py-4 sm:px-6 text-start">
                        {portfolio.goalName || 'N/A'}
                      </TableCell>
                      <TableCell className="px-5 py-4 sm:px-6 text-start">
                        {portfolio.packageName || 'N/A'}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        {getPlanName(Number(portfolio.planId))}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        {getPlanTermName(Number(portfolio.termId))}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        {formatCurrency(portfolio.minimumInvestment)}
                      </TableCell>                      
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">                        
                        {formatCurrency(portfolio.orderAmount)}
                      </TableCell>                   
                      <TableCell className="px-4 py-3">
                        <div className="flex gap-2">                        
                          {(Number(portfolio.planId) === 4 || (Number(portfolio.id) >= 72 && Number(portfolio.id) <= 80)) && (
                            <button
                              onClick={() => handleSyncPaRRVA(portfolio)} 
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-theme-xs font-semibold text-emerald-700 shadow-theme-xs hover:bg-emerald-100 hover:text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                              aria-label={`Sync ${portfolio.portfolioName} with PaRRVA PDC`}
                            >
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                              PDC Sync
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleClone(portfolio)}
                            title={`Clone ${portfolio.portfolioName}`}
                            aria-label={`Clone ${portfolio.portfolioName}`}
                            className="w-8 h-8 rounded-lg inline-flex items-center justify-center border border-slate-200 dark:border-gray-700 bg-slate-50/80 dark:bg-gray-800/80 text-slate-600 dark:text-gray-300 hover:bg-gray-900 hover:text-white hover:border-gray-900 dark:hover:bg-white dark:hover:text-gray-900 dark:hover:border-white transition-all duration-150 shadow-2xs"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                              <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEdit(portfolio)}
                            title={`Edit ${portfolio.portfolioName}`}
                            aria-label={`Edit ${portfolio.portfolioName}`}
                            className="w-8 h-8 rounded-lg inline-flex items-center justify-center border border-gray-200 dark:border-gray-700 bg-gray-100/80 dark:bg-gray-800 text-gray-900 dark:text-gray-100 hover:bg-gray-900 hover:text-white hover:border-gray-900 dark:hover:bg-white dark:hover:text-gray-900 dark:hover:border-white transition-all duration-150 shadow-2xs"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(portfolio.id)}
                            title={`Delete ${portfolio.portfolioName}`}
                            aria-label={`Delete ${portfolio.portfolioName}`}
                            className="w-8 h-8 rounded-lg inline-flex items-center justify-center border border-rose-200/90 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white hover:border-rose-600 dark:hover:bg-rose-600 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150 shadow-2xs"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                              <line x1="10" y1="11" x2="10" y2="17" />
                              <line x1="14" y1="11" x2="14" y2="17" />
                            </svg>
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
              <div className="m-4">
                <p>No Portfolio found.</p>
              </div>             
            )
          )}
        </div>
      </div>
      
      {/* PaRRVA PDC Portfolio Sync Modal */}
      <PaRRVAPortfolioSyncModal
        isOpen={isSyncModalOpen}
        onClose={handleSyncModalClose}
        portfolio={currentPortfolio}
        onSuccess={() => {
          onRefresh?.();
        }}
      />
    </div>
  );
}

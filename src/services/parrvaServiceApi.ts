import Cookies from 'js-cookie';

export interface PortfolioModelItem {
  ISIN: string; // contains ticker e.g. "RELIANCE"
  Weightage: number;
  ExchangeName?: 'NSE' | 'BSE';
  IfMutualFund?: 'NO' | 'YES';
  Symbol?: string;
  CompanyName?: string;
  recommendationStock?: number;
  isHold?: boolean;
}

export interface SyncPortfolioPayload {
  productName?: 'savestment' | string;
  portfolioName: string;
  portfolioType?: 'Equity' | string;
  stopPortfolio?: 'NO' | 'YES' | 'No' | 'Yes';
  StopPortfolio?: 'NO' | 'YES' | 'No' | 'Yes';
  details: PortfolioModelItem[];
}

export interface SyncStockCallPayload {
  productName?: 'savestment' | string;
  callType?: 'SINGLE_STOCK' | 'INTRADAY' | 'DERIVATIVES';
  action: 'BUY' | 'SELL';
  symbol: string;
  ticker?: string;
  isin?: string;
  exchange?: 'NSE' | 'BSE' | 'NFO';
  entryPrice: number;
  targetPrice: number;
  stopLoss: number;
  quantityOrLot?: number;
  timeHorizon?: string;
}

export interface SyncStrategyPayload {
  productName?: 'savestment' | string;
  strategyName: string;
  action: 'BUY' | 'SELL';
  symbol: string;
  exchange?: 'NSE' | 'BSE' | 'NFO';
  entryPrice: number;
  targetPrice: number;
  stopLoss: number;
  quantityOrLot?: number;
  timeHorizon?: string;
}

export interface APIResponse<T = unknown> {
  status?: number;
  success?: boolean;
  message?: string;
  data: T;
  [key: string]: unknown;
}

abstract class APIClient {
  protected get authToken(): string {
    return Cookies.get('authToken') || '';
  }

  protected get baseHeaders(): HeadersInit {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.authToken}`,
    };
  }

  protected async handleResponse<T>(response: Response): Promise<T> {
    if (response.status === 401) {
      Cookies.remove('authToken');
      if (typeof window !== 'undefined') {
        window.location.href = '/signin';
      }
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Request failed with status ${response.status}`);
    }

    return response.json();
  }

  protected async request<T>(method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', url: string, body?: unknown): Promise<T> {
    const options: RequestInit = {
      method,
      headers: this.baseHeaders,
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);
    return this.handleResponse<T>(response);
  }

  protected async get<T>(url: string): Promise<T> {
    return this.request<T>('GET', url);
  }

  protected async post<T>(url: string, body: unknown): Promise<T> {
    return this.request<T>('POST', url, body);
  }
}

class PaRRVAServiceApi extends APIClient {
  private get baseUrl(): string {
    const url = process.env.NEXT_PUBLIC_STOCK_API_URL || process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:5000';
    return url.replace(/\/+$/, '');
  }

  private get baseEndpoint(): string {
    return `${this.baseUrl}/parrva`;
  }

  /**
   * 1. 📊 Sync Model Portfolio to NSE PDC (with savestment, Equity, NO, ISIN, IfMutualFund: NO)
   */
  async syncPortfolio(payload: SyncPortfolioPayload): Promise<APIResponse<Record<string, unknown>>> {
    try {
      // Filter out holdings with 0 or negative weight, or marked as HOLD (recommendationStock === 2 or isHold)
      const validDetails = (payload.details || []).filter((item) => {
        const weight = Number(item.Weightage);
        if (isNaN(weight) || weight <= 0) return false;
        if (Number(item.recommendationStock) === 2 || item.isHold) return false;
        return true;
      });

      if (validDetails.length === 0) {
        throw new Error('No valid securities to sync. Holdings must have weightage > 0 and cannot be Hold securities.');
      }

      // Defensive pre-validation: never hit API if ISIN is empty
      for (const item of validDetails) {
        const isin = (item.ISIN || '').trim();
        const label = (item.Symbol || item.CompanyName || 'holding').trim();
        if (!isin) {
          throw new Error(`ISIN should not be empty for "${label}". API call aborted.`);
        }
      }

      // Total weight of valid details to normalize weights to 1.0 (100%)
      const totalWeight = validDetails.reduce((sum, item) => sum + Number(item.Weightage), 0);

      const stopVal = (payload.StopPortfolio || payload.stopPortfolio || 'NO').toUpperCase() === 'YES' ? 'YES' : 'NO';
      const formattedPayload = {
        productName: payload.productName || 'savestment',
        ProductName: payload.productName || 'savestment',
        portfolioName: payload.portfolioName,
        PortfolioName: payload.portfolioName,
        portfolioType: payload.portfolioType || 'Equity',
        PortfolioType: payload.portfolioType || 'Equity',
        stopPortfolio: stopVal,
        StopPortfolio: stopVal,
        isLive: true,
        environment: 'production',
        details: validDetails.map((item) => {
          const ratio = totalWeight > 0 ? (Number(item.Weightage) / totalWeight) : (Number(item.Weightage) / 100);
          return {
            ISIN: item.ISIN ? item.ISIN.trim().toUpperCase() : '',
            Weightage: Number(ratio.toFixed(6)),
            ExchangeName: item.ExchangeName || 'NSE',
            IfMutualFund: item.IfMutualFund || 'NO',
            Symbol: item.Symbol || '',
            CompanyName: item.CompanyName || '',
          };
        }),
      };

      return await this.post<APIResponse<Record<string, unknown>>>(`${this.baseEndpoint}/sync/portfolio`, formattedPayload);
    } catch (error: unknown) {
      console.error('Error syncing portfolio to PaRRVA PDC:', error);
      throw error;
    }
  }

  /**
   * 2. ⚡ Sync Single Stock Advisory Call to NSE PDC
   */
  async syncSingleStock(payload: SyncStockCallPayload): Promise<APIResponse<Record<string, unknown>>> {
    try {
      const stockTicker = payload.ticker || payload.symbol || payload.isin || 'RELIANCE';
      const formattedPayload = {
        productName: payload.productName || 'savestment',
        callType: payload.callType || 'SINGLE_STOCK',
        action: payload.action || 'BUY',
        symbol: stockTicker,
        ticker: stockTicker,
        isin: stockTicker,
        exchange: payload.exchange || 'NSE',
        entryPrice: Number(payload.entryPrice),
        targetPrice: Number(payload.targetPrice),
        stopLoss: Number(payload.stopLoss),
        quantityOrLot: Number(payload.quantityOrLot || 100),
        timeHorizon: payload.timeHorizon || '1-3 Months',
      };

      return await this.post<APIResponse<Record<string, unknown>>>(`${this.baseEndpoint}/sync/stock-call`, formattedPayload);
    } catch (error: unknown) {
      console.error('Error syncing single stock call to PaRRVA PDC:', error);
      throw error;
    }
  }

  /**
   * 3. 🤖 Sync Quantitative / Multi-Leg Strategy to NSE PDC
   */
  async syncStrategy(payload: SyncStrategyPayload): Promise<APIResponse<Record<string, unknown>>> {
    try {
      const formattedPayload = {
        productName: payload.productName || 'savestment',
        strategyName: payload.strategyName,
        action: payload.action || 'BUY',
        symbol: payload.symbol,
        exchange: payload.exchange || 'NSE',
        entryPrice: Number(payload.entryPrice),
        targetPrice: Number(payload.targetPrice),
        stopLoss: Number(payload.stopLoss),
        quantityOrLot: Number(payload.quantityOrLot || 50),
        timeHorizon: payload.timeHorizon || 'Weekly',
      };

      return await this.post<APIResponse<Record<string, unknown>>>(`${this.baseEndpoint}/sync/strategy`, formattedPayload);
    } catch (error: unknown) {
      console.error('Error syncing strategy to PaRRVA PDC:', error);
      throw error;
    }
  }

  /**
   * 4. 📜 Generate Certified Performance Report from CarePaRRVA
   */
  async generateReport(reportType: 'PORTFOLIO' | 'SINGLESTOCK' | 'STRATEGY' = 'PORTFOLIO', format: 'PDF' | 'PNG' | 'QR' = 'PDF'): Promise<APIResponse<Record<string, unknown>>> {
    try {
      return await this.post<APIResponse<Record<string, unknown>>>(`${this.baseEndpoint}/report/generate`, {
        reportType,
        reportFormat: format,
        dataType: 'LATEST_DATA',
        isHistorical: 'TRUE',
        isLive: true,
      });
    } catch (error: unknown) {
      console.error('Error generating PaRRVA report:', error);
      throw error;
    }
  }

  /**
   * 5. 🛡️ Get Recent Audit Logs
   */
  async getAuditLogs(): Promise<APIResponse<Record<string, unknown>>> {
    try {
      return await this.get<APIResponse<Record<string, unknown>>>(`${this.baseEndpoint}/audit-logs`);
    } catch (error: unknown) {
      console.error('Error fetching PaRRVA audit logs:', error);
      throw error;
    }
  }
}

export const parrvaServiceApi = new PaRRVAServiceApi();

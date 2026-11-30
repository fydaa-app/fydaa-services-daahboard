// FILE: components/user-detail/UserTab.tsx
"use client";
import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import Badge from "../ui/badge/Badge";
import PerformanceXIRRTable from "../tables/PerformanceXIRRTable";
import { xirrService, XIRRTableData } from "@/services/xirrService";
import {
  getUserDeletionEligibility,
  deactivateUser,
} from "@/services/userServiceApi";
import ConfirmationDialog from "../ui/dialog/ConfirmationDialog";
import SearchableSelect from "../form/SearchableSelect";

// Import tab components
import FydaaPortfolioTab from "./tabs/FydaaPortfolioTab";
import SavestmentPortfolioTab from "./tabs/SavestmentPortfolioTab";
import TransactionTab from "./tabs/TransactionTab";
import FydaaMutualFundTransactionTab from "./tabs/FydaaMutualFundTransactionTab";
import SubscriptionTab from "./tabs/SubscriptionTab";
import FydaaStocksTab from "./tabs/FydaaStocksTab";
import SavestmentStocksTab from "./tabs/SavestmentStocksTab";
import ProfileTab from "./tabs/ProfileTab";
import ReportsTab from "./tabs/ReportsTab";
import PaymentsTab from "./tabs/PaymentsTab";
import PendingActionTab from "./tabs/PendingActionTab";
import AccountsTab from "./tabs/AccountsTab";
import ExternalHoldingsTab from "./tabs/ExternalHoldingsTab";

// Interfaces

interface Goal {
  id: number;
  name: string;
  termId: number;
  feePricing: string;
  tenureMin: number;
  tenureMax: number;
  goalAmountMin: string;
  goalAmountMax: string;
  brandName: string | null;
  discount: string;
  imageUrl: string;
  recommendationUrl: string | null;
  iconUrl: string | null;
  pendingUrl: string;
  description: string;
  items: Array<{
    image: string;
    title: string;
    description: string;
  }>;
  suggestion: string | null;
  recommendations: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

interface SipDetails {
  id: number;
  userId: number;
  portfolioId: number;
  goalId: number;
  feePricing: number;
  planId: number | null;
  sipTenure: number;
  sipName: string;
  userSipName: string | null;
  sipAmount: number;
  goalAmount: number;
  autoRenewDate: string;
  startDate: string;
  sipDate: string;
  endDate: string;
  status: string;
  paymentStatus: number;
  isRegister: boolean;
  isProgress: boolean;
  isAllocation: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

interface Address {
  addressLine1: string;
  addressLine2?: string;
}

interface UserGoal {
  sipAmount: number;
  goalAmount: number;
  timePeriod: number;
  interestRate: number;
}

interface UserDetails {
  id: number;
  firstName: string;
  lastName: string;
  referredBy: string | null;
  referralCode: string;
  deeplink: string | null;
  callingCode: string;
  mobileNumber: string;
  email: string;
  panStatus: string;
  total_investment: number;
  current_balance: number;
  userRole: string;
  country: string;
  state: string;
  city: string;
  pincode: string;
  gender: string;
  dob: string;
  address: Address;
  userGoal: UserGoal;
  subscription_date: string;
  main_subscription_status: number;
  fromApp: string;
  old_user?: number;
}

interface Subscription {
  plan_id: number;
  plan_name: string;
}

export interface Transaction {
  transactionId: string;
  orderType: 'BUY' | 'SELL';
  portfolioId: number;
  totalAmount: number;
  totalTradeQty: string | number;
  createdAt: string;
  orderStatus?: string;
  status?: string;
  tradeStatus?: string;
  stockStatus?: string;
  details?: Array<{
    id?: number;
    orderId?: number;
    stockId?: number;
    stockName?: string;
    ticker?: string;
    quantity?: number | string;
    price?: number | string;
    amount?: number | string;
    status?: string;
    [key: string]: unknown;
  }>;
  [key: string]: unknown;
}

interface StockDetails {
  portfolioName: string;
  portfolioId: number;
  stockName: string;
  capType: string;
  stockType: string;
  sector: number;
  ticker: string;
  ltp: string;
  balanceQty: number;
  totalQty: number;
  averagePrice: number;
  unrealizedReturn: number;
  realizedReturn: number;
  totalProfit: number;
  investedValue: number;
  currentValue: number;
  stockId: number;
}

interface PortfolioDetails {
  portfolioId: number;
  portfolioName: string;
  currentValue: number;
  unrealizedReturn: number;
  realizedReturn: number;
  totalProfit: number;
  stocks: StockDetails[];
  totalInvestedValue: number;
}

interface StockOrder {
  stockId: number;
  buyQuantity: string;
  sellQuantity: string;
  quantityDifference: string;
  totalValue: number;
  avgValue: number;
  netValue: number;
  'stock.stockName': string;
  'stock.ticker': string;
}

interface MutualFundStock {
  portfolioName: string;
  portfolioId: number | null;
  sipId?: number | null;
  lumpsumId?: number | null;
  stockName: string;
  capType: string;
  stockType: string;
  sector: number;
  ticker: string;
  ltp: string | number;
  balanceQty: number;
  totalQty: number;
  averagePrice: number;
  unrealizedReturn: number;
  realizedReturn: number;
  totalProfit: number;
  investedValue: number;
  currentValue: number;
  stockId: number;
  origin?: "finprim" | "manual";
  transactable?: boolean;
  source?: string;
  folioNumber?: string;
  arnCode?: string;
  asOn?: string | null;
  nav?: number;
  goalId?: number | null;
  goalName?: string | null;
}

interface MutualFundDetail {
  portfolioId: number | null;
  portfolioName: string;
  sipId?: number | null;
  lumpsumId?: number | null;
  currentValue: number;
  unrealizedReturn: number;
  realizedReturn: number;
  totalProfit: number;
  mutualFunds: MutualFundStock[];
  goal: Goal[];
  sip: SipDetails[];
  lumpsum?: unknown[];
}

interface ReferralDetails {
  firstName: string;
  lastName: string;
  callingCode: string;
  mobileNumber: string;
}

interface Advisor {
  id: number;
  name: string;
  email: string;
  mobile: string;
  age: number;
  experienceInYears: number;
  description: string;
  photo: string;
  attachment1: string;
  attachment2: string;
}

interface RelationshipManager {
  id: number;
  name: string;
  email: string;
  mobileNumber: string;
  description: string;
  type: string;
  photo: string | null;
}

interface MutualFundTransaction {
  transactionId: string;
  userId: number;
  userInfo: {
    firstName: string;
    lastName: string;
    email: string | null;
  };
  sipId: number;
  totalOrders: number;
  successfulOrders: number;
  failedOrders: number;
  submittedOrders: number;
  totalAmount: number;
  processedAmount: number;
  status: string;
  createdAt: string;
  orders: Array<{
    id: number;
    scheme: string;
    schemeName: string;
    state: string;
    amount: number;
    processed_amount: number;
    failure_code: string | null;
    last_error: string | null;
  }>;
}

interface UserTabProps {
  userDetails: UserDetails;
  portfolioDetails: PortfolioDetails[];
  mutualFundDetails: MutualFundDetail[];
  transactions: Transaction[];
  subscriptions: Subscription[];
  stockOrders: StockOrder[];
  referralDetails: ReferralDetails;
  advisor: Advisor;
  relationshipManager: RelationshipManager;
  transactionsMF?: MutualFundTransaction[];
  /** Called after user is successfully deactivated; if not provided, navigates to /userlist */
  onDeactivateSuccess?: () => void;
}

interface OrderData {
  id?: string;
  entity?: string;
  amount?: number;
  currency?: string;
  status?: string;
  created_at?: number;
  token?: {
    method?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

interface PaymentData {
  id?: string;
  entity?: string;
  amount?: number;
  currency?: string;
  status?: string;
  method?: string;
  vpa?: string;
  created_at?: number;
  [key: string]: unknown;
}

interface OneTimePayment {
  id: number;
  user_id: number;
  orderId: string;
  paymentId: string | null;
  amount: string;
  paymentStatus: string;
  type: string;
  createdAt: string;
  orderData: OrderData;
  paymentData: PaymentData;
}

interface PaymentOrder {
  id: number;
  userId: number;
  orderId: string;
  paymentId: string | null;
  amount: number;
  paymentStatus: string;
  createdAt: string;
  orderData: OrderData;
  paymentData: PaymentData;
}

interface CombinedPayment {
  id: number;
  orderId: string;
  paymentId: string | null;
  amount: number;
  paymentStatus: string;
  type: string;
  paymentType: 'one_time' | 'subscription';
  createdAt: string;
  paymentData: PaymentData;
  orderData: OrderData;
}

interface PaymentDetails {
  payments: CombinedPayment[];
  totalPayments: number;
  totalAmount: number;
}

interface Employee {
  id: number;
  name: string;
  referralCode: string;
}

interface Partner {
  id: number;
  name: string;
  referralCode: string;
  euinNumber?: string;
}

export default function UserTab({
  userDetails,
  portfolioDetails,
  mutualFundDetails,
  transactions,
  subscriptions,
  stockOrders,
  referralDetails,
  advisor,
  relationshipManager,
  transactionsMF,
  onDeactivateSuccess
}: UserTabProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>('Portfolio');
  const [downloading, setDownloading] = useState<string | null>(null);
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [processingDownload, setProcessingDownload] = useState<string | null>(null);
  const [sendingEmail, setSendingEmail] = useState<string | null>(null);
  const [showReferralMapping, setShowReferralMapping] = useState(false);
  const [referralSource, setReferralSource] = useState<'employee' | 'partner'>('employee');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null);
  const [selectedPartnerId, setSelectedPartnerId] = useState<number | null>(null);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [loadingPartners, setLoadingPartners] = useState(false);
  const [mappingReferral, setMappingReferral] = useState(false);

  // State variables for advisor and RM
  const [showAdvisorModal, setShowAdvisorModal] = useState(false);
  const [showRMModal, setShowRMModal] = useState(false);
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [relationshipManagers, setRelationshipManagers] = useState<RelationshipManager[]>([]);
  const [selectedAdvisorId, setSelectedAdvisorId] = useState<number | null>(null);
  const [selectedRMId, setSelectedRMId] = useState<number | null>(null);
  const [loadingAdvisors, setLoadingAdvisors] = useState(false);
  const [loadingRMs, setLoadingRMs] = useState(false);
  const [updatingAdvisor, setUpdatingAdvisor] = useState(false);
  const [updatingRM, setUpdatingRM] = useState(false);

  // State variables for XIRR data
  const [xirrData, setXirrData] = useState<XIRRTableData | null>(null);
  const [loadingXIRR, setLoadingXIRR] = useState(false);
  const [xirrError, setXirrError] = useState<string | null>(null);

  // State for deactivate user flow
  const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false);
  const [deactivateSuccessOpen, setDeactivateSuccessOpen] = useState(false);
  const [eligibilityResult, setEligibilityResult] = useState<{
    pendingSip: boolean;
    pendingDues: boolean;
    message: string;
  } | null>(null);
  const [loadingEligibility, setLoadingEligibility] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const goToUserList = () => {
    setDeactivateSuccessOpen(false);
    if (onDeactivateSuccess) {
      onDeactivateSuccess();
    } else {
      router.push("/userlist");
    }
  };

  // Format currency values
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(value);

  const handleDeactivateClick = async () => {
    try {
      setLoadingEligibility(true);
      setEligibilityResult(null);
      const result = await getUserDeletionEligibility(userDetails.id);
      setEligibilityResult(result);
      setDeactivateDialogOpen(true);
    } catch (err) {
      console.error("Error checking deletion eligibility:", err);
      alert(err instanceof Error ? err.message : "Failed to check eligibility. Please try again.");
    } finally {
      setLoadingEligibility(false);
    }
  };

  const handleDeactivateConfirm = async () => {
    try {
      setDeactivating(true);
      await deactivateUser(userDetails.id);
      setDeactivateDialogOpen(false);
      setEligibilityResult(null);
      setDeactivateSuccessOpen(true);
    } catch (err) {
      console.error("Error deactivating user:", err);
      alert(err instanceof Error ? err.message : "Failed to deactivate user. Please try again.");
    } finally {
      setDeactivating(false);
    }
  };

  const handleDeactivateDialogClose = () => {
    if (!deactivating) {
      setDeactivateDialogOpen(false);
      setEligibilityResult(null);
    }
  };

  const fetchEmployeesWithReferralCodes = async () => {
    try {
      setLoadingEmployees(true);
      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/employee-list?limit=100`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch employees');
      }

      const result = await response.json();

      if (result.success && result.data && result.data.employees) {
        const employeesWithReferralCodes = result.data.employees
          .filter((emp: Employee) => emp.referralCode)
          .map((emp: Employee) => ({
            id: emp.id,
            name: emp.name,
            referralCode: emp.referralCode
          }));

        setEmployees(employeesWithReferralCodes);
      } else {
        throw new Error('No employees found');
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast.error('Failed to fetch employees. Please try again.');
    } finally {
      setLoadingEmployees(false);
    }
  };

  const fetchPartnersWithReferralCodes = async () => {
    try {
      setLoadingPartners(true);
      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/partner-list?limit=100`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch partners');
      }

      const result = await response.json();

      if (result.success && result.data && result.data.partners) {
        const partnersWithReferralCodes = result.data.partners
          .filter((partner: Partner) => partner.referralCode)
          .map((partner: Partner) => ({
            id: partner.id,
            name: partner.name,
            referralCode: partner.referralCode,
            euinNumber: partner.euinNumber,
          }));

        setPartners(partnersWithReferralCodes);
      } else {
        throw new Error('No partners found');
      }
    } catch (error) {
      console.error('Error fetching partners:', error);
      toast.error('Failed to fetch partners. Please try again.');
    } finally {
      setLoadingPartners(false);
    }
  };

  const handleReferralSourceChange = (source: 'employee' | 'partner') => {
    setReferralSource(source);
    setSelectedEmployeeId(null);
    setSelectedPartnerId(null);

    if (source === 'employee' && employees.length === 0) {
      fetchEmployeesWithReferralCodes();
    }
    if (source === 'partner' && partners.length === 0) {
      fetchPartnersWithReferralCodes();
    }
  };

  const mapUserReferralCode = async () => {
    const selectedReferralCode =
      referralSource === 'employee'
        ? employees.find((emp) => emp.id === selectedEmployeeId)?.referralCode
        : partners.find((partner) => partner.id === selectedPartnerId)?.referralCode;

    if (!selectedReferralCode) {
      toast.error(
        referralSource === 'employee'
          ? 'Please select an employee first.'
          : 'Please select a partner first.'
      );
      return;
    }

    try {
      setMappingReferral(true);
      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/mapuser`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: userDetails.id,
            referralCode: selectedReferralCode
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to map referral code');
      }

      const result = await response.json();
      if (result.success) {
        toast.success('Referral code mapped successfully!');
        setShowReferralMapping(false);
        window.location.reload();
      } else {
        throw new Error(result.message || 'Failed to map referral code');
      }
    } catch (error) {
      console.error('Error mapping referral code:', error);
      toast.error(
        error instanceof Error
          ? error.message
          : 'Failed to map referral code'
      );
    } finally {
      setMappingReferral(false);
    }
  };

  const handleShowReferralMapping = () => {
    setShowReferralMapping(true);
    setReferralSource('employee');
    setSelectedEmployeeId(null);
    setSelectedPartnerId(null);
    if (employees.length === 0) {
      fetchEmployeesWithReferralCodes();
    }
  };

  // Fetch advisors list
  const fetchAdvisors = async () => {
    try {
      setLoadingAdvisors(true);
      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/getAdvisorList`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch advisors');
      }

      const result = await response.json();

      if (result.data) {
        setAdvisors(result.data.rows);
      } else {
        throw new Error('No advisors found');
      }
    } catch (error) {
      console.error('Error fetching advisors:', error);
      toast.error('Failed to fetch advisors. Please try again.');
    } finally {
      setLoadingAdvisors(false);
    }
  };

  // Fetch relationship managers list
  const fetchRelationshipManagers = async () => {
    try {
      setLoadingRMs(true);
      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/getRelationshipManagerList`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch relationship managers');
      }

      const result = await response.json();

      if (result.data) {
        setRelationshipManagers(result.data.rows);
      } else {
        throw new Error('No relationship managers found');
      }
    } catch (error) {
      console.error('Error fetching relationship managers:', error);
      toast.error('Failed to fetch relationship managers. Please try again.');
    } finally {
      setLoadingRMs(false);
    }
  };

  // Update advisor
  const updateAdvisor = async () => {
    if (!selectedAdvisorId) {
      toast.error('Please select an advisor first.');
      return;
    }

    try {
      setUpdatingAdvisor(true);
      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/updateAdvisorId/${userDetails.id}/${selectedAdvisorId}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update advisor');
      }

      const result = await response.json();
      if (result.success) {
        toast.success('Advisor updated successfully!');
        setShowAdvisorModal(false);
        window.location.reload();
      } else {
        throw new Error(result.message || 'Failed to update advisor');
      }
    } catch (error) {
      console.error('Error updating advisor:', error);
      toast.error(
        error instanceof Error
          ? error.message
          : 'Failed to update advisor'
      );
    } finally {
      setUpdatingAdvisor(false);
    }
  };

  // Update relationship manager
  const updateRelationshipManager = async () => {
    if (!selectedRMId) {
      toast.error('Please select a relationship manager first.');
      return;
    }

    try {
      setUpdatingRM(true);
      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/updateRelationshipManagerId/${userDetails.id}/${selectedRMId}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update relationship manager');
      }

      const result = await response.json();
      if (result.success) {
        toast.success('Relationship manager updated successfully!');
        setShowRMModal(false);
        window.location.reload();
      } else {
        throw new Error(result.message || 'Failed to update relationship manager');
      }
    } catch (error) {
      console.error('Error updating relationship manager:', error);
      toast.error(
        error instanceof Error
          ? error.message
          : 'Failed to update relationship manager'
      );
    } finally {
      setUpdatingRM(false);
    }
  };

  const handleShowAdvisorModal = () => {
    setShowAdvisorModal(true);
    if (advisors.length === 0) {
      fetchAdvisors();
    }
  };

  const handleShowRMModal = () => {
    setShowRMModal(true);
    if (relationshipManagers.length === 0) {
      fetchRelationshipManagers();
    }
  };

  const downloadRiskProfile = async () => {
    try {
      setDownloading('riskProfile');

      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_ONBOARDING_API_URL}risk-profile/downloadUserRiskProfilePdf/${userDetails.id}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to download risk profile PDF');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `risk-profile-${userDetails.firstName}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

    } catch (error) {
      console.error('Error downloading risk profile:', error);
      alert('Failed to download Risk Profile PDF. Please try again.');
    } finally {
      setDownloading(null);
    }
  };

  const downloadEsignAgreement = async () => {
    try {
      setDownloading('esignAgreement');

      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_ONBOARDING_API_URL}adahaar-esign/downloadEsignAgreement/${userDetails.id}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to download esign agreement PDF');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `esign-agreement-${userDetails.firstName}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

    } catch (error) {
      console.error('Error downloading esign agreement:', error);
      alert('Failed to download Esign Agreement PDF. Please try again.');
    } finally {
      setDownloading(null);
    }
  };

  const downloadPortfolioReport = async () => {
    try {
      setDownloading('portfolioReport');

      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_STOCK_API_URL}portfolio/downloadUserPortfolioPdf/${userDetails.id}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to download portfolio report PDF');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `portfolio-report-${userDetails.firstName}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      alert('Portfolio report PDF downloaded successfully!');

    } catch (error) {
      console.error('Error downloading portfolio report:', error);
      alert(`Failed to download portfolio report PDF: ${error}`);
    } finally {
      setDownloading(null);
    }
  };

  const sendPortfolioReportEmail = async () => {
    try {
      setSendingEmail('portfolioEmail');

      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_STOCK_API_URL}portfolio/send-email`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: userDetails.id
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to send portfolio report email');
      }

      const result = await response.json();
      if (result.success) {
        alert('Portfolio report email sent successfully!');
      } else {
        throw new Error(result.message || 'Failed to send portfolio report email');
      }
    } catch (error) {
      console.error('Error sending portfolio report email:', error);
      alert(`Failed to send portfolio report email: ${error}`);
    } finally {
      setSendingEmail(null);
    }
  };

  const getPaymentMethodDisplay = (payment: CombinedPayment): string => {
    const method = payment.paymentData?.method || payment.orderData?.token?.method || 'Unknown';
    switch (method.toLowerCase()) {
      case 'upi':
        return `UPI${payment.paymentData?.vpa ? ` (${payment.paymentData.vpa})` : ''}`;
      case 'card':
        return 'Card';
      case 'netbanking':
        return 'Net Banking';
      case 'wallet':
        return 'Wallet';
      case 'emandate':
        return 'E-Mandate';
      default:
        return method.charAt(0).toUpperCase() + method.slice(1);
    }
  };

  const fetchPaymentDetails = async () => {
    try {
      setLoadingPayments(true);
      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_PAYMENT_API_URL}/subscription/getUserPaymentDetails/${userDetails.id}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch payment details');
      }

      const result = await response.json();

      if (result.success && result.data) {
        const combinedPayments: CombinedPayment[] = [];

        if (result.data.one_time_payments) {
          result.data.one_time_payments.forEach((payment: OneTimePayment) => {
            combinedPayments.push({
              id: payment.id,
              orderId: payment.orderId,
              paymentId: payment.paymentId,
              amount: parseFloat(payment.amount),
              paymentStatus: payment.paymentStatus,
              type: payment.type,
              paymentType: 'one_time',
              createdAt: payment.createdAt,
              paymentData: payment.paymentData,
              orderData: payment.orderData
            });
          });
        }

        if (result.data.payments_order) {
          result.data.payments_order.forEach((payment: PaymentOrder) => {
            combinedPayments.push({
              id: payment.id,
              orderId: payment.orderId,
              paymentId: payment.paymentId,
              amount: payment.amount,
              paymentStatus: payment.paymentStatus,
              type: 'subscription',
              paymentType: 'subscription',
              createdAt: payment.createdAt,
              paymentData: payment.paymentData,
              orderData: payment.orderData
            });
          });
        }

        combinedPayments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        const totalPayments = combinedPayments.length;
        const totalAmount = combinedPayments.reduce((sum, payment) => sum + payment.amount, 0);

        setPaymentDetails({
          payments: combinedPayments,
          totalPayments,
          totalAmount,
        });
      } else {
        throw new Error(result.message || 'No payment data found');
      }
    } catch (error) {
      console.error('Error fetching payment details:', error);
      alert('Failed to fetch payment details. Please try again.');
    } finally {
      setLoadingPayments(false);
    }
  };

  const downloadInvoicePDF = async (paymentId: number, paymentType: string) => {
    try {
      setProcessingDownload(`invoice-${paymentId}`);
      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_PAYMENT_API_URL}/subscription/download-invoice-pdf/${userDetails.id}/${paymentId}/${paymentType}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to download invoice PDF');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice_${userDetails.id}_${paymentId}_${paymentType}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      alert('Invoice PDF downloaded successfully!');

    } catch (error) {
      console.error('Error downloading invoice PDF:', error);
      alert(`Failed to download invoice PDF: ${error}`);
    } finally {
      setProcessingDownload(null);
    }
  };

  const sendInvoiceEmail = async (paymentId: number, paymentType: string) => {
    try {
      setSendingEmail(`email-${paymentId}`);
      const authToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("authToken="))
        ?.split("=")[1] || "";

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_PAYMENT_API_URL}/subscription/send-invoice-email/${userDetails.id}/${paymentId}/${paymentType}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to send invoice email');
      }

      const result = await response.json();
      if (result.success) {
        alert('Invoice email sent successfully!');
      } else {
        throw new Error(result.message || 'Failed to send invoice email');
      }
    } catch (error) {
      console.error('Error sending invoice email:', error);
      alert(`Failed to send invoice email: ${error}`);
    } finally {
      setSendingEmail(null);
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab === 'Payments' && !paymentDetails) {
      fetchPaymentDetails();
    }
    // Fetch XIRR data when Portfolio tab is opened for Savestment users
    if (tab === 'Portfolio' && userDetails.fromApp?.toLowerCase() === 'savestment' && !xirrData) {
      fetchXIRRData();
    }
  };

  // Fetch XIRR data for Savestment users
  const fetchXIRRData = async () => {
    // Only fetch for Savestment users
    if (userDetails.fromApp?.toLowerCase() !== 'savestment') {
      return;
    }

    try {
      setLoadingXIRR(true);
      setXirrError(null);
      const data = await xirrService.getUserXIRR(userDetails.id);
      if (data) {
        setXirrData(data);
      } else {
        setXirrError('Failed to load XIRR data');
      }
    } catch (error) {
      console.error('Error fetching XIRR data:', error);
      setXirrError('Failed to load XIRR data');
    } finally {
      setLoadingXIRR(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'Portfolio' &&
      userDetails?.id &&
      userDetails.fromApp?.toLowerCase() === 'savestment') {
      fetchXIRRData();
    } else {
      setXirrData(null);
    }
    // eslint-disable-next-line
  }, [activeTab, userDetails?.id, userDetails.fromApp]);

  // Determine which portfolio/stock tabs to show based on user type
  const isFydaaUser = portfolioDetails.length > 0;
  const fullName = `${userDetails.firstName || ""} ${userDetails.lastName || ""}`.trim() || "User";
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0]?.toUpperCase())
    .slice(0, 2)
    .join("") || "U";

  const activeHoldings = isFydaaUser ? portfolioDetails : mutualFundDetails;
  const totalCurrentValue = activeHoldings.reduce((acc, item) => acc + (Number(item.currentValue) || 0), 0);
  const totalProfit = activeHoldings.reduce((acc, item) => acc + (Number(item.totalProfit) || 0), 0);
  const isActiveSub = userDetails.main_subscription_status === 1;
  const isNegativeBalance = (userDetails.current_balance || 0) < 0;

  const tabsList = [
    "Portfolio",
    "Transaction",
    "Subscription",
    isFydaaUser ? "Stock" : "Mutual Fund",
    "Payments",
    ...(userDetails.fromApp?.toLowerCase() === "savestment" ? ["Account Ledger"] : []),
    "Profile",
    "Reports",
    ...(isFydaaUser ? ["pending Actions"] : []),
  ];

  const handleCopyText = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  };

  const handleWhatsApp = () => {
    const cleanPhone = (userDetails.mobileNumber || "").replace(/[^0-9]/g, "");
    const code = (userDetails.callingCode || "91").replace(/[^0-9]/g, "");
    const text = encodeURIComponent(
      `Hello ${fullName}, this is from Fydaa Advisory Support regarding your account.`
    );
    window.open(`https://wa.me/${code}${cleanPhone}?text=${text}`, "_blank");
  };

  const panStatusLower = (userDetails.panStatus || "").toLowerCase();
  const isPanVerified = panStatusLower.includes("verif") || panStatusLower.includes("complet") || panStatusLower === "approved";

  const hasExternalHoldings = useMemo(() => {
    if (!mutualFundDetails?.length) return false;
    return mutualFundDetails.some((mf) =>
      mf.mutualFunds?.some((fund) => fund.origin === "manual")
    );
  }, [mutualFundDetails]);

  const tabs = useMemo(() => {
    const baseTabs = [
      "Portfolio",
      "Transaction",
      "Subscription",
      isFydaaUser ? "Stock" : "Mutual Fund",
      "Payments",
      ...(userDetails.fromApp?.toLowerCase() === "savestment" ? ["Account Ledger"] : []),
      "Profile",
      "Reports",
      ...(isFydaaUser ? ["pending Actions"] : []),
    ];
    if (hasExternalHoldings) {
      const stockIndex = baseTabs.indexOf(isFydaaUser ? "Stock" : "Mutual Fund");
      baseTabs.splice(stockIndex + 1, 0, "External Holdings");
    }
    return baseTabs;
  }, [isFydaaUser, userDetails.fromApp, hasExternalHoldings]);

  return (
    <div className="space-y-6">
      {/* Top Profile Hero Card */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xs">
        {/* Subtle top gradient bar */}
        <div className="h-2 bg-gradient-to-r from-gray-900 via-purple-600 to-emerald-500" />
        <div className="p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            {/* Avatar + Primary Identity */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="relative shrink-0">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-gray-900 to-purple-600 text-white font-bold flex items-center justify-center text-xl sm:text-2xl shadow-lg shadow-gray-900/15">
                  {initials}
                </div>
                <span
                  title={isActiveSub ? "Active Subscription" : "Inactive Subscription"}
                  className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white dark:border-gray-900 ${isActiveSub ? "bg-emerald-500" : "bg-gray-400"
                    }`}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                    {fullName}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${isPanVerified
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                        : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                      }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isPanVerified ? "bg-emerald-500" : "bg-amber-500"}`} />
                    PAN: {userDetails.panStatus || "Pending"}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${isActiveSub
                        ? "bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700"
                        : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border border-gray-200 dark:border-gray-700"
                      }`}
                  >
                    {isActiveSub ? "Subscribed" : "Free / Inactive"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500 dark:text-gray-400">
                  {userDetails.userRole && (
                    <span className="inline-flex items-center gap-1.5">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      {userDetails.userRole}
                    </span>
                  )}
                  {(userDetails.city || userDetails.country) && (
                    <span className="inline-flex items-center gap-1.5">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {[userDetails.city, userDetails.state, userDetails.country].filter(Boolean).join(", ")}
                    </span>
                  )}
                  {userDetails.referralCode && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(userDetails.referralCode, "Referral code")}
                      className="inline-flex items-center gap-1.5 font-mono text-xs px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                      title="Click to copy referral code"
                    >
                      Ref: {userDetails.referralCode}
                      <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleWhatsApp}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium shadow-xs transition-all"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.141 5.266-1.375c1.469.797 3.125 1.219 4.766 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.297-4.984-4.344-5.141-4.547-.141-.203-1.234-1.641-1.234-3.125 0-1.484.781-2.219 1.063-2.516.281-.297.609-.375.813-.375.203 0 .406 0 .578.016.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.094.203-.156.328-.297.5-.156.172-.313.391-.453.516-.141.141-.297.297-.125.594.172.297.766 1.266 1.641 2.047 1.125 1 2.078 1.313 2.375 1.469.297.141.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.141.281.094 1.766.828 2.063.984.297.141.5.219.578.344.078.125.078.719-.172 1.422z" />
                </svg>
                WhatsApp
              </button>

              <button
                type="button"
                onClick={handleShowAdvisorModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors"
              >
                {advisor ? "Change Advisor" : "Assign Advisor"}
              </button>

              {userDetails.old_user !== 1 && (
                <button
                  type="button"
                  onClick={handleDeactivateClick}
                  disabled={loadingEligibility}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/60 disabled:opacity-50 text-red-700 dark:text-red-400 text-sm font-medium transition-colors"
                >
                  {loadingEligibility ? "Checking..." : "Deactivate"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4-Card KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Investment
            </span>
            <span className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatCurrency(userDetails.total_investment || 0)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Lifetime invested capital
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Current Balance
            </span>
            <span
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${isNegativeBalance
                  ? "bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400"
                  : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
                }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </span>
          </div>
          <p
            className={`text-2xl font-bold ${isNegativeBalance ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-white"
              }`}
          >
            {formatCurrency(userDetails.current_balance || 0)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {isNegativeBalance ? "Outstanding negative balance" : "Available wallet / ledger balance"}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              {isFydaaUser ? "Portfolio Value" : "Mutual Fund Value"}
            </span>
            <span className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatCurrency(totalCurrentValue)}
          </p>
          <p className="text-xs mt-1 flex items-center gap-1.5">
            <span className="text-gray-500 dark:text-gray-400">{activeHoldings.length} active</span>
            <span className="text-gray-300 dark:text-gray-700">•</span>
            <span className={totalProfit >= 0 ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-red-600 dark:text-red-400 font-medium"}>
              {totalProfit >= 0 ? "+" : ""}{formatCurrency(totalProfit)} P&L
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Goal & Plan
            </span>
            <span className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white truncate">
            {subscriptions?.[0]?.plan_name || (isActiveSub ? "Active Plan" : "No Plan")}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {userDetails.userGoal?.sipAmount
              ? `SIP: ${formatCurrency(userDetails.userGoal.sipAmount)}/mo`
              : userDetails.subscription_date
                ? `Since ${new Date(userDetails.subscription_date).toLocaleDateString()}`
                : "No active SIP goal"}
          </p>
        </div>
      </div>

      {/* Main 12-Col Content Grid */}
      <div className="grid grid-cols-12 gap-5 md:gap-6">
        {/* Left Sidebar - Contact, Referral, Team */}
        <div className="col-span-12 xl:col-span-4 space-y-5">
          {/* Contact & Personal Card */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
              Contact & Personal Info
            </h3>
            <div className="space-y-3.5 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 dark:text-gray-500">Email</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100 break-all">
                    {userDetails.email || "—"}
                  </p>
                </div>
                {userDetails.email && (
                  <button
                    type="button"
                    onClick={() => handleCopyText(userDetails.email, "Email")}
                    className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
                    title="Copy email"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Mobile</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {userDetails.callingCode} {userDetails.mobileNumber || "—"}
                  </p>
                </div>
                {userDetails.mobileNumber && (
                  <button
                    type="button"
                    onClick={() => handleCopyText(`${userDetails.callingCode || ""} ${userDetails.mobileNumber}`, "Phone number")}
                    className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
                    title="Copy phone"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
                <div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Date of Birth</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {userDetails.dob ? new Date(userDetails.dob).toLocaleDateString() : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Gender</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100 capitalize">
                    {userDetails.gender || "—"}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                <p className="text-xs text-gray-400 dark:text-gray-500">Address</p>
                <p className="font-medium text-gray-900 dark:text-gray-100 mt-0.5 leading-relaxed">
                  {[
                    userDetails.address?.addressLine1,
                    userDetails.address?.addressLine2,
                    userDetails.city,
                    userDetails.state,
                    userDetails.pincode,
                    userDetails.country,
                  ]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Referral Information Card */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Referral Mapping
              </h3>
              {userDetails.referredBy && referralDetails ? (
                <Badge color="success">Mapped</Badge>
              ) : (
                <Badge color="warning">Pending</Badge>
              )}
            </div>

            {userDetails.referredBy && referralDetails ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/80 dark:border-gray-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500 dark:text-gray-400">Referred By</span>
                    <code className="px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-xs font-mono font-semibold">
                      {userDetails.referredBy}
                    </code>
                  </div>
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">
                    {referralDetails.firstName} {referralDetails.lastName}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 font-mono">
                    {referralDetails.callingCode} {referralDetails.mobileNumber}
                  </p>
                </div>
                <button
                  onClick={handleShowReferralMapping}
                  className="w-full px-4 py-2.5 bg-gray-900 hover:bg-black text-white dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-sm font-medium rounded-xl transition-colors shadow-xs"
                >
                  Map Different Referral Code
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  This user has not been mapped to an employee or partner referral code yet.
                </p>
                {!userDetails.referredBy && (
                  <button
                    onClick={handleShowReferralMapping}
                    className="w-full px-4 py-2.5 bg-gray-900 hover:bg-black text-white dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-sm font-medium rounded-xl transition-colors shadow-xs"
                  >
                    Map Referral Code
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Assigned Team Quick Card */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Assigned Team
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/70">
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 dark:text-gray-500">Advisor</p>
                  <p className="font-medium text-sm text-gray-900 dark:text-white truncate">
                    {advisor?.name || "Not Assigned"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleShowAdvisorModal}
                  className="shrink-0 text-xs font-semibold text-gray-900 dark:text-gray-100 hover:underline"
                >
                  {advisor ? "Change" : "Assign"}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/70">
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 dark:text-gray-500">Relationship Manager</p>
                  <p className="font-medium text-sm text-gray-900 dark:text-white truncate">
                    {relationshipManager?.name || "Not Assigned"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleShowRMModal}
                  className="shrink-0 text-xs font-semibold text-gray-900 dark:text-gray-100 hover:underline"
                >
                  {relationshipManager ? "Change" : "Assign"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Tabs Content */}
        <div className="col-span-12 xl:col-span-8 space-y-5">
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-xs">
            {/* Segmented Pill Tabs Navigation */}
            <div className="flex gap-1.5 overflow-x-auto pb-3 mb-5 border-b border-gray-100 dark:border-gray-800">
              {tabsList.map((tab) => {
                const isActive = activeTab === tab;
                const displayLabel = tab === "pending Actions" ? "Pending Actions" : tab;
                return (
                  <button
                    key={tab}
                    onClick={() => handleTabChange(tab)}
                    className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${isActive
                        ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-xs"
                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200"
                      }`}
                  >
                    {displayLabel}
                  </button>
                );
              })}
            </div>

            {/* Tabs Content */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.02]">

              {/* Portfolio Tab */}
              {activeTab === 'Portfolio' && (
                <>
                  {isFydaaUser ? (
                    <FydaaPortfolioTab
                      portfolioDetails={portfolioDetails.map(portfolio => ({
                        ...portfolio,
                        sipAmount: userDetails.userGoal?.sipAmount,
                        goalAmount: userDetails.userGoal?.goalAmount,
                        sipTenure: userDetails.userGoal?.timePeriod,
                        sipStatus: userDetails.main_subscription_status === 1 ? 'Active' : 'Inactive',
                      }))}
                      formatCurrency={formatCurrency}
                      downloading={downloading}
                      sendingEmail={sendingEmail}
                      downloadPortfolioReport={downloadPortfolioReport}
                      sendPortfolioReportEmail={sendPortfolioReportEmail}
                    />

                  ) : (
                    <>
                      <SavestmentPortfolioTab
                        mutualFundDetails={mutualFundDetails}
                        formatCurrency={formatCurrency}
                        downloading={downloading}
                        sendingEmail={sendingEmail}
                        downloadPortfolioReport={downloadPortfolioReport}
                        sendPortfolioReportEmail={sendPortfolioReportEmail}
                      />
                    </>
                  )}
                </>
              )}

              {/* Transaction Tab */}
              {activeTab === 'Transaction' && (
                <>
                  {userDetails.fromApp?.toLowerCase() === 'fydaa' && transactionsMF && transactionsMF.length > 0 ? (
                    <FydaaMutualFundTransactionTab
                      transactionsMF={transactionsMF}
                      formatCurrency={formatCurrency}
                    />
                  ) : transactions && transactions.length > 0 ? (
                    <TransactionTab
                      transactions={transactions}
                      formatCurrency={formatCurrency}
                    />
                  ) : transactionsMF && transactionsMF.length > 0 ? (
                    <FydaaMutualFundTransactionTab
                      transactionsMF={transactionsMF}
                      formatCurrency={formatCurrency}
                    />
                  ) : (
                    <div className="flex justify-center items-center py-12">
                      <div className="text-center">
                        <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                        </svg>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No Transactions Found</h3>
                        <p className="text-gray-500 dark:text-gray-400">You have not made any transactions yet.</p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Subscription Tab */}
              {activeTab === 'Subscription' && (
                <SubscriptionTab
                  subscriptions={subscriptions}
                  subscriptionDate={userDetails.subscription_date}
                  subscriptionStatus={userDetails.main_subscription_status}
                />
              )}

              {/* Stock Orders Tab */}
              {(activeTab === 'Stock' || activeTab === 'Mutual Fund') && (
                <>
                  {isFydaaUser ? (
                    <FydaaStocksTab
                      stockOrders={stockOrders}
                      formatCurrency={formatCurrency}
                    />
                  ) : (
                    <SavestmentStocksTab
                      mutualFundDetails={mutualFundDetails}
                      formatCurrency={formatCurrency}
                    />
                  )}
                </>
              )}

              {/* External Holdings Tab */}
              {activeTab === 'External Holdings' && (
                <ExternalHoldingsTab
                  mutualFundDetails={mutualFundDetails}
                  formatCurrency={formatCurrency}
                />
              )}

              {/* Payments Tab */}
              {activeTab === 'Payments' && (
                <PaymentsTab
                  loadingPayments={loadingPayments}
                  paymentDetails={paymentDetails}
                  formatCurrency={formatCurrency}
                  getPaymentMethodDisplay={getPaymentMethodDisplay}
                  processingDownload={processingDownload}
                  sendingEmail={sendingEmail}
                  downloadInvoicePDF={downloadInvoicePDF}
                  sendInvoiceEmail={sendInvoiceEmail}
                />
              )}

              {/* Accounts Tab */}
              {activeTab === 'Account Ledger' && (
                <AccountsTab
                  userId={userDetails.id}
                  authToken={
                    document.cookie
                      .split("; ")
                      .find((row) => row.startsWith("authToken="))
                      ?.split("=")[1] || ""
                  }
                />
              )}

              {/* Profile Tab */}
              {activeTab === 'Profile' && (
                <ProfileTab
                  userDetails={userDetails}
                  advisor={advisor}
                  relationshipManager={relationshipManager}
                  formatCurrency={formatCurrency}
                  handleShowAdvisorModal={handleShowAdvisorModal}
                  handleShowRMModal={handleShowRMModal}
                />
              )}

              {/* Reports Tab */}
              {activeTab === 'Reports' && (
                <ReportsTab
                  downloading={downloading}
                  downloadRiskProfile={downloadRiskProfile}
                  downloadEsignAgreement={downloadEsignAgreement}
                />
              )}

              {/*Pending action tab */}
              {activeTab === "pending Actions" && (
                <PendingActionTab
                  userId={userDetails.id}
                  planId={4}
                  authToken={
                    document.cookie
                      .split("; ")
                      .find((row) => row.startsWith("authToken="))
                      ?.split("=")[1] || ""
                  }
                  formatCurrency={formatCurrency}
                />
              )}

            </div>
          </div>
        </div>
      </div>

      {/* Deactivate user confirmation dialog */}
      <ConfirmationDialog
        isOpen={deactivateDialogOpen}
        onClose={handleDeactivateDialogClose}
        onConfirm={handleDeactivateConfirm}
        title="Deactivate User"
        message={
          eligibilityResult?.pendingSip || eligibilityResult?.pendingDues
            ? `${eligibilityResult?.message || ""} Do you still want to deactivate this user?`
            : "Are you sure you want to deactivate this user? This action may affect the user's access."
        }
        confirmText="Deactivate"
        cancelText="Cancel"
        variant="danger"
        isLoading={deactivating}
      />

      {/* Deactivate success dialog */}
      <ConfirmationDialog
        isOpen={deactivateSuccessOpen}
        onClose={goToUserList}
        onConfirm={goToUserList}
        title="Success"
        message="Successfully deactivated the user."
        confirmText="Back to User List"
        cancelText="Close"
        variant="info"
      />

      {/* Referral Mapping Modal */}
      {showReferralMapping && (
        <div className="fixed inset-0 bg-black-opacity flex items-center justify-center p-4 z-99999">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Map Referral Code
            </h3>
            <div className="flex mb-4 rounded-lg overflow-hidden border border-gray-300 dark:border-gray-600">
              <button
                type="button"
                onClick={() => handleReferralSourceChange('employee')}
                className={`flex-1 px-3 py-2 text-sm font-medium transition-colors ${referralSource === 'employee'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600'
                  }`}
              >
                Employee
              </button>
              <button
                type="button"
                onClick={() => handleReferralSourceChange('partner')}
                className={`flex-1 px-3 py-2 text-sm font-medium transition-colors ${referralSource === 'partner'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600'
                  }`}
              >
                Partner
              </button>
            </div>
            {(referralSource === 'employee' ? loadingEmployees : loadingPartners) ? (
              <div className="flex justify-center items-center py-8">
                <svg className="w-8 h-8 animate-spin text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
            ) : (
              <>
                {referralSource === 'employee' ? (
                  <SearchableSelect
                    value={selectedEmployeeId ? String(selectedEmployeeId) : ''}
                    onChange={(value) =>
                      setSelectedEmployeeId(value ? Number(value) : null)
                    }
                    placeholder="Select an employee"
                    searchPlaceholder="Search employee by name..."
                    options={employees.map((emp) => ({
                      value: String(emp.id),
                      label: `${emp.name} - ${emp.referralCode}`,
                    }))}
                  />
                ) : (
                  <SearchableSelect
                    value={selectedPartnerId ? String(selectedPartnerId) : ''}
                    onChange={(value) =>
                      setSelectedPartnerId(value ? Number(value) : null)
                    }
                    placeholder="Select a partner"
                    searchPlaceholder="Search partner by name..."
                    options={partners.map((partner) => ({
                      value: String(partner.id),
                      label: `${partner.name} - ${partner.referralCode}`,
                    }))}
                  />
                )}
                <div className="flex gap-2">
                  <button
                    onClick={mapUserReferralCode}
                    disabled={
                      mappingReferral ||
                      (referralSource === 'employee' ? !selectedEmployeeId : !selectedPartnerId)
                    }
                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                  >
                    {mappingReferral ? 'Mapping...' : 'Map'}
                  </button>
                  <button
                    onClick={() => setShowReferralMapping(false)}
                    className="flex-1 px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Advisor Modal */}
      {showAdvisorModal && (
        <div className="fixed inset-0 bg-black-opacity flex items-center justify-center p-4 z-99999">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Change Advisor
            </h3>
            {loadingAdvisors ? (
              <div className="flex justify-center items-center py-8">
                <svg className="w-8 h-8 animate-spin text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
            ) : (
              <>
                <SearchableSelect
                  value={selectedAdvisorId ? String(selectedAdvisorId) : ''}
                  onChange={(value) =>
                    setSelectedAdvisorId(value ? Number(value) : null)
                  }
                  placeholder="Select an advisor"
                  searchPlaceholder="Search advisor by name..."
                  options={advisors.map((adv) => ({
                    value: String(adv.id),
                    label: `${adv.name} - ${adv.email}`,
                  }))}
                />
                <div className="flex gap-2">
                  <button
                    onClick={updateAdvisor}
                    disabled={updatingAdvisor || !selectedAdvisorId}
                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                  >
                    {updatingAdvisor ? 'Updating...' : 'Update'}
                  </button>
                  <button
                    onClick={() => setShowAdvisorModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Relationship Manager Modal */}
      {showRMModal && (
        <div className="fixed inset-0 bg-black-opacity flex items-center justify-center p-4 z-99999">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Change Relationship Manager
            </h3>
            {loadingRMs ? (
              <div className="flex justify-center items-center py-8">
                <svg className="w-8 h-8 animate-spin text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
            ) : (
              <>
                <SearchableSelect
                  value={selectedRMId ? String(selectedRMId) : ''}
                  onChange={(value) =>
                    setSelectedRMId(value ? Number(value) : null)
                  }
                  placeholder="Select a relationship manager"
                  searchPlaceholder="Search RM by name..."
                  options={relationshipManagers.map((rm) => ({
                    value: String(rm.id),
                    label: `${rm.name} - ${rm.email}`,
                  }))}
                />
                <div className="flex gap-2">
                  <button
                    onClick={updateRelationshipManager}
                    disabled={updatingRM || !selectedRMId}
                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                  >
                    {updatingRM ? 'Updating...' : 'Update'}
                  </button>
                  <button
                    onClick={() => setShowRMModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {/* XIRR Performance Table - Only visible for Savestment users with valid data */}
      {activeTab === 'Portfolio' &&
        userDetails.fromApp?.toLowerCase() === 'savestment' &&
        xirrData &&
        xirrService.hasValidData(xirrData) && (
          <div className="w-full p-5 border border-gray-200 rounded-2xl bg-white dark:bg-gray-900 dark:border-gray-800 lg:p-6 shadow-xs">
            <div className="border-b border-gray-100 dark:border-white/[0.05] pb-4 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-200">Performance Metrics (XIRR)</h3>
            </div>
            <PerformanceXIRRTable
              portfolioXIRR={xirrData.portfolioXIRR}
              benchmarkXIRR={xirrData.benchmarkXIRR}
              loading={loadingXIRR}
              error={xirrError}
            />
          </div>
        )}
    </div>
  );
}

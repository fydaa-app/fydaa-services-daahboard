"use client";

import React, { useEffect, useState } from "react";
import Cookies from "js-cookie";

import Input from "@/components/form/input/InputField";
import Alert from "@/components/ui/alert/Alert";

interface RewardData {
  termId: number;
  termName: string;
  rewardAmount: number;
  history?: HistoryEntry[];
}

interface PartnerRewardsResponse {
  success: boolean;
  data: RewardData[];
}

interface HistoryEntry {
  previousValue: number | string;
  newValue: number | string;
  timestamp: string;
}

interface CommissionResponse {
  success: boolean;
  data: {
    commissionPercentage: number;
    history?: HistoryEntry[];
  };
}

const PayoutsPage: React.FC = () => {
  const [rewards, setRewards] = useState<RewardData[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});

  // History state
  const [rewardsHistory, setRewardsHistory] = useState<
    Record<number, HistoryEntry[]>
  >({});
  const [advisoryFeeHistory, setAdvisoryFeeHistory] = useState<
    HistoryEntry[]
  >([]);
  const [packageFeeHistory, setPackageFeeHistory] = useState<
    HistoryEntry[]
  >([]);

  // History visibility toggles
  const [showRewardsHistory, setShowRewardsHistory] =
    useState(false);
  const [showAdvisoryHistory, setShowAdvisoryHistory] =
    useState(false);
  const [showPackageHistory, setShowPackageHistory] =
    useState(false);

  // Advisory fee states
  const [advisoryFee, setAdvisoryFee] = useState<number>(0);
  const [advisoryLoading, setAdvisoryLoading] =
    useState<boolean>(false);
  const [advisoryError, setAdvisoryError] = useState<string | null>(
    null
  );
  const [advisorySuccess, setAdvisorySuccess] = useState<
    string | null
  >(null);
  const [advisoryFormData, setAdvisoryFormData] =
    useState<string>("");

  // Package fee states
  const [packageFee, setPackageFee] = useState<number>(0);
  const [packageLoading, setPackageLoading] =
    useState<boolean>(false);
  const [packageError, setPackageError] = useState<string | null>(
    null
  );
  const [packageSuccess, setPackageSuccess] = useState<
    string | null
  >(null);
  const [packageFormData, setPackageFormData] =
    useState<string>("");

  const termNames: Record<number, string> = {
    1: "Short Term",
    2: "Medium Term",
    3: "Long Term",
  };

  useEffect(() => {
    fetchPartnerRewards();
    fetchAdvisoryFeeCommission();
    fetchPackageFeeCommission();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getAuthHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${Cookies.get("authToken") || ""}`,
  });

  const fetchPartnerRewards = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/partner-rewards`,
        {
          method: "GET",
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(
          `Failed to fetch rewards: ${response.status}`
        );
      }

      const data: PartnerRewardsResponse =
        await response.json();

      if (data.success && data.data) {
        const formattedRewards = data.data.map((reward) => ({
          termId: reward.termId,
          termName: reward.termName,
          rewardAmount: Number(reward.rewardAmount) || 0,
          history: reward.history || [],
        }));

        setRewards(formattedRewards);

        const historyMap: Record<number, HistoryEntry[]> = {};

        formattedRewards.forEach((reward) => {
          historyMap[reward.termId] = reward.history || [];
        });

        setRewardsHistory(historyMap);

        const initialFormData: Record<string, string> = {};

        formattedRewards.forEach((reward) => {
          initialFormData[reward.termId.toString()] =
            reward.rewardAmount.toString();
        });

        setFormData(initialFormData);
      }
    } catch (err) {
      console.error(err);

      setError("Failed to load goal commission settings");
    } finally {
      setLoading(false);
    }
  };

  const fetchAdvisoryFeeCommission = async () => {
    setAdvisoryLoading(true);
    setAdvisoryError(null);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/admin/partner-commission?type=Advisory%20Fee`,
        {
          method: "GET",
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(
          `Failed to fetch advisory fee: ${response.status}`
        );
      }

      const data: CommissionResponse =
        await response.json();

      if (data.success && data.data) {
        setAdvisoryFee(
          data.data.commissionPercentage || 0
        );
        setAdvisoryFormData(
          data.data.commissionPercentage?.toString() || ""
        );
        setAdvisoryFeeHistory(data.data.history || []);
      }
    } catch (err) {
      console.error(err);

      setAdvisoryError(
        "Failed to load advisory fee commission"
      );
    } finally {
      setAdvisoryLoading(false);
    }
  };

  const fetchPackageFeeCommission = async () => {
    setPackageLoading(true);
    setPackageError(null);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/admin/partner-commission?type=Package`,
        {
          method: "GET",
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(
          `Failed to fetch package fee: ${response.status}`
        );
      }

      const data: CommissionResponse =
        await response.json();

      if (data.success && data.data) {
        setPackageFee(
          data.data.commissionPercentage || 0
        );
        setPackageFormData(
          data.data.commissionPercentage?.toString() || ""
        );
        setPackageFeeHistory(data.data.history || []);
      }
    } catch (err) {
      console.error(err);

      setPackageError(
        "Failed to load package fee commission"
      );
    } finally {
      setPackageLoading(false);
    }
  };

  const handleInputChange = (
    termId: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData((prev) => ({
      ...prev,
      [termId.toString()]: e.target.value,
    }));
  };

  const handleSaveRewards = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const validationErrors: string[] = [];

      Object.entries(formData).forEach(
        ([termIdStr, amountStr]) => {
          const termId = parseInt(termIdStr, 10);
          const amount = parseFloat(amountStr);

          if (isNaN(amount) || amount < 0) {
            validationErrors.push(
              `Invalid amount for ${
                termNames[termId] || `Term ${termId}`
              }`
            );
          }
        }
      );

      if (validationErrors.length > 0) {
        throw new Error(validationErrors.join(", "));
      }

      await Promise.all(
        Object.entries(formData).map(
          async ([termIdStr, amountStr]) => {
            const termId = parseInt(termIdStr, 10);
            const rewardAmount = parseFloat(amountStr);

            const response = await fetch(
              `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/admin/partner-rewards/${termId}`,
              {
                method: "PUT",
                headers: getAuthHeaders(),
                body: JSON.stringify({ rewardAmount }),
              }
            );

            if (!response.ok) {
              const errorData = await response.json();

              throw new Error(
                errorData.error ||
                  `Failed to update ${
                    termNames[termId] ||
                    `Term ${termId}`
                  }`
              );
            }

            return response.json();
          }
        )
      );

      setSuccess(
        "Goal commissions updated successfully!"
      );

      setTimeout(() => {
        fetchPartnerRewards();
        setSuccess(null);
      }, 1500);
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to save goal commissions"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAdvisoryFee = async () => {
    const value = parseFloat(advisoryFormData);

    if (isNaN(value) || value < 0 || value > 100) {
      setAdvisoryError(
        "Please enter a valid percentage between 0-100"
      );
      return;
    }

    setAdvisoryLoading(true);
    setAdvisoryError(null);
    setAdvisorySuccess(null);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/admin/partner-commission/update`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            type: "Advisory Fee",
            commissionPercentage: value,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();

        throw new Error(
          errorData.error ||
            "Failed to update advisory fee commission"
        );
      }

      setAdvisoryFee(value);
      setAdvisorySuccess(
        "Advisory fee commission updated successfully!"
      );

      setTimeout(() => {
        fetchAdvisoryFeeCommission();
        setAdvisorySuccess(null);
      }, 1500);
    } catch (err) {
      console.error(err);

      setAdvisoryError(
        err instanceof Error
          ? err.message
          : "Failed to save advisory fee commission"
      );
    } finally {
      setAdvisoryLoading(false);
    }
  };

  const handleSavePackageFee = async () => {
    const value = parseFloat(packageFormData);

    if (isNaN(value) || value < 0 || value > 100) {
      setPackageError(
        "Please enter a valid percentage between 0-100"
      );
      return;
    }

    setPackageLoading(true);
    setPackageError(null);
    setPackageSuccess(null);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_CRM_API_URL}/referrals/admin/partner-commission/update`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            type: "Package",
            commissionPercentage: value,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();

        throw new Error(
          errorData.error ||
            "Failed to update package fee commission"
        );
      }

      setPackageFee(value);
      setPackageSuccess(
        "Package fee commission updated successfully!"
      );

      setTimeout(() => {
        fetchPackageFeeCommission();
        setPackageSuccess(null);
      }, 1500);
    } catch (err) {
      console.error(err);

      setPackageError(
        err instanceof Error
          ? err.message
          : "Failed to save package fee commission"
      );
    } finally {
      setPackageLoading(false);
    }
  };

  if (loading && rewards.length === 0) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900" />
          ))}
        </div>
        <div className="h-64 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-56 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900" />
          <div className="h-56 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900" />
        </div>
      </div>
    );
  }

  const totalRewardConfigured = rewards.reduce((sum, r) => sum + (r.rewardAmount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Goal SIP Commissions
            </span>
            <span className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {rewards.length} Terms
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Combined slab value: ₹{totalRewardConfigured.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Advisory Fee Commission
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {advisoryFee}%
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Partner advisory fee share
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Package Fee Commission
            </span>
            <span className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-sky-600 dark:text-sky-400">
            {packageFee}%
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Partner package fee allocation
          </p>
        </div>
      </div>

      {/* 1. Goal Commission Configuration */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              Goal Commission Configuration
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Configure partner goal commissions (in ₹) for each SIP started.
            </p>
          </div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-200 text-xs font-semibold self-start sm:self-auto">
            Fixed Payout (₹)
          </span>
        </div>

        {error && <Alert variant="error" title="Error" message={error} />}
        {success && <Alert variant="success" title="Success" message={success} />}

        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {rewards.map((reward) => (
            <div
              key={reward.termId}
              className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <label className="block text-sm font-semibold text-gray-900 dark:text-white">
                  {reward.termName}
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Current configured payout: ₹{reward.rewardAmount}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300 font-mono text-sm font-semibold">
                  ₹
                </span>
                <Input
                  type="number"
                  value={formData[reward.termId.toString()] || ""}
                  onChange={(e) => handleInputChange(reward.termId, e)}
                  min="0"
                  step="0.01"
                  placeholder="Enter amount"
                  className="w-40"
                  disabled={loading}
                />
              </div>
            </div>
          ))}
          {rewards.length === 0 && !loading && (
            <p className="text-sm text-gray-500 dark:text-gray-400 py-4">
              No goal commission terms found.
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowRewardsHistory(!showRewardsHistory)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors"
          >
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {showRewardsHistory ? "Hide History" : "View History"}
          </button>

          <button
            type="button"
            onClick={handleSaveRewards}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-900 dark:bg-white hover:bg-black dark:hover:bg-gray-100 text-white text-sm font-semibold shadow-md shadow-gray-900/15 disabled:opacity-50 transition-all"
          >
            {loading ? "Saving..." : "Save Goal Commissions"}
          </button>
        </div>

        {showRewardsHistory && (
          <div className="mt-2 rounded-2xl border border-gray-200/80 dark:border-gray-800 overflow-hidden bg-slate-50/40 dark:bg-gray-800/30">
            <div className="px-4 py-3 border-b border-gray-200/80 dark:border-gray-800 flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-gray-300">
                Goal Commissions History
              </h4>
            </div>
            {Object.values(rewardsHistory).some((arr) => arr.length > 0) ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-slate-100/70 dark:bg-gray-800/70">
                    <tr>
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400">Term</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400">Previous</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400">New Value</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400">Changed At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-gray-900">
                    {Object.entries(rewardsHistory)
                      .flatMap(([termId, history]) =>
                        history.map((entry, index) => ({
                          termId: parseInt(termId, 10),
                          entry,
                          index,
                        }))
                      )
                      .map(({ termId, entry, index }) => (
                        <tr key={`${termId}-${index}`} className="hover:bg-slate-50/60 dark:hover:bg-gray-800/40">
                          <td className="whitespace-nowrap px-5 py-3 text-sm font-medium text-gray-900 dark:text-white">
                            {termNames[termId] || `Term ${termId}`}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-sm font-mono text-gray-500 dark:text-gray-400">
                            ₹{entry.previousValue}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-sm font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                            ₹{entry.newValue}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-xs text-gray-500 dark:text-gray-400">
                            {new Date(entry.timestamp).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-4 text-xs text-gray-500 dark:text-gray-400">No history recorded yet.</p>
            )}
          </div>
        )}
      </div>

      {/* 2 & 3. Advisory Fee & Package Fee Side-by-Side on Large Screens */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Advisory Fee */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 pb-4 border-b border-gray-100 dark:border-gray-800">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                  Advisory Fee Commission
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Configure advisory fee percentage allocated to partners.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-mono font-bold">
                {advisoryFee}%
              </span>
            </div>

            {advisoryError && <Alert variant="error" title="Error" message={advisoryError} />}
            {advisorySuccess && <Alert variant="success" title="Success" message={advisorySuccess} />}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2">
              <div>
                <label className="block text-sm font-semibold text-gray-900 dark:text-white">
                  Commission Percentage
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Valid range: 0% – 100%
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={advisoryFormData}
                  onChange={(e) => setAdvisoryFormData(e.target.value)}
                  min="0"
                  max="100"
                  step="0.01"
                  placeholder="0.00"
                  className="w-32"
                  disabled={advisoryLoading}
                />
                <span className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300 font-mono text-sm font-semibold">
                  %
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowAdvisoryHistory(!showAdvisoryHistory)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors"
              >
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {showAdvisoryHistory ? "Hide History" : "View History"}
              </button>

              <button
                type="button"
                onClick={handleSaveAdvisoryFee}
                disabled={advisoryLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-900 dark:bg-white hover:bg-black dark:hover:bg-gray-100 text-white text-sm font-semibold shadow-md shadow-gray-900/15 disabled:opacity-50 transition-all"
              >
                {advisoryLoading ? "Saving..." : "Save Advisory Fee"}
              </button>
            </div>

            {showAdvisoryHistory && (
              <div className="rounded-2xl border border-gray-200/80 dark:border-gray-800 overflow-hidden bg-slate-50/40 dark:bg-gray-800/30">
                <div className="px-4 py-2.5 border-b border-gray-200/80 dark:border-gray-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-gray-300">
                    Advisory Fee History
                  </h4>
                </div>
                {advisoryFeeHistory.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                      <thead className="bg-slate-100/70 dark:bg-gray-800/70">
                        <tr>
                          <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-slate-500 dark:text-gray-400">Previous</th>
                          <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-slate-500 dark:text-gray-400">New</th>
                          <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-slate-500 dark:text-gray-400">Changed At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-gray-900">
                        {advisoryFeeHistory.map((entry, index) => (
                          <tr key={index} className="hover:bg-slate-50/60 dark:hover:bg-gray-800/40">
                            <td className="whitespace-nowrap px-4 py-2.5 text-sm font-mono text-gray-500 dark:text-gray-400">{entry.previousValue}%</td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-sm font-mono font-semibold text-emerald-600 dark:text-emerald-400">{entry.newValue}%</td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">{new Date(entry.timestamp).toLocaleString("en-IN")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="p-4 text-xs text-gray-500 dark:text-gray-400">No history recorded yet.</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Package Fee */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 pb-4 border-b border-gray-100 dark:border-gray-800">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                  Package Fee Commission
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Configure package fee percentage allocated to partners.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 text-xs font-mono font-bold">
                {packageFee}%
              </span>
            </div>

            {packageError && <Alert variant="error" title="Error" message={packageError} />}
            {packageSuccess && <Alert variant="success" title="Success" message={packageSuccess} />}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2">
              <div>
                <label className="block text-sm font-semibold text-gray-900 dark:text-white">
                  Commission Percentage
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Valid range: 0% – 100%
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={packageFormData}
                  onChange={(e) => setPackageFormData(e.target.value)}
                  min="0"
                  max="100"
                  step="0.01"
                  placeholder="0.00"
                  className="w-32"
                  disabled={packageLoading}
                />
                <span className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300 font-mono text-sm font-semibold">
                  %
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowPackageHistory(!showPackageHistory)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors"
              >
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {showPackageHistory ? "Hide History" : "View History"}
              </button>

              <button
                type="button"
                onClick={handleSavePackageFee}
                disabled={packageLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-900 dark:bg-white hover:bg-black dark:hover:bg-gray-100 text-white text-sm font-semibold shadow-md shadow-gray-900/15 disabled:opacity-50 transition-all"
              >
                {packageLoading ? "Saving..." : "Save Package Fee"}
              </button>
            </div>

            {showPackageHistory && (
              <div className="rounded-2xl border border-gray-200/80 dark:border-gray-800 overflow-hidden bg-slate-50/40 dark:bg-gray-800/30">
                <div className="px-4 py-2.5 border-b border-gray-200/80 dark:border-gray-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-gray-300">
                    Package Fee History
                  </h4>
                </div>
                {packageFeeHistory.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                      <thead className="bg-slate-100/70 dark:bg-gray-800/70">
                        <tr>
                          <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-slate-500 dark:text-gray-400">Previous</th>
                          <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-slate-500 dark:text-gray-400">New</th>
                          <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-slate-500 dark:text-gray-400">Changed At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-gray-900">
                        {packageFeeHistory.map((entry, index) => (
                          <tr key={index} className="hover:bg-slate-50/60 dark:hover:bg-gray-800/40">
                            <td className="whitespace-nowrap px-4 py-2.5 text-sm font-mono text-gray-500 dark:text-gray-400">{entry.previousValue}%</td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-sm font-mono font-semibold text-emerald-600 dark:text-emerald-400">{entry.newValue}%</td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">{new Date(entry.timestamp).toLocaleString("en-IN")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="p-4 text-xs text-gray-500 dark:text-gray-400">No history recorded yet.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PayoutsPage;
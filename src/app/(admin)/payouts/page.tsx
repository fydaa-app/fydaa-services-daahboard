"use client";

import React from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PayoutsPage from "@/components/PayoutsPage";

export default function PayoutsPageWrapper() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Payouts & Commissions" />
      <PayoutsPage />
    </div>
  );
}

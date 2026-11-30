"use client";

import React, { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import {
  Partner,
  ArnEuin,
  ArnPartnerVerificationStatus,
  ArnEuinVerificationStatus,
  formatVerificationStatus,
  isPartnerActionable,
} from "@/services/partnerServiceApi";

interface PartnerTableProps {
  partners: Partner[];
  error: string | null;
  actionLoadingId: number | null;
  euinLoadingId: number | null;
  onAccept: (partner: Partner) => void;
  onReject: (partner: Partner) => void;
  onAcceptEuin: (euin: ArnEuin) => void;
  onRejectEuin: (euin: ArnEuin) => void;
}

const getPartnerStatusColor = (
  status: ArnPartnerVerificationStatus
): "success" | "error" | "warning" | "info" | "light" => {
  switch (status) {
    case "ACCEPTED":
      return "success";
    case "REJECTED":
      return "error";
    case "PENDING_VERIFICATION":
      return "warning";
    case "FINPRIM_FAILED":
      return "error";
    default:
      return "light";
  }
};

const getEuinStatusColor = (
  status: ArnEuinVerificationStatus
): "success" | "error" | "warning" | "light" => {
  switch (status) {
    case "ACCEPTED":
      return "success";
    case "REJECTED":
      return "error";
    case "PENDING":
      return "warning";
    default:
      return "light";
  }
};

function EuinRow({
  euin,
  euinLoadingId,
  onAcceptEuin,
  onRejectEuin,
}: {
  euin: ArnEuin;
  euinLoadingId: number | null;
  onAcceptEuin: (euin: ArnEuin) => void;
  onRejectEuin: (euin: ArnEuin) => void;
}) {
  const isBusy = euinLoadingId === euin.id;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200/80 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900 shadow-2xs">
      <div className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-gray-800 font-mono text-xs font-semibold text-gray-800 dark:text-gray-200 shrink-0">
          {euin.euinNumber}
        </span>
        {euin.isPartner && (
          <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-200 text-[11px] font-semibold shrink-0">
            Primary
          </span>
        )}
        {euin.name && (
          <span className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
            {euin.name}
          </span>
        )}
        {euin.email && (
          <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
            {euin.email}
          </span>
        )}
        {!euin.detailsComplete && (
          <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
            Details incomplete
          </span>
        )}
        <Badge color={getEuinStatusColor(euin.verificationStatus)} size="sm">
          {formatVerificationStatus(euin.verificationStatus)}
        </Badge>
        {euin.verificationStatus === "REJECTED" && euin.rejectionReason && (
          <span
            className="text-xs text-rose-500 dark:text-rose-400 truncate max-w-[200px]"
            title={euin.rejectionReason}
          >
            {euin.rejectionReason}
          </span>
        )}
      </div>

      <div className="flex shrink-0 gap-2">
        {euin.canApprove && (
          <button
            type="button"
            onClick={() => onAcceptEuin(euin)}
            disabled={isBusy}
            className="inline-flex items-center gap-1 rounded-xl border border-emerald-200/90 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 disabled:opacity-40 transition-all"
          >
            {isBusy ? "..." : "Approve"}
          </button>
        )}
        {euin.canReject && (
          <button
            type="button"
            onClick={() => onRejectEuin(euin)}
            disabled={isBusy}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-200/90 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white hover:border-rose-600 disabled:opacity-40 transition-all"
          >
            {isBusy ? "..." : "Reject"}
          </button>
        )}
      </div>
    </div>
  );
}

function PartnerRow({
  partner,
  actionLoadingId,
  euinLoadingId,
  onAccept,
  onReject,
  onAcceptEuin,
  onRejectEuin,
}: {
  partner: Partner;
  actionLoadingId: number | null;
  euinLoadingId: number | null;
  onAccept: (partner: Partner) => void;
  onReject: (partner: Partner) => void;
  onAcceptEuin: (euin: ArnEuin) => void;
  onRejectEuin: (euin: ArnEuin) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const actionable = isPartnerActionable(partner.verificationStatus);
  const isBusy = actionLoadingId === partner.id;
  const euins = partner.euins || [];
  const hasEuins = euins.length > 0;

  const initials = (partner.name || "P")
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0]?.toUpperCase())
    .slice(0, 2)
    .join("");

  return (
    <>
      <TableRow
        key={partner.id}
        className="hover:bg-slate-50/70 dark:hover:bg-gray-800/50 transition-colors"
      >
        {/* Expand toggle */}
        <TableCell className="px-3 py-4 w-10">
          {hasEuins ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
              title={expanded ? "Collapse EUINs" : `Expand ${euins.length} EUIN(s)`}
            >
              <svg
                className={`w-4 h-4 transition-transform duration-200 ${expanded ? "rotate-90" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ) : (
            <span className="w-8 h-8 inline-block" />
          )}
        </TableCell>

        <TableCell className="px-4 py-4 text-start">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gray-100 to-blue-50 dark:from-gray-900/60 dark:to-blue-950/40 border border-gray-200 dark:border-gray-700 flex items-center justify-center shrink-0">
              <span className="text-xs font-bold text-gray-900 dark:text-gray-200">
                {initials}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="block font-semibold text-gray-900 text-sm dark:text-white truncate max-w-[180px]" title={partner.name || ""}>
                  {partner.name || "—"}
                </span>
                {hasEuins && (
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="px-1.5 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-200 text-[10px] font-bold"
                  >
                    {euins.length} EUIN{euins.length > 1 ? "s" : ""}
                  </button>
                )}
              </div>
              {partner.yourEuinNumber && (
                <span className="block text-[11px] font-mono text-gray-500 dark:text-gray-400 mt-0.5">
                  EUIN: {partner.yourEuinNumber}
                </span>
              )}
            </div>
          </div>
        </TableCell>

        <TableCell className="px-4 py-3 text-start">
          <span className="block text-sm font-medium text-gray-800 dark:text-gray-200 font-mono">
            {partner.mobileNumber
              ? `${partner.callingCode || "+91"} ${partner.mobileNumber}`
              : "—"}
          </span>
          <span className="block text-xs text-gray-500 dark:text-gray-400 truncate max-w-[210px]" title={partner.email || ""}>
            {partner.email || "—"}
          </span>
        </TableCell>

        <TableCell className="px-4 py-3 text-start">
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-gray-800 text-slate-800 dark:text-gray-200 font-mono text-xs font-semibold">
            {partner.arnNumber || "—"}
          </span>
        </TableCell>

        <TableCell className="px-4 py-3 text-start">
          <div className="flex flex-col gap-1 items-start">
            <Badge color={getPartnerStatusColor(partner.verificationStatus)}>
              {formatVerificationStatus(partner.verificationStatus)}
            </Badge>
            {partner.verificationStatus === "FINPRIM_FAILED" && partner.finprimError && (
              <span
                className="text-[11px] text-rose-600 dark:text-rose-400 max-w-[190px] truncate"
                title={partner.finprimError}
              >
                {partner.finprimError}
              </span>
            )}
            {partner.verificationStatus === "REJECTED" && partner.rejectionReason && (
              <span
                className="text-[11px] text-gray-500 dark:text-gray-400 max-w-[190px] truncate"
                title={partner.rejectionReason}
              >
                {partner.rejectionReason}
              </span>
            )}
          </div>
        </TableCell>

        <TableCell className="px-4 py-3 text-slate-500 text-xs dark:text-gray-400 whitespace-nowrap">
          {partner.submittedAt
            ? new Date(partner.submittedAt).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
            : "—"}
        </TableCell>

        <TableCell className="px-5 py-3 text-end">
          <div className="inline-flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => onAccept(partner)}
              disabled={!actionable || isBusy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/90 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 dark:hover:bg-emerald-600 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Accept
            </button>
            <button
              type="button"
              onClick={() => onReject(partner)}
              disabled={!actionable || isBusy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200/90 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white hover:border-rose-600 dark:hover:bg-rose-600 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
              Reject
            </button>
          </div>
        </TableCell>
      </TableRow>

      {/* Expanded EUIN sub-rows */}
      {expanded && hasEuins && (
        <TableRow>
          <TableCell colSpan={7} className="px-0 py-0 bg-slate-50/70 dark:bg-gray-800/30">
            <div className="px-10 sm:px-14 py-4 space-y-2.5 border-t border-b border-gray-100 dark:border-gray-800">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                Registered EUINs ({euins.length})
              </p>
              <div className="space-y-2">
                {euins.map((euin) => (
                  <EuinRow
                    key={euin.id}
                    euin={euin}
                    euinLoadingId={euinLoadingId}
                    onAcceptEuin={onAcceptEuin}
                    onRejectEuin={onRejectEuin}
                  />
                ))}
              </div>
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

export default function PartnerTable({
  partners,
  error,
  actionLoadingId,
  euinLoadingId,
  onAccept,
  onReject,
  onAcceptEuin,
  onRejectEuin,
}: PartnerTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900 shadow-xs">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[1000px]">
          {error && (
            <div className="p-6 text-center bg-red-50 dark:bg-red-900/10 border-b border-red-100 dark:border-red-900/20">
              <p className="text-red-600 dark:text-red-400 text-sm font-medium">{error}</p>
            </div>
          )}
          {!error && partners.length > 0 ? (
            <Table>
              <TableHeader className="bg-slate-50/80 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-800">
                <TableRow>
                  <TableCell isHeader className="w-10 px-3 py-3.5">
                    <span className="w-8 inline-block" />
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Partner
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Contact
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    ARN Number
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Status
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3.5 font-semibold text-slate-600 text-start text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Submitted On
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3.5 font-semibold text-slate-600 text-end text-xs uppercase tracking-wider dark:text-gray-400"
                  >
                    Actions
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                {partners.map((partner) => (
                  <PartnerRow
                    key={partner.id}
                    partner={partner}
                    actionLoadingId={actionLoadingId}
                    euinLoadingId={euinLoadingId}
                    onAccept={onAccept}
                    onReject={onReject}
                    onAcceptEuin={onAcceptEuin}
                    onRejectEuin={onRejectEuin}
                  />
                ))}
              </TableBody>
            </Table>
          ) : (
            !error && (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-slate-50/30 dark:bg-gray-800/20">
                <div className="h-14 w-14 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-2xl flex items-center justify-center mb-4">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                  No Partners Found
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
                  Try adjusting your search query or status filter to view partner verifications.
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

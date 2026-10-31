"use client";

import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import {
  EmailLog,
  MessageLog,
} from "@/services/emailMessageTrackerServiceApi";

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

function truncate(text?: string | null, max = 80): string {
  if (!text) return "—";
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

type EmailTableProps = {
  kind: "emails";
  rows: EmailLog[];
  error: string | null;
  isLoading?: boolean;
};

type MessageTableProps = {
  kind: "messages";
  rows: MessageLog[];
  error: string | null;
  isLoading?: boolean;
};

export type EmailMessageTrackerTableProps = EmailTableProps | MessageTableProps;

export default function EmailMessageTrackerTable(
  props: EmailMessageTrackerTableProps
) {
  const { error, isLoading } = props;

  if (error) {
    return (
      <p className="mt-4 text-sm text-error-600 dark:text-error-500">{error}</p>
    );
  }

  if (isLoading) {
    return (
      <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
        Loading logs...
      </p>
    );
  }

  if (props.kind === "emails") {
    const { rows } = props;
    if (!rows.length) {
      return (
        <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
          No email logs found.
        </p>
      );
    }

    return (
      <div className="mt-4 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">ID</TableCell>
              <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">To</TableCell>
              <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">Subject</TableCell>
              <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">Template</TableCell>
              <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">Status</TableCell>
              <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">Error</TableCell>
              <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">Created</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{row.id}</TableCell>
                <TableCell className="px-4 py-3 text-sm text-gray-800 dark:text-white/90">{row.to}</TableCell>
                <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 max-w-[220px]">
                  <span title={row.subject}>{truncate(row.subject, 60)}</span>
                </TableCell>
                <TableCell className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                  {row.template || "—"}
                </TableCell>
                <TableCell className="px-4 py-3">
                  <Badge size="sm" color={row.success ? "success" : "error"}>
                    {row.success ? "Success" : "Failed"}
                  </Badge>
                </TableCell>
                <TableCell className="px-4 py-3 text-sm text-error-600 dark:text-error-500 max-w-[240px]">
                  <span title={row.error || undefined}>{truncate(row.error, 70)}</span>
                </TableCell>
                <TableCell className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  {formatDate(row.createdAt)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  const { rows } = props;
  if (!rows.length) {
    return (
      <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
        No message logs found.
      </p>
    );
  }

  return (
    <div className="mt-4 overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">ID</TableCell>
            <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">Type</TableCell>
            <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">To</TableCell>
            <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">User ID</TableCell>
            <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">Template</TableCell>
            <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">Status</TableCell>
            <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">Result</TableCell>
            <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">Error</TableCell>
            <TableCell isHeader className="px-4 py-3 text-start text-xs font-medium text-gray-500">Created</TableCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{row.id}</TableCell>
              <TableCell className="px-4 py-3 text-sm capitalize text-gray-700 dark:text-gray-300">
                {row.type}
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-gray-800 dark:text-white/90">{row.to}</TableCell>
              <TableCell className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                {row.userId ?? "—"}
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                {row.templateName || "—"}
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                {row.status || "—"}
              </TableCell>
              <TableCell className="px-4 py-3">
                <Badge size="sm" color={row.success ? "success" : "error"}>
                  {row.success ? "Success" : "Failed"}
                </Badge>
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-error-600 dark:text-error-500 max-w-[240px]">
                <span title={row.error || undefined}>{truncate(row.error, 70)}</span>
              </TableCell>
              <TableCell className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                {formatDate(row.createdAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

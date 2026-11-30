import Cookies from "js-cookie";

export interface EmailLog {
  id: number;
  to: string;
  subject: string;
  template: string | null;
  success: boolean;
  error: string | null;
  attachments: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface MessageLog {
  id: number;
  type: "sms" | "whatsapp" | string;
  to: string;
  userId: number | null;
  templateName: string | null;
  success: boolean;
  error: string | null;
  status: string | null;
  hasAttachment: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationLogsListResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface NotificationLogsSummary {
  emails: {
    total: number;
    success: number;
    failed: number;
    failedToday: number;
  };
  messages: {
    total: number;
    success: number;
    failed: number;
    failedToday: number;
  };
}

export type NotificationLogsFilters = {
  page?: number;
  limit?: number;
  search?: string;
  success?: string;
  from?: string;
  to?: string;
  type?: string;
  status?: string;
};

const getBaseUrl = (): string => {
  const url = process.env.NEXT_PUBLIC_CRM_API_URL;
  if (!url) throw new Error("NEXT_PUBLIC_CRM_API_URL is not set");
  return url.replace(/\/$/, "");
};

const getAuthToken = (): string => {
  if (typeof window === "undefined") return "";
  return Cookies.get("authToken") || "";
};

const handleUnauthorized = () => {
  if (typeof window !== "undefined") {
    Cookies.remove("authToken");
    window.location.href = "/signin";
  }
};

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const err = await response.json();
    if (typeof err?.message === "string") return err.message;
    if (Array.isArray(err?.message)) return err.message.join(", ");
    return err?.error || `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

function buildParams(filters: NotificationLogsFilters): URLSearchParams {
  const params = new URLSearchParams();
  params.set("page", String(filters.page ?? 1));
  params.set("limit", String(filters.limit ?? 10));
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.success?.trim()) params.set("success", filters.success.trim());
  if (filters.from?.trim()) params.set("from", filters.from.trim());
  if (filters.to?.trim()) params.set("to", filters.to.trim());
  if (filters.type?.trim()) params.set("type", filters.type.trim());
  if (filters.status?.trim()) params.set("status", filters.status.trim());
  return params;
}

async function authorizedGet<T>(path: string): Promise<T> {
  const response = await fetch(`${getBaseUrl()}${path}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${getAuthToken()}`,
    },
  });

  if (response.status === 401) {
    handleUnauthorized();
    throw new Error("Unauthorized");
  }

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return response.json();
}

export async function getEmailLogs(
  filters: NotificationLogsFilters = {}
): Promise<NotificationLogsListResponse<EmailLog>> {
  const params = buildParams(filters);
  const result = await authorizedGet<NotificationLogsListResponse<EmailLog>>(
    `/notification-logs/emails?${params.toString()}`
  );
  return {
    data: result?.data || [],
    total: result?.total ?? 0,
    page: result?.page ?? filters.page ?? 1,
    limit: result?.limit ?? filters.limit ?? 10,
    totalPages: result?.totalPages ?? 0,
  };
}

export async function getMessageLogs(
  filters: NotificationLogsFilters = {}
): Promise<NotificationLogsListResponse<MessageLog>> {
  const params = buildParams(filters);
  const result = await authorizedGet<NotificationLogsListResponse<MessageLog>>(
    `/notification-logs/messages?${params.toString()}`
  );
  return {
    data: result?.data || [],
    total: result?.total ?? 0,
    page: result?.page ?? filters.page ?? 1,
    limit: result?.limit ?? filters.limit ?? 10,
    totalPages: result?.totalPages ?? 0,
  };
}

export async function getNotificationLogsSummary(filters: {
  from?: string;
  to?: string;
} = {}): Promise<NotificationLogsSummary> {
  const params = new URLSearchParams();
  if (filters.from?.trim()) params.set("from", filters.from.trim());
  if (filters.to?.trim()) params.set("to", filters.to.trim());
  const qs = params.toString();
  return authorizedGet<NotificationLogsSummary>(
    `/notification-logs/summary${qs ? `?${qs}` : ""}`
  );
}

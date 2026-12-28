export interface Profile {
  login: string;
  default_currency: string;
  timezone: string;
  today: string;
  month: string;
  month_label: string;
}

export interface MonthOption {
  value: string;
  label: string;
}

export interface CurrencySummary {
  expenses: string;
  expenses_value: number;
  income: string;
  income_value: number;
  net: string;
  net_value: number;
  expense_count: number;
  income_count: number;
  savings_rate: number | null;
}

export interface CategorySlice {
  category: string;
  label: string;
  amount: string;
  value: number;
  count: number;
  share: number;
}

export interface BudgetProgress {
  category: string;
  label: string;
  currency: string;
  limit: string;
  spent: string;
  remaining: string;
  limit_value: number;
  spent_value: number;
  remaining_value: number;
  percent: number;
  over_budget: boolean;
}

export interface TrendPoint {
  month: string;
  label: string;
  expenses: string;
  expenses_value: number;
  income: string;
  income_value: number;
  net: string;
  net_value: number;
}

export interface TransactionItem {
  id: string;
  kind: "expense" | "income";
  amount: string;
  value: number;
  currency: string;
  category: string;
  category_label: string;
  subcategory: string | null;
  note: string | null;
  occurred_on: string;
}

export interface CategoryOption {
  category: string;
  description: string;
  subcategories: string[];
}

export interface Overview {
  profile: Profile;
  month: string;
  months: number;
  currencies: string[];
  selected_currency: string;
  month_options: MonthOption[];
  summary: CurrencySummary;
  expense_categories: CategorySlice[];
  income_categories: CategorySlice[];
  budgets: BudgetProgress[];
  trends: TrendPoint[];
  recent_transactions: TransactionItem[];
  categories: { expense: CategoryOption[]; income: CategoryOption[] };
  has_data: boolean;
}

export interface TransactionPayload {
  kind: "expense" | "income";
  amount: string;
  currency: string;
  category: string;
  subcategory?: string;
  occurred_on?: string;
  note?: string | null;
}

const explicitBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
const isLocalHost =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

export const API_BASE = (
  explicitBase && explicitBase.length > 0
    ? explicitBase
    : isLocalHost
      ? "http://127.0.0.1:8765"
      : "https://expense-tracker-mcp-r84n.onrender.com"
).replace(/\/+$/, "");

export const CONNECTOR_URL = `${API_BASE}/mcp`;
const TOKEN_KEY = "et_dashboard_token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Storage can be unavailable in private windows; login simply will not persist.
  }
}

export function clearToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage access failures.
  }
}

export function loginUrl(): string {
  const next = `${window.location.origin}/auth/callback`;
  return `${API_BASE}/dashboard/login?next=${encodeURIComponent(next)}`;
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (response.status === 401) {
    clearToken();
    throw new ApiError("Your session expired. Please sign in again.", 401);
  }
  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }
  if (!response.ok) {
    const message =
      (payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
        ? payload.error
        : null) || "Something went wrong. Please try again.";
    throw new ApiError(message, response.status);
  }
  return payload as T;
}

export async function fetchOverview(
  month?: string | null,
  currency?: string | null,
  months = 6,
): Promise<Overview> {
  const params = new URLSearchParams();
  if (month) params.set("month", month);
  if (currency) params.set("currency", currency);
  params.set("months", String(months));
  return apiFetch<Overview>(`/api/dashboard/overview?${params.toString()}`);
}

export async function addTransaction(payload: TransactionPayload): Promise<void> {
  await apiFetch<{ ok: boolean }>("/api/dashboard/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function downloadExport(month: string, currency: string): Promise<string> {
  const token = getToken();
  const params = new URLSearchParams({ month, currency });
  const response = await fetch(`${API_BASE}/api/dashboard/export.csv?${params.toString()}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (response.status === 401) {
    clearToken();
    throw new ApiError("Your session expired. Please sign in again.", 401);
  }
  if (!response.ok) {
    throw new ApiError("Could not export CSV. Please try again.", response.status);
  }
  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match?.[1] || `expense-tracker-${month}-${currency}.csv`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return filename;
}

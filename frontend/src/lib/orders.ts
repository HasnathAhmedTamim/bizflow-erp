import { apiFetch, ApiError, type Paginated } from "@/lib/api";

export type OrderStatus = "PENDING" | "CONFIRMED" | "CANCELLED";

export type OrderItem = {
  id: number;
  product: number;
  product_sku: string;
  product_name: string;
  quantity: number;
  unit_price: string;
  line_total: string;
};

export type Order = {
  id: number;
  user: string;
  status: OrderStatus;
  total: string;
  items: OrderItem[];
  created_at: string;
};

export type OrderLineInput = { product: number; quantity: number };

export function listOrders(page = 1): Promise<Paginated<Order>> {
  return apiFetch<Paginated<Order>>(`/orders/${page > 1 ? `?page=${page}` : ""}`);
}

export function createOrder(items: OrderLineInput[]): Promise<Order> {
  return apiFetch<Order>("/orders/", { method: "POST", body: JSON.stringify({ items }) });
}

// ---------- Errors: any DRF shape -> flat list of messages ----------
function collectMessages(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(collectMessages);
  if (value && typeof value === "object") return Object.values(value).flatMap(collectMessages);
  return [];
}

export function orderErrors(err: unknown): string[] {
  if (!(err instanceof ApiError)) return ["Cannot reach the server."];
  const messages = collectMessages(err.data);
  return messages.length ? messages : [err.message];
}

// ---------- Money: integer cents, never floats ----------
export function toCents(amount: string): number {
  return Math.round(Number(amount) * 100);
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

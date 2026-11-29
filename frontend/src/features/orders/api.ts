import { api, withQuery, type Paginated } from "@/lib/api-client";

export type OrderStatus = "PENDING" | "CONFIRMED" | "CANCELLED";

/** Mirrors backend `OrderItemSerializer`. */
export type OrderItem = {
  id: number;
  product: number;
  product_sku: string;
  product_name: string;
  quantity: number;
  unit_price: string;
  line_total: string;
};

/** Mirrors backend `OrderSerializer`. */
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
  return api.get(withQuery("/orders/", { page }));
}

/** The server locks stock, validates, snapshots prices and computes the total. */
export function createOrder(items: OrderLineInput[]): Promise<Order> {
  return api.post("/orders/", { items });
}

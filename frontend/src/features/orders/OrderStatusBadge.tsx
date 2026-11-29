import { Badge, type BadgeTone } from "@/components/ui/Badge";
import type { OrderStatus } from "@/features/orders/api";

const TONE: Record<OrderStatus, BadgeTone> = {
  PENDING: "amber",
  CONFIRMED: "green",
  CANCELLED: "gray",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={TONE[status]}>{status}</Badge>;
}

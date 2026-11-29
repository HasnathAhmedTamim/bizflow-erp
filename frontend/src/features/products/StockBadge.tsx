import { Badge } from "@/components/ui/Badge";

export const LOW_STOCK_THRESHOLD = 10;

export function StockBadge({ quantity }: { quantity: number }) {
  if (quantity === 0) return <Badge tone="red">Out of stock</Badge>;
  if (quantity < LOW_STOCK_THRESHOLD) return <Badge tone="amber">{quantity} low</Badge>;
  return <span>{quantity}</span>;
}

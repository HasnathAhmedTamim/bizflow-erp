import type { OrderItem } from "@/features/orders/api";
import { formatMoney } from "@/lib/money";

/** Compact line-item table shown when an order row is expanded. */
export function OrderItemsTable({ items }: { items: OrderItem[] }) {
  return (
    <table className="w-full text-xs">
      <thead className="text-gray-500">
        <tr>
          <th className="py-1 text-left">Product</th>
          <th className="py-1 text-right">Qty</th>
          <th className="py-1 text-right">Unit price</th>
          <th className="py-1 text-right">Line total</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <td className="py-1">
              {item.product_name}{" "}
              <span className="font-mono text-gray-400">{item.product_sku}</span>
            </td>
            <td className="py-1 text-right">{item.quantity}</td>
            <td className="py-1 text-right">{formatMoney(item.unit_price)}</td>
            <td className="py-1 text-right">{formatMoney(item.line_total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

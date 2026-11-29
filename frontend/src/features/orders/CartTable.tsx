import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MessageRow, Table, TableHead, Td, Th } from "@/components/ui/Table";
import type { CartRow } from "@/features/orders/cart";
import { formatCents, formatMoney } from "@/lib/money";

type Props = {
  rows: CartRow[];
  onQuantityChange: (productId: number, quantity: number) => void;
  onRemove: (productId: number) => void;
};

export function CartTable({ rows, onQuantityChange, onRemove }: Props) {
  return (
    <Table>
      <TableHead>
        <Th>Product</Th>
        <Th align="right">Unit price</Th>
        <Th align="right">Qty</Th>
        <Th align="right">Line total</Th>
        <Th />
      </TableHead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.productId} className="border-b last:border-0">
            <Td>
              {row.product.name}{" "}
              <span className="font-mono text-xs text-gray-400">{row.product.sku}</span>{" "}
              {row.overStock && <Badge tone="amber">only {row.product.stock_quantity} in stock</Badge>}
            </Td>
            <Td align="right">{formatMoney(row.product.price)}</Td>
            <Td align="right">
              <input
                className="input w-20 text-right"
                type="number"
                min={1}
                aria-label={`Quantity for ${row.product.sku}`}
                value={row.quantity}
                onChange={(e) => onQuantityChange(row.productId, Number(e.target.value))}
              />
            </Td>
            <Td align="right">{formatCents(row.lineCents)}</Td>
            <Td align="right">
              <Button variant="link" onClick={() => onRemove(row.productId)}>
                Remove
              </Button>
            </Td>
          </tr>
        ))}
        {rows.length === 0 && (
          <MessageRow colSpan={5}>Your cart is empty. Add a product above.</MessageRow>
        )}
      </tbody>
    </Table>
  );
}

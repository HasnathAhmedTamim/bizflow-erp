import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MessageRow, Table, TableHead, Td, Th } from "@/components/ui/Table";
import type { Product } from "@/features/products/api";
import { StockBadge } from "@/features/products/StockBadge";
import { formatMoney } from "@/lib/money";

type Props = {
  /** undefined = first load still in progress */
  products: Product[] | undefined;
  loading: boolean;
  canManage: boolean;
  onEdit?: (product: Product) => void;
  onToggleActive?: (product: Product) => void;
};

export function ProductTable({ products, loading, canManage, onEdit, onToggleActive }: Props) {
  const columns = canManage ? 6 : 5;

  return (
    <Table loading={loading}>
      <TableHead>
        <Th>SKU</Th>
        <Th>Name</Th>
        <Th align="right">Price</Th>
        <Th align="right">Stock</Th>
        <Th>Status</Th>
        {canManage && <Th />}
      </TableHead>
      <tbody>
        {products?.map((p) => (
          <tr key={p.id} className="border-b last:border-0">
            <Td className="font-mono text-xs">{p.sku}</Td>
            <Td>{p.name}</Td>
            <Td align="right">{formatMoney(p.price)}</Td>
            <Td align="right">
              <StockBadge quantity={p.stock_quantity} />
            </Td>
            <Td>{p.is_active ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}</Td>
            {canManage && (
              <Td align="right" className="space-x-3 whitespace-nowrap">
                <Button variant="link" onClick={() => onEdit?.(p)}>
                  Edit
                </Button>
                <Button variant="link" onClick={() => onToggleActive?.(p)}>
                  {p.is_active ? "Deactivate" : "Activate"}
                </Button>
              </Td>
            )}
          </tr>
        ))}
        {products?.length === 0 && <MessageRow colSpan={columns}>No products found.</MessageRow>}
        {!products && <MessageRow colSpan={columns}>Loading…</MessageRow>}
      </tbody>
    </Table>
  );
}

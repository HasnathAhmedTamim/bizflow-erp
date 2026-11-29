"use client";

import Link from "next/link";
import { Fragment, useState } from "react";

import { MessageRow, Table, TableHead, Td, Th } from "@/components/ui/Table";
import type { Order } from "@/features/orders/api";
import { OrderItemsTable } from "@/features/orders/OrderItemsTable";
import { OrderStatusBadge } from "@/features/orders/OrderStatusBadge";
import { formatMoney } from "@/lib/money";

type Props = {
  /** undefined = first load still in progress */
  orders: Order[] | undefined;
  loading: boolean;
  showCustomer: boolean;
};

export function OrderTable({ orders, loading, showCustomer }: Props) {
  const [openId, setOpenId] = useState<number | null>(null);
  const columns = showCustomer ? 6 : 5;

  return (
    <Table loading={loading}>
      <TableHead>
        <Th>Order</Th>
        {showCustomer && <Th>Customer</Th>}
        <Th>Date</Th>
        <Th align="right">Items</Th>
        <Th align="right">Total</Th>
        <Th>Status</Th>
      </TableHead>
      <tbody>
        {orders?.map((order) => {
          const open = openId === order.id;
          return (
            <Fragment key={order.id}>
              <tr
                className="cursor-pointer border-b hover:bg-gray-50"
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : order.id)}
              >
                <Td className="font-medium">
                  {open ? "▾" : "▸"} #{order.id}
                </Td>
                {showCustomer && <Td>{order.user}</Td>}
                <Td className="text-gray-600">{new Date(order.created_at).toLocaleString()}</Td>
                <Td align="right">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</Td>
                <Td align="right" className="font-medium">
                  {formatMoney(order.total)}
                </Td>
                <Td>
                  <OrderStatusBadge status={order.status} />
                </Td>
              </tr>
              {open && (
                <tr className="border-b bg-gray-50">
                  <td colSpan={columns} className="px-8 py-3">
                    <OrderItemsTable items={order.items} />
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
        {orders?.length === 0 && (
          <MessageRow colSpan={columns}>
            No orders yet.{" "}
            <Link href="/orders/new" className="text-indigo-600 underline">
              Place your first order
            </Link>
          </MessageRow>
        )}
        {!orders && <MessageRow colSpan={columns}>Loading…</MessageRow>}
      </tbody>
    </Table>
  );
}

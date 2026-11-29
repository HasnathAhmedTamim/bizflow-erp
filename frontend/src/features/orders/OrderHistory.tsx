"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/features/auth/AuthProvider";
import { listOrders } from "@/features/orders/api";
import { OrderTable } from "@/features/orders/OrderTable";
import { useApiQuery } from "@/hooks/useApiQuery";

export function OrderHistory() {
  const { user } = useAuth();
  const isStaff = Boolean(user?.is_staff);
  const [page, setPage] = useState(1);
  const { data, error, loading } = useApiQuery(`orders|${page}`, () => listOrders(page));

  return (
    <div className="space-y-5">
      <PageHeader
        title={isStaff ? "All orders" : "My orders"}
        actions={<ButtonLink href="/orders/new">New order</ButtonLink>}
      />

      {error && <Alert>{error}</Alert>}

      <OrderTable
        orders={data?.results ?? (error ? [] : undefined)}
        loading={loading}
        showCustomer={isStaff}
      />

      {data && (
        <Pagination
          noun="order"
          page={page}
          count={data.count}
          hasPrevious={Boolean(data.previous)}
          hasNext={Boolean(data.next)}
          disabled={loading}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}

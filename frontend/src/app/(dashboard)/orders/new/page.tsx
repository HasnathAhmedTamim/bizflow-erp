import type { Metadata } from "next";

import { NewOrderView } from "@/features/orders/NewOrderView";

export const metadata: Metadata = { title: "New order" };

export default function NewOrderPage() {
  return <NewOrderView />;
}

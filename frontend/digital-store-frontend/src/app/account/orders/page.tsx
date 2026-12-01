import type { Metadata } from "next";
import { UserOrdersDashboard } from "@/features/account/components/user-orders-dashboard";

export const metadata: Metadata = {
  title: "Meus pedidos",
};

export default function OrdersPage() {
  return <UserOrdersDashboard />;
}

import type { Metadata } from "next";
import { UserOrdersDashboard } from "@/features/account/components/user-orders-dashboard";

export const metadata: Metadata = {
  title: "Sua conta",
};

export default function OrdersPage() {
  return <UserOrdersDashboard />;
}

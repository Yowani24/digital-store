import type { Metadata } from "next";
import { AdminStoreDashboard } from "@/features/store/components/admin-store-dashboard";

export const metadata: Metadata = {
  title: "Revisão de lojas",
};

export default function AdminStoresPage() {
  return <AdminStoreDashboard />;
}

import type { Metadata } from "next";
import { SellerDashboard } from "@/features/store/components/seller-dashboard";

export const metadata: Metadata = {
  title: "Painel do vendedor",
};

export default function SellerPage() {
  return <SellerDashboard />;
}

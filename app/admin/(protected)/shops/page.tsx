import type { Metadata } from "next";
import { ShopsManager } from "@/components/admin/shops-manager";

export const metadata: Metadata = { title: "Shops" };

export default function ShopsPage() {
  return <ShopsManager />;
}

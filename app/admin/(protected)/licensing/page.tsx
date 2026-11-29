import type { Metadata } from "next";
import { LicensingManager } from "@/components/admin/licensing-manager";

export const metadata: Metadata = { title: "Licensing" };

export default function LicensingPage() {
  return <LicensingManager />;
}

import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { MOTO_ENABLED } from "@/lib/features";

/** The MotoGP riders admin is switched off with the rest of the motorcycle pages (see lib/features.ts). */
export default function RidersAdminLayout({ children }: { children: ReactNode }) {
  if (!MOTO_ENABLED) notFound();
  return children;
}

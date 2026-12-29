import type { ReactNode } from "react";
import { SITE_NAME } from "@/lib/config";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "/contact",
  "Contact Us",
  `Contact ${SITE_NAME} for job posting help, account support, or to report suspicious listings.`
);

export default function ContactLayout({ children }: { children: ReactNode }) {
  return children;
}

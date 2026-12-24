import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "./config";

export function seo(path: string, heading: string, description: string, index = true): Metadata {
  const title = heading + " | " + SITE_NAME;
  const url = new URL(path, SITE_URL).href;
  const images = ["/jobrole-logo-stacked.png"];
  return {
    title, description,
    alternates: { canonical: url },
    robots: { index, follow: true },
    openGraph: { title, description, url, images, siteName: SITE_NAME, locale: "en_IN", type: "website" },
    twitter: { title, description, images, card: "summary" },
  };
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify(data).replace(/</g, "\\u003c"),
  }} />;
}

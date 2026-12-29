import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "./config";

export function seo(
  path: string,
  heading: string,
  description: string,
  index = true,
  keywords?: string[]
): Metadata {
  const title = `${heading} | ${SITE_NAME}`;
  const url = new URL(path, SITE_URL).href;
  const images = [
    {
      url: "/jobrole-logo-horizontal.png",
      width: 1200,
      height: 360,
      alt: `${SITE_NAME} — ${heading}`,
    },
  ];
  return {
    title,
    description,
    keywords,
    alternates: { canonical: url },
    robots: {
      index,
      follow: true,
      googleBot: {
        index,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      title,
      description,
      url,
      images,
      siteName: SITE_NAME,
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      title,
      description,
      images: ["/jobrole-logo-horizontal.png"],
      card: "summary_large_image",
    },
  };
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export function buildBreadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: new URL(item.path, SITE_URL).href,
    })),
  };
}

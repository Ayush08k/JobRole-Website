import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SITE_NAME, SITE_URL } from "@/lib/config";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${SITE_NAME} — Jobs in India for Freshers & Experienced`,
    template: `%s`,
  },
  description:
    "Search verified full-time jobs, work from home jobs, internships, and walk-in interviews across all 29 Indian states. Compare salaries and apply online free on JobRole.",
  keywords: [
    "jobs in India",
    "freshers jobs India",
    "work from home jobs India",
    "remote jobs India",
    "internships in India",
    "walk-in interviews India",
    "IT jobs Bengaluru",
    "jobs in Delhi NCR",
    "jobs in Mumbai",
    "jobs in Hyderabad",
    "jobs in Pune",
    "hiring startups India",
    "jobrole",
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "Employment & Jobs",
  alternates: { canonical: SITE_URL },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [{ url: "/icon.png", type: "image/png" }],
    shortcut: "/icon.png",
    apple: "/apple-icon.png",
  },
  openGraph: {
    title: `${SITE_NAME} — Jobs in India for Freshers & Experienced`,
    description:
      "Search verified full-time jobs, work from home jobs, internships, and walk-in interviews across all 29 Indian states. Apply online free.",
    url: SITE_URL,
    siteName: SITE_NAME,
    images: [
      {
        url: "/jobrole-logo-horizontal.png",
        width: 1200,
        height: 360,
        alt: `${SITE_NAME} Logo`,
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Jobs in India for Freshers & Experienced`,
    description:
      "Search verified full-time jobs, work from home jobs, internships, and walk-in interviews across all 29 Indian states. Apply online free.",
    images: ["/jobrole-logo-horizontal.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/jobrole-logo-stacked.png`,
  };

  return (
    <html
      lang="en-IN"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#f5f7fa] text-[#121224]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}

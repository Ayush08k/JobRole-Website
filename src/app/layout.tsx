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
  title: `${SITE_NAME} — Find Jobs, Build Your Career | jobrole.freelanceayush.com`,
  description:
    "Search verified jobs, internships, and walk-in drives across all 29 Indian states & remote. Apply in one click as a Job Seeker or post jobs and hire top talent as a Recruiter on JobRole.",
  robots: { index: true, follow: true },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [{ url: "/jobrole-logo-stacked.png", type: "image/png" }],
    shortcut: "/jobrole-logo-stacked.png",
    apple: "/jobrole-logo-stacked.png",
  },
  openGraph: {
    title: `${SITE_NAME} — Find Jobs, Build Your Career`,
    description:
      "Search verified jobs, internships, and walk-in drives across all 29 Indian states & remote on JobRole.",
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
    title: `${SITE_NAME} — Find Jobs, Build Your Career`,
    description:
      "Search verified jobs, internships, and walk-in drives across all 29 Indian states & remote on JobRole.",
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

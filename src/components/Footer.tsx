import Link from "next/link";
import { SITE_NAME, SITE_DOMAIN, PARENT_DOMAIN } from "@/lib/config";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-3 px-4 py-8 text-center sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center">
          <img
            src="/jobrole-logo-horizontal.png"
            alt={`${SITE_NAME} Logo`}
            className="h-7 w-auto object-contain"
          />
        </Link>
        <nav aria-label="Explore jobs" className="flex flex-wrap justify-center gap-4 text-sm font-semibold text-[#2557a7]">
          <Link href="/browse/jobs/remote">Work from home jobs</Link>
          <Link href="/browse/internship/all-openings">Internships in India</Link>
          <Link href="/browse/walk-in/all-openings">Walk-in interviews</Link>
          <Link href="/companies">Companies hiring</Link>
          <Link href="/resources">Career advice</Link>
        </nav>
        <nav aria-label="Company and legal" className="flex flex-wrap justify-center gap-4 text-xs font-medium text-slate-500">
          <Link href="/about" className="hover:text-slate-900">About</Link>
          <Link href="/contact" className="hover:text-slate-900">Contact</Link>
          <Link href="/privacy-policy" className="hover:text-slate-900">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-slate-900">Terms</Link>
        </nav>
        <p className="max-w-md text-xs text-slate-500">
          Find your next opportunity or hire top talent faster. Powered by{" "}
          <span className="font-semibold text-slate-700">{PARENT_DOMAIN}</span>.
        </p>
        <p className="text-xs text-slate-400">
          © 2026 {SITE_NAME} ({SITE_DOMAIN}). All rights reserved.
        </p>
      </div>
    </footer>
  );
}

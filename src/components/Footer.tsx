import Link from "next/link";
import { Briefcase } from "lucide-react";
import { SITE_NAME, SITE_DOMAIN, PARENT_DOMAIN } from "@/lib/config";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2557a7] text-white">
                <Briefcase className="h-4 w-4" />
              </div>
              <span className="text-lg font-extrabold text-[#2557a7]">
                {SITE_NAME}
              </span>
            </Link>
            <p className="mt-3 text-sm text-slate-600">
              Find your next opportunity or hire top talent faster. A modern job
              portal powered by{" "}
              <span className="font-semibold text-slate-800">
                {PARENT_DOMAIN}
              </span>
              .
            </p>
            <p className="mt-2 text-xs text-slate-400">{SITE_DOMAIN}</p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Job Seekers
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/browse/jobs/all-openings" className="hover:text-[#2557a7]">
                  Browse Jobs
                </Link>
              </li>
              <li>
                <Link href="/browse/internship/all-openings" className="hover:text-[#2557a7]">
                  Internships
                </Link>
              </li>
              <li>
                <Link href="/browse/walk-in/all-openings" className="hover:text-[#2557a7]">
                  Walk-in Drives
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-[#2557a7]">
                  Career Resources
                </Link>
              </li>
              <li>
                <Link href="/login?mode=register&role=seeker" className="hover:text-[#2557a7]">
                  Seeker Sign Up
                </Link>
              </li>
              <li>
                <Link href="/login?mode=login&role=seeker" className="hover:text-[#2557a7]">
                  Seeker Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Recruiters
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link
                  href="/login?mode=register&role=recruiter"
                  className="hover:text-[#2557a7]"
                >
                  Employer Sign Up
                </Link>
              </li>
              <li>
                <Link
                  href="/login?mode=login&role=recruiter"
                  className="hover:text-[#2557a7]"
                >
                  Recruiter Login
                </Link>
              </li>
              <li>
                <Link
                  href="/recruiter/jobs/new"
                  className="hover:text-[#2557a7]"
                >
                  Post a Job
                </Link>
              </li>
              <li>
                <Link
                  href="/recruiter/dashboard"
                  className="hover:text-[#2557a7]"
                >
                  Manage Applicants
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Account
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/login" className="hover:text-[#2557a7]">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/forgot-password" className="hover:text-[#2557a7]">
                  Reset Password (Email OTP)
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            © 2026 {SITE_NAME} ({SITE_DOMAIN}). All rights reserved.
          </p>
          <p>Built with Next.js, Tailwind CSS & Supabase</p>
        </div>
      </div>
    </footer>
  );
}

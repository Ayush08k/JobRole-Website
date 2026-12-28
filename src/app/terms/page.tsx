import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME, SITE_DOMAIN, PARENT_DOMAIN } from "@/lib/config";

export const metadata: Metadata = {
  title: `Terms of Service | ${SITE_NAME}`,
  description: `Terms and conditions governing the use of ${SITE_NAME}.`,
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <p className="text-xs font-bold uppercase tracking-wider text-[#2557a7]">
          Legal
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Last updated: December 2026 • Applies to {SITE_DOMAIN}
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-lg font-bold text-slate-900">1. Acceptance of Terms</h2>
            <p className="mt-2">
              By accessing or using {SITE_NAME} (operated by {PARENT_DOMAIN}), you agree to
              comply with these Terms of Service and all applicable laws.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">2. User Accounts</h2>
            <p className="mt-2">
              You must provide accurate information during registration and keep your login
              credentials secure. Roles (Job Seeker or Recruiter) are fixed upon account
              creation to maintain platform integrity.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">3. Recruiter Responsibilities</h2>
            <p className="mt-2">
              Recruiters must post only genuine, lawful job, internship, or walk-in
              openings and must never request upfront payments or misleading fees from
              candidates. Spam or fraudulent listings may be removed without notice.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">4. Candidate Responsibilities</h2>
            <p className="mt-2">
              Job seekers must submit accurate profile details, resumes, and answers to
              screening questions. Always verify offer details directly with the hiring
              company before sharing sensitive financial documents.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">5. Limitation of Liability</h2>
            <p className="mt-2">
              {SITE_NAME} acts as a platform connecting candidates and recruiters and does
              not guarantee employment or hiring outcomes. We reserve the right to update
              these terms or suspend accounts that violate our policies.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">6. Contact</h2>
            <p className="mt-2">
              For questions or to report a violation, visit our{" "}
              <Link href="/contact" className="font-semibold text-[#2557a7] underline">
                Contact page
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}

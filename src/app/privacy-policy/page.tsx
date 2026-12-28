import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME, SITE_DOMAIN, PARENT_DOMAIN } from "@/lib/config";

export const metadata: Metadata = {
  title: `Privacy Policy | ${SITE_NAME}`,
  description: `How ${SITE_NAME} collects, uses, and safeguards your personal information.`,
};

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <article className="prose prose-slate max-w-none rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <p className="text-xs font-bold uppercase tracking-wider text-[#2557a7] not-prose">
          Legal
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900 not-prose">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500 not-prose">
          Last updated: December 2026 • Applies to {SITE_DOMAIN}
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-lg font-bold text-slate-900">1. Information We Collect</h2>
            <p className="mt-2">
              When you register or use {SITE_NAME} (operated by {PARENT_DOMAIN}), we may
              collect information you provide directly, including your name, email address,
              phone number, location, skills, work experience, education, resume files,
              company details (for recruiters), screening question answers, and job alerts
              you subscribe to.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">2. How We Use Information</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>To operate your Job Seeker or Recruiter account and deliver job listings.</li>
              <li>To share your application profile and resume with recruiters for roles you apply to.</li>
              <li>To send essential transactional emails such as verification OTPs, password resets, application status updates, and job alerts you opted into.</li>
              <li>To protect the platform against abuse, spam, and unauthorized login attempts.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">3. Cookies & Advertising</h2>
            <p className="mt-2">
              We use essential cookies to keep you securely signed in and improve page
              loading speed. Third-party vendors, including Google AdSense, may use cookies
              to serve ads based on a user&apos;s prior visits to this website or other
              websites. You can opt out of personalized advertising by visiting Google&apos;s
              Ads Settings.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">4. Data Sharing</h2>
            <p className="mt-2">
              We do not sell your personal information. Candidate application details are
              shared only with the owning recruiter of the specific job you apply to. Private
              recruiter notes are never shared with candidates.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">5. Account Deletion</h2>
            <p className="mt-2">
              You may permanently delete your account at any time from your dashboard
              settings. Deleting your account removes your profile, saved jobs, alerts, and
              associated records.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">6. Contact</h2>
            <p className="mt-2">
              If you have questions about this Privacy Policy, please reach out through our{" "}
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

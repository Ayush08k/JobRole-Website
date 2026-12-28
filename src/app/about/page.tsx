import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CheckCircle2, Globe2, ShieldCheck, Users } from "lucide-react";
import { SITE_NAME, SITE_DOMAIN, PARENT_DOMAIN } from "@/lib/config";

export const metadata: Metadata = {
  title: `About Us | ${SITE_NAME}`,
  description: `Learn about ${SITE_NAME} — India's focused job board connecting job seekers, freshers, and startups across all 29 states and remote roles.`,
};

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <p className="text-xs font-bold uppercase tracking-wider text-[#2557a7]">
          About {SITE_NAME}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Connecting talent with genuine opportunities across India
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          {SITE_NAME} ({SITE_DOMAIN}) is a modern hiring platform powered by{" "}
          <span className="font-semibold text-slate-800">{PARENT_DOMAIN}</span>. We
          built {SITE_NAME} to remove the noise from job searching and make it effortless
          for freshers, experienced professionals, startups, and growing teams to connect
          directly.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {[
            {
              icon: Globe2,
              title: "All-India Coverage",
              desc: "Browse full-time roles, internships, walk-in interview drives, and remote openings across every Indian state.",
            },
            {
              icon: ShieldCheck,
              title: "Verified Hiring Signals",
              desc: "Recruiters complete mandatory company details before publishing openings, helping candidates apply with confidence.",
            },
            {
              icon: Users,
              title: "Built for Candidates",
              desc: "Upload your resume once, save jobs, answer custom screening questions inline, and track every status update live.",
            },
            {
              icon: Building2,
              title: "Simple for Startups & HR",
              desc: "Post roles in minutes, schedule interviews, manage shortlists, add private notes, and export clean candidate sheets.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
              >
                <Icon className="h-6 w-6 text-[#2557a7]" />
                <h2 className="mt-3 text-base font-bold text-slate-900">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50/60 p-6">
          <h2 className="text-lg font-bold text-slate-900">What we stand for</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            {[
              "Transparent job descriptions, locations, work modes, and salary ranges.",
              "Fast, clutter-free experience on both mobile and desktop.",
              "Strong privacy and security practices to protect candidate and company data.",
              "Free discovery for job seekers across every role and experience level.",
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/jobs"
            className="rounded-xl bg-[#2557a7] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#164081]"
          >
            Browse Jobs
          </Link>
          <Link
            href="/contact"
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </main>
  );
}

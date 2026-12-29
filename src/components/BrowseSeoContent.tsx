import Link from "next/link";
import { ArrowRight, Briefcase, Building2, MapPin } from "lucide-react";
import { fieldToSlug, JOB_FIELDS, SITE_NAME } from "@/lib/config";

interface BrowseSeoContentProps {
  title: string;
  contextLabel: string;
  description: string;
}

const POPULAR_STATE_LINKS = [
  { label: "Delhi NCR", slug: "delhi-ncr" },
  { label: "Karnataka (Bengaluru)", slug: "karnataka" },
  { label: "Maharashtra (Mumbai & Pune)", slug: "maharashtra" },
  { label: "Telangana (Hyderabad)", slug: "telangana" },
  { label: "Tamil Nadu (Chennai)", slug: "tamil-nadu" },
  { label: "Uttar Pradesh (Noida)", slug: "uttar-pradesh" },
  { label: "Gujarat", slug: "gujarat" },
  { label: "Remote / WFH", slug: "remote" },
];

export function BrowseSeoContent({
  title,
  contextLabel,
  description,
}: BrowseSeoContentProps) {
  const relatedFields = JOB_FIELDS.slice(0, 10);

  return (
    <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
          About {title}
        </h2>
        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-600">
          {description}
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <Briefcase className="h-5 w-5 text-[#2557a7]" />
            <h3 className="mt-2 text-sm font-bold text-slate-900">
              How to apply faster
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Create one {SITE_NAME} Job Seeker profile, upload your resume once,
              and subscribe to daily email alerts for {contextLabel} roles so you
              apply as soon as new openings go live.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <Building2 className="h-5 w-5 text-[#2557a7]" />
            <h3 className="mt-2 text-sm font-bold text-slate-900">
              Hiring for {contextLabel}?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Startups and recruiters can publish verified {contextLabel}{" "}
              openings, add custom screening questions, schedule interviews, and
              manage applicants from one clean dashboard.
            </p>
            <Link
              href="/recruiter/jobs/new"
              className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#2557a7] hover:underline"
            >
              Post a job free <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <MapPin className="h-5 w-5 text-[#2557a7]" />
            <h3 className="mt-2 text-sm font-bold text-slate-900">
              Explore all 29 states
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Compare opportunities across major Indian tech hubs, tier-2 growth
              cities, paid internships, walk-in interview drives, and fully remote
              positions.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 border-t border-slate-100 pt-6 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Browse by Location
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {POPULAR_STATE_LINKS.map((st) => (
                <Link
                  key={st.slug}
                  href={`/browse/jobs/${st.slug}`}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-[#2557a7] hover:text-[#2557a7]"
                >
                  {st.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Browse by Job Field
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {relatedFields.map((field) => (
                <Link
                  key={field}
                  href={`/browse/field/${fieldToSlug(field)}`}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-[#2557a7] hover:text-[#2557a7]"
                >
                  {field}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

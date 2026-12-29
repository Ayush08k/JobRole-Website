import { directory } from "@/lib/public-jobs";
import { fieldToSlug, isSupabaseConfigured, JOB_FIELDS, SITE_NAME } from "@/lib/config";
import { buildBreadcrumbJsonLd, JsonLd, seo } from "@/lib/seo";
import Link from "next/link";
import { Building2, MapPin, ArrowRight, CheckCircle2, ShieldCheck, Users } from "lucide-react";
import { ConfigBanner } from "@/components/ConfigBanner";
import {
  LiquidBlobBackdrop,
  LiquidItem,
  LiquidReveal,
  LiquidStagger,
  LiquidWaveDivider,
} from "@/components/LiquidMotion";

export async function generateMetadata() {
  return seo(
    "/companies",
    "Companies Hiring in India",
    `Explore startups and employers hiring across India on ${SITE_NAME}. Compare open positions, industries, and locations before applying online.`,
    isSupabaseConfigured(),
    [
      "companies hiring in India",
      "startups hiring India",
      "IT companies hiring freshers",
      "remote companies India",
      "verified employers India",
    ]
  );
}

const HIRING_SECTORS = [
  "IT & Software",
  "Fintech",
  "E-commerce",
  "Healthcare & Pharma",
  "Education & Teaching",
  "Digital Marketing & SEO",
  "Sales & Business Development",
  "Human Resources (HR)",
];

export default async function CompaniesPage() {
  const jobs = await directory();
  const map = new Map<
    string,
    {
      name: string;
      openRoles: number;
      locations: Set<string>;
    }
  >();

  for (const job of jobs) {
    const existing = map.get(job.company_name);
    if (existing) {
      existing.openRoles += 1;
      existing.locations.add(job.location);
    } else {
      map.set(job.company_name, {
        name: job.company_name,
        openRoles: 1,
        locations: new Set([job.location]),
      });
    }
  }

  const companies = Array.from(map.values());
  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Companies Hiring", path: "/companies" },
  ]);

  return (
    <div className="min-h-screen">
      <JsonLd data={breadcrumbs} />
      <section className="relative overflow-hidden bg-white pb-8 pt-12">
        <LiquidBlobBackdrop variant="hero" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <LiquidReveal>
            <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
              Top Companies <span className="text-[#2557a7]">Hiring Now</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Discover startups and growing employers hiring freshers, interns, and
              experienced professionals across all 29 Indian states and remote roles.
            </p>
          </LiquidReveal>
        </div>
      </section>

      <LiquidWaveDivider fill="#f5f7fa" />

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        <ConfigBanner compact />

        {companies.length > 0 ? (
          <LiquidStagger className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {companies.map((c) => (
              <LiquidItem key={c.name}>
                <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-[#2557a7] hover:shadow-lg">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-lg font-extrabold text-[#2557a7]">
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h2 className="font-bold text-slate-900">{c.name}</h2>
                        <p className="text-xs font-semibold text-emerald-700">
                          {c.openRoles} active opening
                          {c.openRoles > 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                      <p className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {Array.from(c.locations).join(", ")}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/jobs?q=${encodeURIComponent(c.name)}`}
                    className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-[#2557a7] transition hover:bg-[#2557a7] hover:text-white"
                  >
                    View open roles
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </LiquidItem>
            ))}
          </LiquidStagger>
        ) : (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs sm:p-10">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Register your company on {SITE_NAME}
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
                  Active hiring teams appear automatically in this employer directory as
                  soon as their verified company profile and first job opening are published.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2.5">
                <Link
                  href="/login?mode=register&role=recruiter"
                  className="rounded-xl bg-[#2557a7] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#164081]"
                >
                  Register Company
                </Link>
                <Link
                  href="/jobs"
                  className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Browse All Jobs
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Valuable Employer Directory & Sectors Info (prevents thin/empty Soft 404) */}
        <section className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "Verified Company Profiles",
              desc: "Recruiters complete company name, website, industry, office location, and contact details before publishing openings.",
            },
            {
              icon: Users,
              title: "Direct Candidate Pipeline",
              desc: "Every job includes custom screening questions, instant resume access, interview scheduling, and clean CSV exports.",
            },
            {
              icon: CheckCircle2,
              title: "Free for Job Seekers",
              desc: "Candidates browse employers, compare salaries, and apply directly with one profile across every Indian state.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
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
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-lg font-extrabold text-slate-900">
            Explore Companies &amp; Roles by Sector
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Jump straight into hiring categories across tech, marketing, operations, finance, and more.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {HIRING_SECTORS.map((sector) => {
              const matched = JOB_FIELDS.find(
                (f) => f.toLowerCase().includes(sector.toLowerCase().split(" ")[0])
              );
              return (
                <Link
                  key={sector}
                  href={matched ? `/browse/field/${fieldToSlug(matched)}` : "/jobs"}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#2557a7] hover:text-[#2557a7]"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#2557a7]" />
                  {sector}
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

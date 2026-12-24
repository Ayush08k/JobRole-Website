import { directory } from "@/lib/public-jobs";
import { isSupabaseConfigured } from "@/lib/config";
import { seo } from "@/lib/seo";
import Link from "next/link";
import { Building2, MapPin, ArrowRight } from "lucide-react";
import { ConfigBanner } from "@/components/ConfigBanner";
import {
  LiquidBlobBackdrop,
  LiquidItem,
  LiquidReveal,
  LiquidStagger,
  LiquidWaveDivider,
} from "@/components/LiquidMotion";
export async function generateMetadata() {
  return seo("/companies", "Companies Hiring in India", "Explore employers by city and see how many jobs each company has open in India.", isSupabaseConfigured() && (await directory()).length > 0);
}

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

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden bg-white pb-8 pt-12">
        <LiquidBlobBackdrop variant="hero" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <LiquidReveal>
            <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
              Top Companies <span className="text-[#2557a7]">Hiring Now</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-600">
              Compare open positions and hiring locations at companies across India.
            </p>
          </LiquidReveal>
        </div>
      </section>

      <LiquidWaveDivider fill="#f5f7fa" />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <ConfigBanner compact />
        </div>

        {companies.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <Building2 className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-lg font-bold text-slate-900">
              No companies listed yet
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Companies automatically appear here once recruiters post open jobs.
            </p>
            <Link
              href="/recruiter/jobs/new"
              className="mt-4 inline-block rounded-lg bg-[#2557a7] px-5 py-2 text-sm font-bold text-white hover:bg-[#164081]"
            >
              Post a Job
            </Link>
          </div>
        ) : (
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
                    href="/jobs"
                    className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-[#2557a7] transition hover:bg-[#2557a7] hover:text-white"
                  >
                    View open roles
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </LiquidItem>
            ))}
          </LiquidStagger>
        )}
      </div>
    </div>
  );
}

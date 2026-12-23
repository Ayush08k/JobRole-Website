"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Building2, MapPin, Star, ArrowRight } from "lucide-react";
import { SAMPLE_JOBS } from "@/lib/sample-jobs";
import {
  LiquidBlobBackdrop,
  LiquidItem,
  LiquidReveal,
  LiquidStagger,
  LiquidWaveDivider,
} from "@/components/LiquidMotion";

export default function CompaniesPage() {
  const companies = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        rating: number;
        reviews: number;
        openRoles: number;
        locations: Set<string>;
      }
    >();

    for (const job of SAMPLE_JOBS) {
      const existing = map.get(job.company_name);
      if (existing) {
        existing.openRoles += 1;
        existing.locations.add(job.location);
      } else {
        map.set(job.company_name, {
          name: job.company_name,
          rating: job.rating || 4.1,
          reviews: job.reviews_count || 120,
          openRoles: 1,
          locations: new Set([job.location]),
        });
      }
    }

    return Array.from(map.values());
  }, []);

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
              Explore featured employers posting verified openings across India
              and remote on Jobrole.
            </p>
          </LiquidReveal>
        </div>
      </section>

      <LiquidWaveDivider fill="#f5f7fa" />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <LiquidStagger className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {companies.map((c) => (
            <LiquidItem key={c.name}>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-[#2557a7] hover:shadow-lg">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-lg font-extrabold text-[#2557a7]">
                      {c.name.charAt(0)}
                    </div>
                    <div>
                      <h2 className="font-bold text-slate-900">{c.name}</h2>
                      <p className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {c.rating.toFixed(1)} • {c.reviews.toLocaleString()} reviews
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <p className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {Array.from(c.locations).join(", ")}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      {c.openRoles} active opening{c.openRoles > 1 ? "s" : ""}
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
      </div>
    </div>
  );
}

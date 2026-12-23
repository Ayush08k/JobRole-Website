"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Building2, MapPin, ArrowRight, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { ConfigBanner } from "@/components/ConfigBanner";
import {
  LiquidBlobBackdrop,
  LiquidItem,
  LiquidReveal,
  LiquidStagger,
  LiquidWaveDivider,
} from "@/components/LiquidMotion";
import { LOCAL_PREVIEW_JOBS } from "@/lib/local-jobs";
import type { Job } from "@/lib/types";

export default function CompaniesPage() {
  const { configured } = useAuth();
  const [jobs, setJobs] = useState<Job[]>(configured ? [] : LOCAL_PREVIEW_JOBS);
  const [loading, setLoading] = useState(configured);

  useEffect(() => {
    if (!configured) {
      setJobs(LOCAL_PREVIEW_JOBS);
      setLoading(false);
      return;
    }
    const supabase = createClient();
    supabase
      .from("jobs")
      .select("*")
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setJobs(data as Job[]);
        setLoading(false);
      });
  }, [configured]);

  const companies = useMemo(() => {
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

    return Array.from(map.values());
  }, [jobs]);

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
              Live employer directory fetched directly from Supabase job
              postings.
            </p>
          </LiquidReveal>
        </div>
      </section>

      <LiquidWaveDivider fill="#f5f7fa" />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <ConfigBanner compact />
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-[#2557a7]" />
          </div>
        ) : companies.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <Building2 className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-lg font-bold text-slate-900">
              No companies listed yet
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Companies automatically appear here once recruiters post open jobs
              in Supabase.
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

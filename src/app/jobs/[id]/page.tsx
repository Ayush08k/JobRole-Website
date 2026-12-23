"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  IndianRupee,
  Loader2,
  MapPin,
  Star,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { ApplyModal } from "@/components/ApplyModal";
import { formatRelativeDate, formatSalary } from "@/lib/config";
import { LOCAL_PREVIEW_JOBS } from "@/lib/local-jobs";
import type { Job } from "@/lib/types";

export default function JobDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { user, configured } = useAuth();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(configured);
  const [applied, setApplied] = useState(false);
  const [showApply, setShowApply] = useState(false);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    if (!configured) {
      setJob(LOCAL_PREVIEW_JOBS.find((j) => j.id === id) || null);
      setLoading(false);
      return;
    }

    const supabase = createClient();
    supabase
      .from("jobs")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        if (data) setJob(data as Job);
        setLoading(false);
      });

    if (user) {
      supabase
        .from("applications")
        .select("id")
        .eq("job_id", id)
        .eq("seeker_id", user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) setApplied(true);
        });
    }
  }, [id, configured, user]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#2557a7]" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Job not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This listing may have been closed or removed by the recruiter.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-[#2557a7] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#164081]"
        >
          Browse All Jobs
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link
        href="/"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#2557a7]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all jobs
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-2xl font-extrabold text-[#2557a7]">
                {job.company_name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-bold text-slate-700">
                    Job ID: {job.job_code || job.id.slice(0, 8).toUpperCase()}
                  </span>
                </div>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  {job.title}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-[#2557a7]">
                    {job.company_name}
                  </span>
                  {job.rating && (
                    <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {job.rating.toFixed(1)}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {job.location} ({job.work_mode})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-4 w-4 text-slate-400" />
                    {job.experience_min}-{job.experience_max} yrs
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <IndianRupee className="h-4 w-4 text-slate-400" />
                    {formatSalary(job.salary_min, job.salary_max, job.currency)}
                  </span>
                </div>
              </div>
            </div>

            {applied ? (
              <span className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-2.5 text-sm font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Applied
              </span>
            ) : (
              <button
                onClick={() => {
                  if (!user) {
                    router.push(
                      `/login?mode=login&role=seeker&redirect=/jobs/${job.id}`
                    );
                    return;
                  }
                  setShowApply(true);
                }}
                className="shrink-0 rounded-lg bg-[#2557a7] px-7 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#164081]"
              >
                Apply Now
              </button>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              Posted {formatRelativeDate(job.created_at)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" />
              Openings: {job.openings}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {job.job_type}
            </span>
          </div>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          {job.skills && job.skills.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-slate-900">Key Skills</h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2557a7]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="text-base font-bold text-slate-900">
              Job Description
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {job.description}
            </p>
          </div>

          {job.responsibilities && job.responsibilities.length > 0 && (
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Responsibilities
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                {job.responsibilities.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {job.requirements && job.requirements.length > 0 && (
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Requirements
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                {job.requirements.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {showApply && (
        <ApplyModal
          job={job}
          onClose={() => setShowApply(false)}
          onApplied={() => setApplied(true)}
        />
      )}
    </div>
  );
}

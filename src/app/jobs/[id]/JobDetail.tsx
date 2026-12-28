"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  IndianRupee,
  MapPin,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { ApplyModal } from "@/components/ApplyModal";
import { ShareJobButton } from "@/components/ShareJobButton";
import { formatRelativeDate, formatSalary } from "@/lib/config";
import { getDeadlineInfo, isSafeHttpUrl } from "@/lib/hiring-helpers";
import type { Job } from "@/lib/types";

export default function JobDetail({ job }: { job: Job }) {
  const router = useRouter();
  const id = job.id;
  const { user, configured } = useAuth();
  const [applied, setApplied] = useState(false);
  const [showApply, setShowApply] = useState(false);
  const deadline = getDeadlineInfo(job.expires_at);

  useEffect(() => {
    if (configured && user) {
      const supabase = createClient();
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
                  {job.is_verified_recruiter && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified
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

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-4">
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
              {deadline.label && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                    deadline.expired
                      ? "bg-rose-50 text-rose-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  {deadline.expired
                    ? `Closed on ${deadline.label}`
                    : `Apply by ${deadline.label}`}
                </span>
              )}
            </div>
            <ShareJobButton
              jobId={job.id}
              jobTitle={job.title}
              companyName={job.company_name}
            />
          </div>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          {job.job_type === "Walk-in" &&
            (job.walkin_date || job.walkin_time || job.walkin_venue) && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
                <h2 className="flex items-center gap-2 text-sm font-bold text-amber-950">
                  <CalendarDays className="h-4 w-4 text-amber-700" />
                  Walk-in Drive Details
                </h2>
                <div className="mt-3 grid gap-2 text-sm text-amber-950 sm:grid-cols-2">
                  {job.walkin_date && (
                    <p>
                      <span className="font-semibold">Date:</span>{" "}
                      {new Date(job.walkin_date).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  )}
                  {job.walkin_time && (
                    <p>
                      <span className="font-semibold">Time:</span>{" "}
                      {job.walkin_time}
                    </p>
                  )}
                  {job.walkin_venue && (
                    <p className="sm:col-span-2">
                      <span className="font-semibold">Venue:</span>{" "}
                      {job.walkin_venue}
                    </p>
                  )}
                </div>
                {job.walkin_map_url && isSafeHttpUrl(job.walkin_map_url) && (
                  <a
                    href={job.walkin_map_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                  >
                    Open in Google Maps
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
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

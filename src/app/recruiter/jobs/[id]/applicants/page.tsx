"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Loader2,
  Mail,
  MapPin,
  User,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { CandidateProfileModal } from "@/components/CandidateProfileModal";
import { STATUS_STYLES, formatRelativeDate } from "@/lib/config";
import {
  getCache,
  getViewedCandidatesFromCookie,
  markCandidateViewedCookie,
  setCache,
} from "@/lib/cache";
import type { Application, ApplicationStatus, Job } from "@/lib/types";

export default function JobApplicantsPage() {
  const params = useParams<{ id: string }>();
  const jobId = params?.id;
  const { configured } = useAuth();

  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedCandidate, setSelectedCandidate] =
    useState<Application | null>(null);
  const [viewedIds, setViewedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(configured);

  useEffect(() => {
    setViewedIds(getViewedCandidatesFromCookie());
  }, []);

  const openCandidateProfile = (app: Application) => {
    const key = app.seeker_id || app.id;
    const cached = getCache<Application>(`candidate_${key}`);
    setSelectedCandidate(cached ? { ...app, ...cached } : app);
    setCache(`candidate_${key}`, app);
    setViewedIds(markCandidateViewedCookie(key));
  };

  useEffect(() => {
    if (!jobId) {
      setLoading(false);
      return;
    }
    if (!configured) {
      if (typeof window !== "undefined") {
        try {
          const rawJobs = window.localStorage.getItem(
            "jobrole_local_posted_jobs"
          );
          const localJobs: Job[] = rawJobs ? JSON.parse(rawJobs) : [];
          const matchedJob = localJobs.find((j) => j.id === jobId) || null;
          setJob(matchedJob);

          const rawApps = window.localStorage.getItem(
            "jobrole_local_applications"
          );
          const localApps: Application[] = rawApps ? JSON.parse(rawApps) : [];
          setApplications(localApps.filter((a) => a.job_id === jobId));
        } catch {
          setApplications([]);
        }
      }
      setLoading(false);
      return;
    }

    const supabase = createClient();
    Promise.all([
      supabase.from("jobs").select("*").eq("id", jobId).single(),
      supabase
        .from("applications")
        .select("*, seeker:profiles(*)")
        .eq("job_id", jobId)
        .order("created_at", { ascending: false }),
    ]).then(([jobRes, appsRes]) => {
      if (jobRes.data) setJob(jobRes.data as Job);
      if (appsRes.data)
        setApplications(appsRes.data as unknown as Application[]);
      setLoading(false);
    });
  }, [configured, jobId]);

  const updateStatus = async (
    applicationId: string,
    status: ApplicationStatus
  ) => {
    if (!configured) {
      setApplications((prev) => {
        const next = prev.map((a) =>
          a.id === applicationId ? { ...a, status } : a
        );
        if (typeof window !== "undefined") {
          try {
            const raw = window.localStorage.getItem(
              "jobrole_local_applications"
            );
            const allApps: Application[] = raw ? JSON.parse(raw) : [];
            const merged = allApps.map((a) =>
              a.id === applicationId ? { ...a, status } : a
            );
            window.localStorage.setItem(
              "jobrole_local_applications",
              JSON.stringify(merged)
            );
          } catch {
            // ignore
          }
        }
        return next;
      });
      return;
    }
    const supabase = createClient();
    const { error } = await supabase
      .from("applications")
      .update({ status })
      .eq("id", applicationId);

    if (!error) {
      setApplications((prev) =>
        prev.map((a) => (a.id === applicationId ? { ...a, status } : a))
      );
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        href="/recruiter/dashboard"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#2557a7]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Recruiter Dashboard
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900">
          Applicants{job ? ` — ${job.title}` : ""}
        </h1>
        {job && (
          <p className="mt-1 text-sm text-slate-600">
            <span className="mr-2 rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
              Job ID: {job.job_code || job.id.slice(0, 8).toUpperCase()}
            </span>
            {job.company_name} • {job.location} ({job.work_mode})
          </p>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#2557a7]" />
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            No applicants yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Applications submitted for this job will appear here with candidate
            resumes.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const style = STATUS_STYLES[app.status] || STATUS_STYLES.applied;
            return (
              <div
                key={app.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900">
                        {app.seeker?.full_name || "Candidate"}
                      </h2>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${style.bg} ${style.text} ${style.border}`}
                      >
                        {style.label}
                      </span>
                      {viewedIds.has(app.seeker_id || app.id) && (
                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                          Viewed
                        </span>
                      )}
                    </div>
                    {app.seeker?.headline && (
                      <p className="mt-0.5 text-sm text-slate-700">
                        {app.seeker.headline}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      {app.seeker?.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5" />
                          {app.seeker.email}
                        </span>
                      )}
                      {app.seeker?.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {app.seeker.location}
                        </span>
                      )}
                      <span>Applied {formatRelativeDate(app.created_at)}</span>
                      {app.notice_period && (
                        <span>Notice: {app.notice_period}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openCandidateProfile(app)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3.5 py-2 text-xs font-bold text-[#2557a7] hover:bg-blue-100"
                    >
                      <User className="h-3.5 w-3.5" />
                      View Profile
                    </button>
                    {app.resume_url && (
                      <a
                        href={app.resume_url}
                        target="_blank"
                        rel="noreferrer"
                        download
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-200"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Resume
                      </a>
                    )}
                    <select
                      value={app.status}
                      onChange={(e) =>
                        updateStatus(
                          app.id,
                          e.target.value as ApplicationStatus
                        )
                      }
                      aria-label="Update applicant status"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#2557a7]"
                    >
                      <option value="applied">Applied</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="interview">Interview</option>
                      <option value="hired">Hired</option>
                      <option value="rejected">Not Selected</option>
                    </select>
                  </div>
                </div>

                {app.cover_letter && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
                    <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                      Cover Note
                    </span>
                    {app.cover_letter}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <CandidateProfileModal
        application={selectedCandidate}
        onClose={() => setSelectedCandidate(null)}
      />
    </div>
  );
}

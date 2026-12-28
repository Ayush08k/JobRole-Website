"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Download,
  Loader2,
  Mail,
  MapPin,
  Search,
  User,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { ConfigBanner } from "@/components/ConfigBanner";
import { CandidateProfileModal } from "@/components/CandidateProfileModal";
import { STATUS_STYLES, formatRelativeDate } from "@/lib/config";
import { resumeViewerUrl } from "@/lib/hiring-helpers";
import {
  getCache,
  getViewedCandidatesFromCookie,
  markCandidateViewedCookie,
  setCache,
} from "@/lib/cache";
import type { Application, ApplicationStatus } from "@/lib/types";

export default function RecruiterCandidatesPage() {
  const { user, configured } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedCandidate, setSelectedCandidate] =
    useState<Application | null>(null);
  const [viewedIds, setViewedIds] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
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
    if (!configured) {
      if (typeof window !== "undefined") {
        try {
          const rawApps = window.localStorage.getItem(
            "jobrole_local_applications"
          );
          const localApps: Application[] = rawApps ? JSON.parse(rawApps) : [];
          setApplications(localApps);
        } catch {
          setApplications([]);
        }
      }
      setLoading(false);
      return;
    }
    if (!user) {
      setLoading(false);
      return;
    }

    const supabase = createClient();
    supabase
      .from("jobs")
      .select("id")
      .eq("recruiter_id", user.id)
      .then(async ({ data: jobRows }) => {
        const jobIds = (jobRows || []).map((j) => j.id);
        if (jobIds.length === 0) {
          setLoading(false);
          return;
        }
        const { data: apps } = await supabase
          .from("applications")
          .select("*, job:jobs(id, job_code, title, location), seeker:profiles(*)")
          .in("job_id", jobIds)
          .order("created_at", { ascending: false });

        if (apps) {
          setApplications(apps as unknown as Application[]);
        }
        setLoading(false);
      });
  }, [configured, user]);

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
          window.localStorage.setItem(
            "jobrole_local_applications",
            JSON.stringify(next)
          );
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
      if (status !== "applied") {
        fetch("/api/applications/status-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ applicationId, status }),
        }).catch(() => {});
      }
    }
  };

  const filtered = applications.filter((app) => {
    if (statusFilter !== "all" && app.status !== statusFilter) return false;
    if (query.trim()) {
      const hay = [
        app.seeker?.full_name,
        app.seeker?.email,
        app.seeker?.headline,
        app.job?.title,
        app.job?.job_code,
        ...(app.seeker?.skills || []),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(query.trim().toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Candidates &amp; Applicants
          </h1>
          <p className="text-sm text-slate-600">
            Review, filter, shortlist, and download resumes across all your job
            postings.
          </p>
        </div>
        <Link
          href="/recruiter/jobs/new"
          className="inline-flex items-center justify-center rounded-lg bg-[#2557a7] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#164081]"
        >
          Post a Job
        </Link>
      </div>

      <div className="mb-5">
        <ConfigBanner compact />
      </div>

      {/* Search & Status Filter */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by candidate name, skill, Job ID, or role..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#2557a7]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:border-[#2557a7]"
        >
          <option value="all">All Statuses</option>
          <option value="applied">Applied</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="interview">Interview</option>
          <option value="hired">Hired</option>
          <option value="rejected">Not Selected</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#2557a7]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            No candidates found
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Incoming applicants across all your job postings will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const style = STATUS_STYLES[app.status] || STATUS_STYLES.applied;
            return (
              <div
                key={app.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {app.seeker?.full_name || "Candidate"}
                    </h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${style.bg} ${style.text} ${style.border}`}
                    >
                      {style.label}
                    </span>
                    {viewedIds.has(app.seeker_id || app.id) && (
                      <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                        Viewed
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm font-medium text-[#2557a7]">
                    {app.job?.job_code ? `${app.job.job_code} • ` : ""}
                    {app.job?.title || "Job Role"}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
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
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openCandidateProfile(app)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-[#2557a7] hover:bg-blue-100"
                  >
                    <User className="h-3.5 w-3.5" />
                    View Profile
                  </button>
                  {app.resume_url && (
                    <a
                      href={resumeViewerUrl(app.resume_url, "download")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Resume
                    </a>
                  )}
                  <select
                    value={app.status}
                    onChange={(e) =>
                      updateStatus(app.id, e.target.value as ApplicationStatus)
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#2557a7]"
                  >
                    <option value="applied">Applied</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interview">Interview</option>
                    <option value="hired">Hired</option>
                    <option value="rejected">Not Selected</option>
                  </select>
                </div>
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

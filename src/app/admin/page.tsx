"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  BarChart3,
  Briefcase,
  Building2,
  Loader2,
  Mail,
  MessageSquarePlus,
  ShieldAlert,
  Star,
  Trash2,
} from "lucide-react";
import { getStateLabel } from "@/lib/config";

interface AdminOverview {
  analytics: {
    totalSeekers: number;
    totalRecruiters: number;
    totalJobs: number;
    openJobs: number;
    totalApplications: number;
    jobsByState: Record<string, number>;
    appFunnel: Record<string, number>;
  };
  recruiters: {
    id: string;
    full_name: string;
    email: string;
    company_name: string;
    company_website: string;
    company_industry: string;
    location: string;
    is_verified_recruiter: boolean;
  }[];
  jobs: {
    id: string;
    job_code: string;
    title: string;
    company_name: string;
    state: string;
    location: string;
    job_type: string;
    status: string;
    is_featured: boolean;
    created_at: string;
  }[];
  messages: {
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    created_at: string;
  }[];
  feedbacks?: {
    id: string;
    user_name: string;
    user_email: string;
    user_role: string;
    page_url: string;
    problem: string;
    image_filename: string;
    emailed: boolean;
    created_at: string;
  }[];
}

type AdminTab = "analytics" | "recruiters" | "jobs" | "messages" | "feedbacks";

function AdminPageInner() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get("tab") as AdminTab | null;
  const validTabs: AdminTab[] = [
    "analytics",
    "recruiters",
    "jobs",
    "messages",
    "feedbacks",
  ];
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<AdminTab>(
    initialParam && validTabs.includes(initialParam)
      ? initialParam
      : "analytics"
  );

  useEffect(() => {
    const t = searchParams.get("tab") as AdminTab | null;
    if (t && validTabs.includes(t)) {
      setTab(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteJob, setConfirmDeleteJob] = useState<{
    id: string;
    title: string;
    company_name: string;
  } | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview");
      const json = await res.json();
      if (!res.ok) {
        setError(
          res.status === 403 || res.status === 401
            ? "Admin access required. Sign in with an administrator account."
            : json.error || "Unable to load admin console."
        );
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError("Unable to load admin console.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const performAction = async (
    action: "toggle_verified" | "toggle_featured" | "delete_job",
    id: string,
    value?: boolean
  ) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, value }),
      });
      if (res.ok) {
        await load();
      }
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#2557a7]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <ShieldAlert className="mx-auto h-12 w-12 text-rose-500" />
        <h1 className="mt-4 text-xl font-extrabold text-slate-900">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <Link
          href="/login"
          className="mt-5 inline-block rounded-xl bg-[#2557a7] px-5 py-2.5 text-sm font-bold text-white"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  const topStates = Object.entries(data.analytics.jobsByState)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-[#2557a7]">
          Administrator
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Platform Admin Console
        </h1>
        <p className="text-sm text-slate-600">
          Verify recruiters, moderate postings, feature jobs, and monitor platform growth.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200">
        {[
          { key: "analytics", label: "Analytics", icon: BarChart3 },
          {
            key: "recruiters",
            label: `Recruiters (${data.recruiters.length})`,
            icon: Building2,
          },
          { key: "jobs", label: `Jobs (${data.jobs.length})`, icon: Briefcase },
          {
            key: "messages",
            label: `Messages (${data.messages.length})`,
            icon: Mail,
          },
          {
            key: "feedbacks",
            label: `Feedback (${data.feedbacks?.length || 0})`,
            icon: MessageSquarePlus,
          },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key as typeof tab)}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
              tab === key
                ? "border-[#2557a7] text-[#2557a7]"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === "analytics" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Job Seekers", value: data.analytics.totalSeekers },
              { label: "Recruiters", value: data.analytics.totalRecruiters },
              {
                label: "Open / Total Jobs",
                value: `${data.analytics.openJobs} / ${data.analytics.totalJobs}`,
              },
              { label: "Applications", value: data.analytics.totalApplications },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {s.label}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {s.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">
                Application Funnel
              </h2>
              <div className="mt-4 space-y-2.5 text-sm">
                {Object.entries(data.analytics.appFunnel).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2"
                  >
                    <span className="capitalize text-slate-700">{k}</span>
                    <span className="font-bold text-slate-900">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">
                Top States by Postings
              </h2>
              <div className="mt-4 space-y-2.5 text-sm">
                {topStates.length === 0 ? (
                  <p className="text-xs text-slate-400">No postings yet.</p>
                ) : (
                  topStates.map(([slug, count]) => (
                    <div
                      key={slug}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2"
                    >
                      <span className="text-slate-700">
                        {slug === "unspecified" ? "Unspecified" : getStateLabel(slug)}
                      </span>
                      <span className="font-bold text-slate-900">{count}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "recruiters" && (
        <div className="space-y-3">
          {data.recruiters.map((r) => (
            <div
              key={r.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-slate-900">
                    {r.company_name || "Unnamed Company"}
                  </p>
                  {r.is_verified_recruiter && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  {r.full_name} • {r.email} • {r.company_industry || "General"} •{" "}
                  {r.location || "India"}
                </p>
              </div>
              <button
                type="button"
                disabled={busyId === r.id}
                onClick={() =>
                  performAction(
                    "toggle_verified",
                    r.id,
                    !r.is_verified_recruiter
                  )
                }
                className={`rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-60 ${
                  r.is_verified_recruiter
                    ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                }`}
              >
                {r.is_verified_recruiter ? "Revoke Badge" : "Approve Verified ✓"}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "jobs" && (
        <div className="space-y-3">
          {data.jobs.map((j) => (
            <div
              key={j.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                    {j.job_code}
                  </span>
                  <Link
                    href={`/jobs/${j.id}`}
                    className="font-bold text-slate-900 hover:text-[#2557a7]"
                  >
                    {j.title}
                  </Link>
                  {j.is_featured && (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      Featured
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  {j.company_name} • {j.location} • {j.job_type} • Status:{" "}
                  {j.status}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === j.id}
                  onClick={() =>
                    performAction("toggle_featured", j.id, !j.is_featured)
                  }
                  className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    j.is_featured
                      ? "border border-amber-300 bg-amber-50 text-amber-900"
                      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Star className="h-3.5 w-3.5" />
                  {j.is_featured ? "Unfeature" : "Feature"}
                </button>
                <button
                  type="button"
                  disabled={busyId === j.id}
                  onClick={() =>
                    setConfirmDeleteJob({
                      id: j.id,
                      title: j.title,
                      company_name: j.company_name,
                    })
                  }
                  className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                  aria-label="Delete job"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "messages" && (
        <div className="space-y-3">
          {data.messages.length === 0 ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No contact messages yet.
            </p>
          ) : (
            data.messages.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">
                    {m.subject || "General Inquiry"}
                  </p>
                  <span className="text-xs text-slate-400">
                    {new Date(m.created_at).toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="text-xs text-[#2557a7]">
                  {m.name} ({m.email})
                </p>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                  {m.message}
                </p>
              </div>
            ))
          )}
        </div>
      )}
      {tab === "feedbacks" && (
        <div className="space-y-3">
          {!data.feedbacks || data.feedbacks.length === 0 ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No feedback submitted yet.
            </p>
          ) : (
            data.feedbacks.map((f) => (
              <div
                key={f.id}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-900">
                      {f.user_name || "Anonymous"}
                    </p>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#2557a7]">
                      {f.user_role || "Guest"}
                    </span>
                    {f.image_filename && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        Attachment: {f.image_filename}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(f.created_at).toLocaleString("en-IN")}
                  </span>
                </div>
                {f.user_email && (
                  <p className="text-xs text-[#2557a7]">{f.user_email}</p>
                )}
                {f.page_url && (
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">
                    {f.page_url}
                  </p>
                )}
                <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                  {f.problem}
                </p>
              </div>
            ))
          )}
        </div>
      )}
      <AnimatePresence>
        {confirmDeleteJob && (
          <motion.div
            key="admin-del-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmDeleteJob(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          >
            <motion.div
              key="admin-del-dialog"
              initial={{ opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl"
            >
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <Trash2 className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Delete this job posting?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                <span className="font-semibold text-slate-900">
                  {confirmDeleteJob.title}
                </span>{" "}
                at {confirmDeleteJob.company_name} will be permanently removed.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteJob(null)}
                  className="rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const target = confirmDeleteJob;
                    setConfirmDeleteJob(null);
                    await performAction("delete_job", target.id);
                  }}
                  className="rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
                >
                  Yes, Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#2557a7]" />
        </div>
      }
    >
      <AdminPageInner />
    </Suspense>
  );
}

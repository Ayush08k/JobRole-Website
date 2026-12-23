"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Save,
  Upload,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { ConfigBanner } from "@/components/ConfigBanner";
import { STATUS_STYLES, formatRelativeDate, formatSalary } from "@/lib/config";
import { LOCAL_PREVIEW_JOBS } from "@/lib/local-jobs";
import type { Application, Job } from "@/lib/types";

function SeekerDashboardInner() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "profile"
      ? "profile"
      : searchParams.get("tab") === "saved"
      ? "saved"
      : "applications";

  const { user, profile, configured, refreshProfile } = useAuth();
  const [tab, setTab] = useState<"applications" | "saved" | "profile">(
    initialTab
  );

  useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (paramTab === "profile" || paramTab === "saved") {
      setTab(paramTab);
    } else {
      setTab("applications");
    }
  }, [searchParams]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [savedJobs, setSavedJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(configured);

  // Profile form
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [expYears, setExpYears] = useState("0");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [saveErr, setSaveErr] = useState("");

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setPhone(profile.phone || "");
      setLocation(profile.location || "");
      setHeadline(profile.headline || "");
      setBio(profile.bio || "");
      setSkillsText((profile.skills || []).join(", "));
      setExpYears(String(profile.experience_years ?? 0));
    }
  }, [profile]);

  useEffect(() => {
    if (!configured) {
      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem("jobrole_saved_jobs");
          const ids: string[] = raw ? JSON.parse(raw) : [];
          setSavedJobs(
            LOCAL_PREVIEW_JOBS.filter((j) => ids.includes(j.id))
          );
        } catch {
          setSavedJobs([]);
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
    Promise.all([
      supabase
        .from("applications")
        .select("*, job:jobs(*)")
        .eq("seeker_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("saved_jobs")
        .select("job:jobs(*)")
        .eq("seeker_id", user.id)
        .order("created_at", { ascending: false }),
    ]).then(([appsRes, savedRes]) => {
      if (appsRes.data) setApplications(appsRes.data as unknown as Application[]);
      if (savedRes.data) {
        const list = (savedRes.data as unknown as { job: Job }[])
          .map((row) => row.job)
          .filter(Boolean);
        setSavedJobs(list);
      }
      setLoading(false);
    });
  }, [configured, user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured || !user) return;
    setSaving(true);
    setSaveMsg("");

    try {
      const supabase = createClient();
      let resumeUrl = profile?.resume_url || "";
      let resumeFilename = profile?.resume_filename || "";

      if (resumeFile) {
        const ext = resumeFile.name.split(".").pop() || "pdf";
        const path = `${user.id}/${Date.now()}-resume.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from("resumes")
          .upload(path, resumeFile, { upsert: true });
        if (!uploadErr) {
          const { data } = supabase.storage.from("resumes").getPublicUrl(path);
          resumeUrl = data.publicUrl;
          resumeFilename = resumeFile.name;
        }
      }

      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const { error } = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            email: user.email || profile?.email || "",
            role: "seeker",
            full_name: fullName.trim(),
            phone: phone.trim(),
            location: location.trim(),
            headline: headline.trim(),
            bio: bio.trim(),
            skills,
            experience_years: Number(expYears) || 0,
            resume_url: resumeUrl,
            resume_filename: resumeFilename,
          },
          { onConflict: "id" }
        );

      if (error) {
        setSaveErr(error.message);
      } else {
        setSaveErr("");
        setSaveMsg("Profile saved to database!");
        setResumeFile(null);
        await refreshProfile();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUnsave = async (jobId: string) => {
    if (!configured) {
      const next = savedJobs.filter((j) => j.id !== jobId);
      setSavedJobs(next);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "jobrole_saved_jobs",
          JSON.stringify(next.map((j) => j.id))
        );
      }
      return;
    }
    if (!user) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("saved_jobs")
      .delete()
      .eq("job_id", jobId)
      .eq("seeker_id", user.id);
    if (!error) {
      setSavedJobs((prev) => prev.filter((j) => j.id !== jobId));
    }
  };

  const shortlistedCount = applications.filter(
    (a) => a.status === "shortlisted" || a.status === "interview" || a.status === "hired"
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Job Seeker Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Track your applications, saved jobs, and keep your profile ready for
            recruiters.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-lg bg-[#2557a7] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#164081]"
        >
          Find More Jobs
        </Link>
      </div>

      <div className="mb-6">
        <ConfigBanner compact />
      </div>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Applied Jobs
          </p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">
            {applications.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Shortlisted / Interview
          </p>
          <p className="mt-1 text-3xl font-extrabold text-emerald-600">
            {shortlistedCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Saved Jobs
          </p>
          <p className="mt-1 text-3xl font-extrabold text-[#2557a7]">
            {savedJobs.length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200">
        {[
          { key: "applications", label: "My Applications", icon: Briefcase },
          { key: "saved", label: "Saved Jobs", icon: Bookmark },
          { key: "profile", label: "Profile & Resume", icon: User },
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

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#2557a7]" />
        </div>
      ) : tab === "applications" ? (
        applications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <Briefcase className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-lg font-bold text-slate-900">
              No applications yet
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Start applying to jobs and track every status update right here.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-lg bg-[#2557a7] px-5 py-2 text-sm font-bold text-white hover:bg-[#164081]"
            >
              Browse Jobs
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {applications.map((app) => {
              const style =
                STATUS_STYLES[app.status] || STATUS_STYLES.applied;
              return (
                <div
                  key={app.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {app.job?.job_code && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                          {app.job.job_code}
                        </span>
                      )}
                      <Link
                        href={`/jobs/${app.job_id}`}
                        className="text-base font-bold text-slate-900 hover:text-[#2557a7] hover:underline"
                      >
                        {app.job?.title || "Job Role"}
                      </Link>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600">
                      {app.job?.company_name} • {app.job?.location}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Applied {formatRelativeDate(app.created_at)}
                      {app.notice_period ? ` • Notice: ${app.notice_period}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-bold ${style.bg} ${style.text} ${style.border}`}
                    >
                      {style.label}
                    </span>
                    {app.resume_url && (
                      <a
                        href={app.resume_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Resume
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : tab === "saved" ? (
        savedJobs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <Bookmark className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-lg font-bold text-slate-900">
              No saved jobs
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Bookmark jobs while browsing to review and apply later.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {savedJobs.map((job) => (
              <div
                key={job.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                    {job.job_code || job.id.slice(0, 8).toUpperCase()}
                  </span>
                  <h3 className="mt-1 font-bold text-slate-900">{job.title}</h3>
                  <p className="text-sm text-slate-600">
                    {job.company_name} • {job.location}
                  </p>
                  <p className="mt-2 text-xs font-semibold text-emerald-700">
                    {formatSalary(job.salary_min, job.salary_max, job.currency)}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <Link
                    href={`/jobs/${job.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2557a7] hover:underline"
                  >
                    View & Apply
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleUnsave(job.id)}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
        >
          {saveMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              {saveMsg}
            </div>
          )}
          {saveErr && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {saveErr}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Preferred Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Bengaluru / Remote"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Total Experience (Years)
              </label>
              <input
                type="number"
                min={0}
                value={expYears}
                onChange={(e) => setExpYears(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Profile Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g., Full Stack Developer | React, Next.js & Node.js"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Short Bio / Summary
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell recruiters about your experience, strengths, and career goals..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Skills (comma separated)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="React.js, TypeScript, Node.js, SQL"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Default Resume (PDF / DOCX)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                <Upload className="h-4 w-4" />
                {resumeFile ? resumeFile.name : "Upload Resume"}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="hidden"
                  onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                />
              </label>
              {profile?.resume_url && (
                <a
                  href={profile.resume_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#2557a7] hover:underline"
                >
                  <FileText className="h-4 w-4" />
                  View current resume
                </a>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || !configured}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2557a7] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#164081] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Profile
          </button>
        </form>
      )}
    </div>
  );
}

export default function SeekerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#2557a7]" />
        </div>
      }
    >
      <SeekerDashboardInner />
    </Suspense>
  );
}

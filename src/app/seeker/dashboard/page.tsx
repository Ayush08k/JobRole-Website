"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Award,
  Bookmark,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { ConfigBanner } from "@/components/ConfigBanner";
import { ProfileProgress } from "@/components/ProfileProgress";
import { DeleteAccountSection } from "@/components/DeleteAccountSection";
import { JobAlertCard } from "@/components/JobAlertCard";
import {
  JOB_FIELDS,
  STATUS_STYLES,
  formatRelativeDate,
  formatSalary,
} from "@/lib/config";
import { LOCAL_PREVIEW_JOBS } from "@/lib/local-jobs";
import { isSafeHttpUrl, resumeViewerUrl } from "@/lib/hiring-helpers";
import type {
  Application,
  CertificateItem,
  ExperienceItem,
  Job,
} from "@/lib/types";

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
  const [interestedFields, setInterestedFields] = useState<string[]>([]);
  const [expYears, setExpYears] = useState("0");
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [saveErr, setSaveErr] = useState("");

  const addExperience = () => {
    setExperiences((prev) => [
      ...prev,
      {
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "",
        company: "",
        duration: "",
        description: "",
      },
    ]);
  };

  const updateExperience = (
    id: string,
    field: keyof Omit<ExperienceItem, "id">,
    value: string
  ) => {
    setExperiences((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeExperience = (id: string) => {
    setExperiences((prev) => prev.filter((item) => item.id !== id));
  };

  const addCertificate = () => {
    setCertificates((prev) => [
      ...prev,
      {
        id: `cert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: "",
        company: "",
        issue_date: "",
        description: "",
        drive_link: "",
      },
    ]);
  };

  const updateCertificate = (
    id: string,
    field: keyof Omit<CertificateItem, "id">,
    value: string
  ) => {
    setCertificates((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeCertificate = (id: string) => {
    setCertificates((prev) => prev.filter((item) => item.id !== id));
  };

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setPhone(profile.phone || "");
      setLocation(profile.location || "");
      setHeadline(profile.headline || "");
      setBio(profile.bio || "");
      setSkillsText((profile.skills || []).join(", "));
      setInterestedFields(profile.interested_fields || []);
      setExpYears(String(profile.experience_years ?? 0));
      setExperiences(profile.experiences || []);
      setCertificates(profile.certificates || []);
    }
    if (!configured && typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("jobrole_interested_fields");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setInterestedFields(parsed);
        }
      } catch {
        // ignore
      }
    }
  }, [profile, configured]);

  const toggleInterest = (field: string) => {
    setInterestedFields((prev) =>
      prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]
    );
  };

  useEffect(() => {
    if (!configured) {
      if (typeof window !== "undefined") {
        try {
          const rawSaved = window.localStorage.getItem("jobrole_saved_jobs");
          const savedIds: string[] = rawSaved ? JSON.parse(rawSaved) : [];
          const rawPosted = window.localStorage.getItem(
            "jobrole_local_posted_jobs"
          );
          const postedJobs: Job[] = rawPosted ? JSON.parse(rawPosted) : [];
          const allLocalJobs = [...postedJobs, ...LOCAL_PREVIEW_JOBS];
          setSavedJobs(
            allLocalJobs.filter((j) => savedIds.includes(j.id))
          );

          const rawApps = window.localStorage.getItem(
            "jobrole_local_applications"
          );
          const localApps: Application[] = rawApps ? JSON.parse(rawApps) : [];
          setApplications(localApps);
        } catch {
          setSavedJobs([]);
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
    Promise.all([
      supabase
        .from("applications")
        .select(
          "id, job_id, seeker_id, resume_url, resume_filename, cover_letter, screening_answers, expected_salary, notice_period, status, interview_at, interview_mode, interview_link, created_at, updated_at, job:jobs(*)"
        )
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
    if (!configured) {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "jobrole_interested_fields",
          JSON.stringify(interestedFields)
        );
      }
      setSaveErr("");
      setSaveMsg("Interests saved locally! Your home page will now prioritize these fields.");
      return;
    }
    if (!user) return;
    setSaving(true);
    setSaveMsg("");

    try {
      const supabase = createClient();
      let resumeUrl = profile?.resume_url || "";
      let resumeFilename = profile?.resume_filename || "";

      if (resumeFile) {
        if (resumeFile.size > 1024 * 1024) {
          setSaveErr("Resume file is too large. Maximum allowed size is 1 MB.");
          setSaving(false);
          return;
        }
        const safeExt = (resumeFile.name.split(".").pop() || "pdf")
          .replace(/[^a-zA-Z0-9]/g, "")
          .toLowerCase()
          .slice(0, 8) || "pdf";
        const path = `${user.id}/${Date.now()}-resume.${safeExt}`;
        const { error: uploadErr } = await supabase.storage
          .from("resumes")
          .upload(path, resumeFile, { upsert: true });
        if (!uploadErr) {
          // Store private storage object path (served via authorized short-lived signed URLs)
          resumeUrl = path;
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
            interested_fields: interestedFields,
            experience_years: Number(expYears) || 0,
            experiences: experiences.filter(
              (x) => x.role.trim() || x.company.trim()
            ),
            certificates: certificates.filter(
              (c) => c.name.trim() || c.company.trim()
            ),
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

      <ProfileProgress
        title="Profile Completion"
        items={[
          { label: "Full Name", done: Boolean(profile?.full_name?.trim()) },
          { label: "Phone Number", done: Boolean(profile?.phone?.trim()) },
          { label: "Location", done: Boolean(profile?.location?.trim()) },
          { label: "Headline", done: Boolean(profile?.headline?.trim()) },
          { label: "About / Bio", done: Boolean(profile?.bio?.trim()) },
          { label: "Key Skills", done: Boolean(profile?.skills?.length) },
          { label: "Interested Fields", done: Boolean(profile?.interested_fields?.length) },
          { label: "Resume Upload", done: Boolean(profile?.resume_url?.trim()) },
        ]}
        actionLabel="Complete Profile"
        onAction={() => setTab("profile")}
      />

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
                    {app.status === "interview" && app.interview_at && (
                      <div className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-lg border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-medium text-purple-900">
                        <CalendarClock className="h-3.5 w-3.5 text-purple-700" />
                        <span>
                          {new Date(app.interview_at).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>
                        {app.interview_mode && <span>• {app.interview_mode}</span>}
                        {app.interview_link && (
                          <span className="max-w-[220px] truncate underline">
                            {app.interview_link}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-bold ${style.bg} ${style.text} ${style.border}`}
                    >
                      {style.label}
                    </span>
                    {app.resume_url && (
                      <a
                        href={resumeViewerUrl(app.resume_url, "view")}
                        target="_blank"
                        rel="noopener noreferrer"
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
          noValidate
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
                Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Phone Number <span className="text-rose-600">*</span>
              </label>
              <input
                type="tel"
                required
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
                Preferred Location <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Bengaluru / Remote"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Total Experience (Years) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                required
                min={0}
                value={expYears}
                onChange={(e) => setExpYears(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Profile Headline <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g., Full Stack Developer | React, Next.js & Node.js"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Short Bio / Summary <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell recruiters about your experience, strengths, and career goals..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Skills (comma separated) <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="React.js, TypeScript, Node.js, SQL"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
            />
          </div>

          {/* Interested Fields (personalizes the Home page feed) */}
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              Interested Job Fields{" "}
              <span className="font-normal text-slate-500">
                (Used to personalize your home page feed)
              </span>
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {JOB_FIELDS.slice(0, 18).map((field) => {
                const active = interestedFields.includes(field);
                return (
                  <button
                    key={field}
                    type="button"
                    onClick={() => toggleInterest(field)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-[#2557a7] bg-[#2557a7] text-white shadow-xs"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#2557a7] hover:text-[#2557a7]"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {field}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Previous Experience Section (details only, no file upload) */}
          <div className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Briefcase className="h-4 w-4 text-[#2557a7]" />
                  Previous Experience
                </h3>
                <p className="text-xs text-slate-500">
                  Add your past roles and what you worked on (no file required)
                </p>
              </div>
              <button
                type="button"
                onClick={addExperience}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2557a7] hover:bg-blue-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Experience
              </button>
            </div>

            {experiences.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-500">
                No previous experience added yet. Click &ldquo;Add Experience&rdquo; to share your work history.
              </p>
            ) : (
              <div className="space-y-3">
                {experiences.map((exp, idx) => (
                  <div
                    key={exp.id}
                    className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600">
                        Experience #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeExperience(exp.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        value={exp.role}
                        onChange={(e) =>
                          updateExperience(exp.id, "role", e.target.value)
                        }
                        placeholder="Role / Job Title"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                      />
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) =>
                          updateExperience(exp.id, "company", e.target.value)
                        }
                        placeholder="Company Name"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                      />
                      <input
                        type="text"
                        value={exp.duration}
                        onChange={(e) =>
                          updateExperience(exp.id, "duration", e.target.value)
                        }
                        placeholder="e.g., Jan 2024 - Present"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={exp.description}
                      onChange={(e) =>
                        updateExperience(exp.id, "description", e.target.value)
                      }
                      placeholder="Describe what you built, your responsibilities, and key achievements there..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Certificates Section (Name, Company, Issue Date, Description, Public Google Drive Link) */}
          <div className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Award className="h-4 w-4 text-[#2557a7]" />
                  Certificates{" "}
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    Optional
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  Share certificates with a public Google Drive link (set visibility to &ldquo;Anyone with the link&rdquo;)
                </p>
              </div>
              <button
                type="button"
                onClick={addCertificate}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2557a7] hover:bg-blue-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Certificate
              </button>
            </div>

            {certificates.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-500">
                No certificates added yet. Click &ldquo;Add Certificate&rdquo; to showcase verified achievements.
              </p>
            ) : (
              <div className="space-y-3">
                {certificates.map((cert, idx) => (
                  <div
                    key={cert.id}
                    className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600">
                        Certificate #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCertificate(cert.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        value={cert.name}
                        onChange={(e) =>
                          updateCertificate(cert.id, "name", e.target.value)
                        }
                        placeholder="Certificate Name"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                      />
                      <input
                        type="text"
                        value={cert.company}
                        onChange={(e) =>
                          updateCertificate(cert.id, "company", e.target.value)
                        }
                        placeholder="Issuing Company / Org"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                      />
                      <input
                        type="month"
                        value={cert.issue_date}
                        onChange={(e) =>
                          updateCertificate(
                            cert.id,
                            "issue_date",
                            e.target.value
                          )
                        }
                        aria-label="Issue Date"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={cert.description}
                      onChange={(e) =>
                        updateCertificate(
                          cert.id,
                          "description",
                          e.target.value
                        )
                      }
                      placeholder="Short description of what you learned or achieved..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                    />
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Google Drive Link{" "}
                        <span className="font-normal text-amber-700">
                          (Must be set to Public / Anyone with the link can view)
                        </span>
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={cert.drive_link}
                          onChange={(e) =>
                            updateCertificate(
                              cert.id,
                              "drive_link",
                              e.target.value
                            )
                          }
                          placeholder="https://drive.google.com/file/d/..."
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                        />
                        {cert.drive_link.trim() && isSafeHttpUrl(cert.drive_link.trim()) && (
                          <a
                            href={cert.drive_link.trim()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#2557a7] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#164081]"
                          >
                            View
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Default Resume (PDF, Image, or DOCX — Max 1 MB){" "}
              <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                <Upload className="h-4 w-4" />
                {resumeFile ? resumeFile.name : "Upload Resume (max 1 MB)"}
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    if (file && file.size > 1024 * 1024) {
                      setSaveErr(
                        `"${file.name}" is ${(
                          file.size /
                          (1024 * 1024)
                        ).toFixed(2)} MB. Maximum allowed size is 1 MB.`
                      );
                      setResumeFile(null);
                      e.target.value = "";
                      return;
                    }
                    setSaveErr("");
                    setResumeFile(file);
                  }}
                />
              </label>
              {profile?.resume_url && (
                <a
                  href={resumeViewerUrl(profile.resume_url, "view")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#2557a7] hover:underline"
                >
                  <FileText className="h-4 w-4" />
                  View current resume
                </a>
              )}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Allowed: PDF, PNG, JPG, WEBP, DOC, DOCX • Max size: 1 MB. Required
              when applying to a job (you can save other sections first).
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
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
      {!loading && tab === "profile" && (
        <div className="max-w-3xl">
          <JobAlertCard />
          <DeleteAccountSection />
        </div>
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

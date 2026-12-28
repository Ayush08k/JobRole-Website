"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  PlusCircle,
  Save,
  Trash2,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { ConfigBanner } from "@/components/ConfigBanner";
import { ProfileProgress } from "@/components/ProfileProgress";
import { DeleteAccountSection } from "@/components/DeleteAccountSection";
import { formatRelativeDate, formatSalary } from "@/lib/config";
import type { Job } from "@/lib/types";

interface JobWithCount extends Job {
  applicantCount: number;
}

function RecruiterDashboardInner() {
  const searchParams = useSearchParams();
  const { user, profile, configured, refreshProfile } = useAuth();
  const [tab, setTab] = useState<"jobs" | "company">(
    searchParams.get("tab") === "company" ? "company" : "jobs"
  );

  useEffect(() => {
    setTab(searchParams.get("tab") === "company" ? "company" : "jobs");
  }, [searchParams]);
  const [jobs, setJobs] = useState<JobWithCount[]>([]);
  const [loading, setLoading] = useState(configured);
  const [confirmReopenJob, setConfirmReopenJob] =
    useState<JobWithCount | null>(null);
  const [confirmCloseJob, setConfirmCloseJob] =
    useState<JobWithCount | null>(null);
  const [confirmDeleteJob, setConfirmDeleteJob] =
    useState<JobWithCount | null>(null);

  // Company profile form state (stored in public.profiles)
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [recruiterDesignation, setRecruiterDesignation] = useState("");
  const [companySize, setCompanySize] = useState("11-50");
  const [companyIndustry, setCompanyIndustry] = useState("IT & Software");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [savingCompany, setSavingCompany] = useState(false);
  const [companyMsg, setCompanyMsg] = useState("");
  const [companyErr, setCompanyErr] = useState("");

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setCompanyName(profile.company_name || "");
      setRecruiterDesignation(profile.recruiter_designation || "");
      setCompanySize(profile.company_size || "11-50");
      setCompanyIndustry(profile.company_industry || "IT & Software");
      setCompanyWebsite(profile.company_website || "");
      setPhone(profile.phone || "");
      setLocation(profile.location || "");
      setBio(profile.bio || "");
    }
  }, [profile]);

  const loadJobs = async () => {
    if (!configured) {
      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem("jobrole_local_posted_jobs");
          const localRows: Job[] = raw ? JSON.parse(raw) : [];
          const rawApps = window.localStorage.getItem(
            "jobrole_local_applications"
          );
          const localApps: { job_id: string }[] = rawApps
            ? JSON.parse(rawApps)
            : [];
          const counts = new Map<string, number>();
          for (const app of localApps) {
            counts.set(app.job_id, (counts.get(app.job_id) || 0) + 1);
          }
          setJobs(
            localRows.map((j) => ({
              ...j,
              applicantCount: counts.get(j.id) || 0,
            }))
          );
        } catch {
          setJobs([]);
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
    const { data: jobRows } = await supabase
      .from("jobs")
      .select("*")
      .eq("recruiter_id", user.id)
      .order("created_at", { ascending: false });

    if (!jobRows) {
      setLoading(false);
      return;
    }

    const jobIds = jobRows.map((j) => j.id);
    const counts = new Map<string, number>();

    if (jobIds.length > 0) {
      const { data: apps } = await supabase
        .from("applications")
        .select("job_id")
        .in("job_id", jobIds);
      for (const row of apps || []) {
        counts.set(row.job_id, (counts.get(row.job_id) || 0) + 1);
      }
    }

    setJobs(
      (jobRows as Job[]).map((j) => ({
        ...j,
        applicantCount: counts.get(j.id) || 0,
      }))
    );
    setLoading(false);
  };

  useEffect(() => {
    loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configured, user]);

  const handleToggleClick = (job: JobWithCount) => {
    if (job.status === "closed") {
      setConfirmReopenJob(job);
      return;
    }
    setConfirmCloseJob(job);
  };

  const toggleJobStatus = async (job: JobWithCount) => {
    setConfirmReopenJob(null);
    setConfirmCloseJob(null);
    const nextStatus: "open" | "closed" =
      job.status === "open" ? "closed" : "open";
    if (!configured) {
      setJobs((prev) => {
        const updated = prev.map((j) =>
          j.id === job.id ? { ...j, status: nextStatus } : j
        );
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            "jobrole_local_posted_jobs",
            JSON.stringify(updated)
          );
        }
        return updated;
      });
      return;
    }
    const supabase = createClient();
    const { error } = await supabase
      .from("jobs")
      .update({ status: nextStatus })
      .eq("id", job.id);
    if (!error) {
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j))
      );
    }
  };

  const deleteJob = async (jobId: string) => {
    setConfirmDeleteJob(null);
    if (!configured) {
      setJobs((prev) => {
        const updated = prev.filter((j) => j.id !== jobId);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            "jobrole_local_posted_jobs",
            JSON.stringify(updated)
          );
        }
        return updated;
      });
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.from("jobs").delete().eq("id", jobId);
    if (!error) {
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
    }
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured || !user) return;
    setSavingCompany(true);
    setCompanyMsg("");
    setCompanyErr("");

    try {
      const supabase = createClient();
      const { error } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          email: user.email || profile?.email || "",
          role: "recruiter",
          full_name: fullName.trim(),
          company_name: companyName.trim(),
          recruiter_designation: recruiterDesignation.trim(),
          company_size: companySize,
          company_industry: companyIndustry,
          company_website: companyWebsite.trim(),
          phone: phone.trim(),
          location: location.trim(),
          bio: bio.trim(),
        },
        { onConflict: "id" }
      );
      if (error) {
        setCompanyErr(error.message);
      } else {
        setCompanyMsg("Company profile saved to database!");
        await refreshProfile();
      }
    } finally {
      setSavingCompany(false);
    }
  };

  const totalApplicants = jobs.reduce((sum, j) => sum + j.applicantCount, 0);
  const activeJobs = jobs.filter((j) => j.status === "open").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Recruiter Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            {profile?.company_name
              ? `Managing hiring for ${profile.company_name}`
              : "Post new jobs, review candidates, and shortlist top talent."}
          </p>
        </div>
        <Link
          href="/recruiter/jobs/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2557a7] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#164081]"
        >
          <PlusCircle className="h-4 w-4" />
          Post a New Job
        </Link>
      </div>

      <div className="mb-6">
        <ConfigBanner compact />
      </div>

      <ProfileProgress
        title="Company Profile Completion"
        items={[
          { label: "Recruiter Full Name", done: Boolean(profile?.full_name?.trim()) },
          { label: "Company Name", done: Boolean(profile?.company_name?.trim()) },
          { label: "Your Designation", done: Boolean(profile?.recruiter_designation?.trim()) },
          { label: "Company Size", done: Boolean(profile?.company_size?.trim()) },
          { label: "Industry", done: Boolean(profile?.company_industry?.trim()) },
          { label: "Official Website", done: Boolean(profile?.company_website?.trim()) },
          { label: "Contact Phone", done: Boolean(profile?.phone?.trim()) },
          { label: "Office Location", done: Boolean(profile?.location?.trim()) },
          { label: "About Company", done: Boolean(profile?.bio?.trim()) },
        ]}
        actionLabel="Complete Company Profile"
        onAction={() => setTab("company")}
      />

      {/* Stats */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Posted Jobs
          </p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">
            {jobs.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Active Openings
          </p>
          <p className="mt-1 text-3xl font-extrabold text-emerald-600">
            {activeJobs}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Applicants
          </p>
          <p className="mt-1 text-3xl font-extrabold text-[#2557a7]">
            {totalApplicants}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab("jobs")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
            tab === "jobs"
              ? "border-[#2557a7] text-[#2557a7]"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          <Briefcase className="h-4 w-4" />
          Job Postings
        </button>
        <button
          onClick={() => setTab("company")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
            tab === "company"
              ? "border-[#2557a7] text-[#2557a7]"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          <Building2 className="h-4 w-4" />
          Company Profile
        </button>
      </div>

      {tab === "jobs" ? (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">
              Your Job Postings
            </h2>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-[#2557a7]" />
            </div>
          ) : jobs.length === 0 ? (
            <div className="p-12 text-center">
              <Briefcase className="mx-auto h-10 w-10 text-slate-300" />
              <h3 className="mt-3 text-lg font-bold text-slate-900">
                No jobs posted yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Publish your first opening to start receiving applications on
                Jobrole.
              </p>
              <Link
                href="/recruiter/jobs/new"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#2557a7] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#164081]"
              >
                <PlusCircle className="h-4 w-4" />
                Post Your First Job
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                        {job.job_code || job.id.slice(0, 8).toUpperCase()}
                      </span>
                      <Link
                        href={`/jobs/${job.id}`}
                        className="text-base font-bold text-slate-900 hover:text-[#2557a7] hover:underline"
                      >
                        {job.title}
                      </Link>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          job.status === "open"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {job.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {job.location} ({job.work_mode}) • {job.job_type} •{" "}
                      {formatSalary(
                        job.salary_min,
                        job.salary_max,
                        job.currency
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Posted {formatRelativeDate(job.created_at)} • Openings:{" "}
                      {job.openings}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/recruiter/jobs/${job.id}/applicants`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3.5 py-2 text-xs font-bold text-[#2557a7] hover:bg-blue-100"
                    >
                      <Users className="h-3.5 w-3.5" />
                      {job.applicantCount} Applicants
                    </Link>
                    <Link
                      href={`/recruiter/jobs/${job.id}/edit`}
                      title="Edit job"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <button
                      onClick={() => handleToggleClick(job)}
                      title={
                        job.status === "open" ? "Close job" : "Reopen job"
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {job.status === "open" ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Close
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Reopen
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => setConfirmDeleteJob(job)}
                      title="Delete job"
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-2xl">
          <form
            onSubmit={handleSaveCompany}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
          {companyMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              {companyMsg}
            </div>
          )}
          {companyErr && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {companyErr}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Recruiter Full Name <span className="text-rose-600">*</span>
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
                Registered Company Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Your Designation <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={recruiterDesignation}
                onChange={(e) => setRecruiterDesignation(e.target.value)}
                placeholder="e.g., HR Manager"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Company Size <span className="text-rose-600">*</span>
              </label>
              <select
                value={companySize}
                onChange={(e) => setCompanySize(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              >
                <option value="1-10">1 - 10 employees</option>
                <option value="11-50">11 - 50 employees</option>
                <option value="51-200">51 - 200 employees</option>
                <option value="201-500">201 - 500 employees</option>
                <option value="500+">500+ employees</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Industry <span className="text-rose-600">*</span>
              </label>
              <select
                value={companyIndustry}
                onChange={(e) => setCompanyIndustry(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              >
                <option>IT & Software</option>
                <option>Fintech</option>
                <option>E-commerce</option>
                <option>Healthcare</option>
                <option>Education</option>
                <option>Marketing & Agency</option>
                <option>Manufacturing</option>
                <option>Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Official Company Website <span className="text-rose-600">*</span>
              </label>
              <input
                type="url"
                required
                value={companyWebsite}
                onChange={(e) => setCompanyWebsite(e.target.value)}
                placeholder="https://freelanceayush.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Official Contact Phone <span className="text-rose-600">*</span>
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

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Headquarters / Office Location <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Bengaluru, India"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              About Company <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Briefly describe your company, culture, and mission..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
            />
          </div>

          <button
            type="submit"
            disabled={savingCompany || !configured}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2557a7] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#164081] disabled:opacity-60"
          >
            {savingCompany ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Company Profile
          </button>
          </form>
          <DeleteAccountSection />
        </div>
      )}

      {/* Animated Confirmation Popup: Reopen Closed Job */}
      <AnimatePresence>
        {confirmReopenJob && (
          <motion.div
            key="reopen-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setConfirmReopenJob(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
          >
            <motion.div
              key="reopen-dialog"
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl"
            >
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Eye className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Reopen this job?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                <span className="font-semibold text-slate-900">
                  {confirmReopenJob.title}
                </span>{" "}
                will become visible to job seekers again and accept new
                applications.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmReopenJob(null)}
                  className="rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => toggleJobStatus(confirmReopenJob)}
                  className="rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  Yes, Reopen
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Confirmation Popup: Close / Stop Hiring Job */}
      <AnimatePresence>
        {confirmCloseJob && (
          <motion.div
            key="close-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setConfirmCloseJob(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
          >
            <motion.div
              key="close-dialog"
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl"
            >
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                <EyeOff className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Stop hiring &amp; close job?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                <span className="font-semibold text-slate-900">
                  {confirmCloseJob.title}
                </span>{" "}
                will be hidden from job seekers and stop accepting new
                applications. You can reopen it anytime.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmCloseJob(null)}
                  className="rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => toggleJobStatus(confirmCloseJob)}
                  className="rounded-xl bg-amber-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-amber-700"
                >
                  Yes, Close Job
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Confirmation Popup: Delete Job */}
      <AnimatePresence>
        {confirmDeleteJob && (
          <motion.div
            key="delete-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setConfirmDeleteJob(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
          >
            <motion.div
              key="delete-dialog"
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl"
            >
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <Trash2 className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Delete this job posting?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                <span className="font-semibold text-slate-900">
                  {confirmDeleteJob.title}
                </span>{" "}
                will be permanently removed.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteJob(null)}
                  className="rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => deleteJob(confirmDeleteJob.id)}
                  className="rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-700"
                >
                  Yes, Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function RecruiterDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#2557a7]" />
        </div>
      }
    >
      <RecruiterDashboardInner />
    </Suspense>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Briefcase, Loader2, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { ConfigBanner } from "@/components/ConfigBanner";
import {
  EXPERIENCE_PRESETS,
  INDIAN_STATES,
  JOB_FIELDS,
} from "@/lib/config";
import type { JobType, WorkMode } from "@/lib/types";

export default function NewJobPage() {
  const router = useRouter();
  const { user, profile, configured } = useAuth();

  const [title, setTitle] = useState("");
  const [companyName, setCompanyName] = useState(profile?.company_name || "");
  const [field, setField] = useState(JOB_FIELDS[0]);
  const [stateVal, setStateVal] = useState("delhi-ncr");
  const [location, setLocation] = useState("");
  const [workMode, setWorkMode] = useState<WorkMode>("Hybrid");
  const [jobType, setJobType] = useState<JobType>("Full-time");
  const [expMin, setExpMin] = useState("0");
  const [expMax, setExpMax] = useState("1");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [openings, setOpenings] = useState("1");
  const [skillsText, setSkillsText] = useState("");
  const [description, setDescription] = useState("");
  const [responsibilitiesText, setResponsibilitiesText] = useState("");
  const [requirementsText, setRequirementsText] = useState("");
  const [walkinDate, setWalkinDate] = useState("");
  const [walkinTime, setWalkinTime] = useState("");
  const [walkinVenue, setWalkinVenue] = useState("");
  const [walkinMapUrl, setWalkinMapUrl] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [screeningQuestions, setScreeningQuestions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const MAX_QUESTIONS = 20;

  // Enforce genuine company profile completion before posting any job (like Indeed / Naukri)
  const missingCompanyFields: string[] = [];
  if (configured && profile?.role === "recruiter") {
    if (!profile.full_name?.trim()) missingCompanyFields.push("Recruiter Full Name");
    if (!profile.company_name?.trim()) missingCompanyFields.push("Registered Company Name");
    if (!profile.recruiter_designation?.trim()) missingCompanyFields.push("Your Designation");
    if (!profile.company_size?.trim()) missingCompanyFields.push("Company Size");
    if (!profile.company_industry?.trim()) missingCompanyFields.push("Industry");
    if (!profile.company_website?.trim()) missingCompanyFields.push("Official Company Website");
    if (!profile.phone?.trim()) missingCompanyFields.push("Official Contact Phone");
    if (!profile.location?.trim()) missingCompanyFields.push("Office / HQ Location");
    if (!profile.bio?.trim()) missingCompanyFields.push("About Company");
  }
  const companyProfileIncomplete = missingCompanyFields.length > 0;

  const addQuestion = () => {
    if (screeningQuestions.length >= MAX_QUESTIONS) return;
    setScreeningQuestions((prev) => [...prev, ""]);
  };

  const updateQuestion = (index: number, value: string) => {
    setScreeningQuestions((prev) =>
      prev.map((q, i) => (i === index ? value : q))
    );
  };

  const removeQuestion = (index: number) => {
    setScreeningQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (companyProfileIncomplete) {
      setError(
        `Please complete your Company Profile before posting a job. Missing: ${missingCompanyFields.join(
          ", "
        )}.`
      );
      return;
    }

    if (jobType === "Walk-in") {
      if (!walkinDate || !walkinTime.trim() || !walkinVenue.trim()) {
        setError(
          "Please fill Walk-in Date, Time Slot, and Venue Address for a Walk-in Drive."
        );
        return;
      }
    }

    const expiresAtIso = expiresAt
      ? new Date(`${expiresAt}T23:59:59+05:30`).toISOString()
      : null;

    if (!configured) {
      const cleanedQuestions = screeningQuestions
        .map((q) => q.trim())
        .filter(Boolean)
        .slice(0, MAX_QUESTIONS);
      const localRaw =
        typeof window !== "undefined"
          ? window.localStorage.getItem("jobrole_local_posted_jobs")
          : null;
      let existing: Record<string, unknown>[] = [];
      try {
        existing = localRaw ? JSON.parse(localRaw) : [];
      } catch {
        existing = [];
      }
      const nextNum = 1015 + existing.length;
      const jobCode = `JOB-2026-${nextNum}`;
      const newJob = {
        id: `local-posted-${Date.now()}`,
        job_code: jobCode,
        recruiter_id: user?.id || "demo-recruiter-1",
        title: title.trim(),
        company_name: (companyName || profile?.company_name || "Demo Company").trim(),
        field,
        state: stateVal,
        location: location.trim(),
        work_mode: workMode,
        job_type: jobType,
        experience_min: Number(expMin) || 0,
        experience_max: Number(expMax) || 2,
        salary_min: salaryMin ? Number(salaryMin) : null,
        salary_max: salaryMax ? Number(salaryMax) : null,
        currency: "INR",
        openings: Number(openings) || 1,
        skills: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        description: description.trim(),
        responsibilities: responsibilitiesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        requirements: requirementsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        screening_questions: cleanedQuestions,
        walkin_date: jobType === "Walk-in" ? walkinDate || null : null,
        walkin_time: jobType === "Walk-in" ? walkinTime.trim() : "",
        walkin_venue: jobType === "Walk-in" ? walkinVenue.trim() : "",
        walkin_map_url: jobType === "Walk-in" ? walkinMapUrl.trim() : "",
        expires_at: expiresAtIso,
        status: "open",
        created_at: new Date().toISOString(),
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "jobrole_local_posted_jobs",
          JSON.stringify([newJob, ...existing])
        );
      }
      router.push(`/recruiter/dashboard?created=${encodeURIComponent(jobCode)}`);
      router.refresh();
      return;
    }

    if (!user) {
      setError("Please sign in as a Recruiter to post a job.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const responsibilities = responsibilitiesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const requirements = requirementsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const { data: created, error: insertError } = await supabase
        .from("jobs")
        .insert({
          recruiter_id: user.id,
          title: title.trim(),
          company_name: (companyName || profile?.company_name || "").trim(),
          field,
          state: stateVal,
          location: location.trim(),
          work_mode: workMode,
          job_type: jobType,
          experience_min: Number(expMin) || 0,
          experience_max: Number(expMax) || 2,
          salary_min: salaryMin ? Number(salaryMin) : null,
          salary_max: salaryMax ? Number(salaryMax) : null,
          currency: "INR",
          openings: Number(openings) || 1,
          skills,
          description: description.trim(),
          responsibilities,
          requirements,
          screening_questions: screeningQuestions
            .map((q) => q.trim())
            .filter(Boolean)
            .slice(0, MAX_QUESTIONS),
          walkin_date: jobType === "Walk-in" ? walkinDate || null : null,
          walkin_time: jobType === "Walk-in" ? walkinTime.trim() : "",
          walkin_venue: jobType === "Walk-in" ? walkinVenue.trim() : "",
          walkin_map_url: jobType === "Walk-in" ? walkinMapUrl.trim() : "",
          expires_at: expiresAtIso,
          status: "open",
        })
        .select("id, job_code")
        .single();

      if (insertError) {
        setError(insertError.message);
        setSubmitting(false);
        return;
      }

      const codeParam = created?.job_code
        ? `?created=${encodeURIComponent(created.job_code)}`
        : "";
      router.push(`/recruiter/dashboard${codeParam}`);
      router.refresh();
    } catch {
      setError("Failed to post job. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        href="/recruiter/dashboard"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#2557a7]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Recruiter Dashboard
      </Link>

      <div className="mb-4">
        <ConfigBanner compact />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2557a7]">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Post a New Job
            </h1>
            <p className="text-sm text-slate-600">
              Reach thousands of job seekers on Jobrole
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {companyProfileIncomplete && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-bold">
                Complete your Company Profile before posting a job
              </p>
              <p className="mt-1 text-xs">
                Missing required fields:{" "}
                <span className="font-semibold">
                  {missingCompanyFields.join(", ")}
                </span>
              </p>
              <Link
                href="/recruiter/dashboard?tab=company"
                className="mt-3 inline-block rounded-lg bg-[#2557a7] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#164081]"
              >
                Complete Company Profile →
              </Link>
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Job Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Senior React Developer"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g., FreelanceAyush Tech Labs"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Job Field / Category *
              </label>
              <select
                value={field}
                onChange={(e) => setField(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              >
                {JOB_FIELDS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                State *
              </label>
              <select
                value={stateVal}
                onChange={(e) => setStateVal(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              >
                {INDIAN_STATES.filter((s) => s.slug !== "all-openings").map(
                  (s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                City / Location *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Bengaluru / Noida / Remote"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Work Mode *
              </label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Job Type *
              </label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value as JobType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              >
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Walk-in">Walk-in</option>
                <option value="Contract">Contract</option>
                <option value="Part-time">Part-time</option>
                <option value="Freelance">Freelance</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Experience Level *
              </label>
              <select
                onChange={(e) => {
                  const preset = EXPERIENCE_PRESETS.find(
                    (p) => p.label === e.target.value
                  );
                  if (preset) {
                    setExpMin(String(preset.min));
                    setExpMax(String(preset.max));
                  }
                }}
                defaultValue={EXPERIENCE_PRESETS[0].label}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              >
                {EXPERIENCE_PRESETS.map((p) => (
                  <option key={p.label} value={p.label}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Min Experience (yrs)
              </label>
              <input
                type="number"
                min={0}
                value={expMin}
                onChange={(e) => setExpMin(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Max Experience (yrs)
              </label>
              <input
                type="number"
                min={0}
                value={expMax}
                onChange={(e) => setExpMax(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Min Annual Salary (₹)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                placeholder="e.g., 800000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Max Annual Salary (₹)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                placeholder="e.g., 1600000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Number of Openings
              </label>
              <input
                type="number"
                min={1}
                value={openings}
                onChange={(e) => setOpenings(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Key Skills (comma separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="React.js, Next.js, TypeScript"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Application Deadline (Optional)
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>
          </div>

          {jobType === "Walk-in" && (
            <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5">
              <div>
                <h2 className="text-sm font-bold text-amber-950">
                  Walk-in Drive Details *
                </h2>
                <p className="text-xs text-amber-800">
                  Share the interview date, timing, venue, and map link so
                  candidates can attend directly.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Walk-in Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={walkinDate}
                    onChange={(e) => setWalkinDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Time Slot *
                  </label>
                  <input
                    type="text"
                    required
                    value={walkinTime}
                    onChange={(e) => setWalkinTime(e.target.value)}
                    placeholder="e.g., 10:00 AM - 4:00 PM"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Venue Address *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={walkinVenue}
                    onChange={(e) => setWalkinVenue(e.target.value)}
                    placeholder="Full office address, floor, landmark"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Google Maps Link (Optional)
                  </label>
                  <input
                    type="url"
                    value={walkinMapUrl}
                    onChange={(e) => setWalkinMapUrl(e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Job Description *
            </label>
            <textarea
              rows={5}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the role, team, and what makes this opportunity exciting..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Responsibilities (one per line, optional)
            </label>
            <textarea
              rows={3}
              value={responsibilitiesText}
              onChange={(e) => setResponsibilitiesText(e.target.value)}
              placeholder={"Build scalable frontend features\nCollaborate with designers and backend engineers"}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Requirements (one per line, optional)
            </label>
            <textarea
              rows={3}
              value={requirementsText}
              onChange={(e) => setRequirementsText(e.target.value)}
              placeholder={"2+ years experience with React/Next.js\nStrong SQL & API fundamentals"}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
            />
          </div>

          {/* Custom Screening Questions (max 20) */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Custom Screening Questions
                </h2>
                <p className="text-xs text-slate-500">
                  Optional for you, compulsory for applicants to answer before
                  applying (max {MAX_QUESTIONS} questions).
                </p>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#2557a7] border border-slate-200">
                {screeningQuestions.length} / {MAX_QUESTIONS}
              </span>
            </div>

            {screeningQuestions.length > 0 && (
              <div className="space-y-2.5">
                {screeningQuestions.map((question, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="mt-2.5 w-7 shrink-0 text-right font-mono text-xs font-bold text-slate-500">
                      Q{idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={question}
                      onChange={(e) => updateQuestion(idx, e.target.value)}
                      placeholder="e.g., How many years of production React experience do you have?"
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                    />
                    <button
                      type="button"
                      onClick={() => removeQuestion(idx)}
                      aria-label={`Remove question ${idx + 1}`}
                      className="mt-1 rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {screeningQuestions.length < MAX_QUESTIONS ? (
              <button
                type="button"
                onClick={addQuestion}
                className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#2557a7] bg-white px-4 py-2 text-xs font-bold text-[#2557a7] transition hover:bg-blue-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Custom Question
              </button>
            ) : (
              <p className="text-xs font-semibold text-amber-700">
                Maximum limit of {MAX_QUESTIONS} questions reached.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/recruiter/dashboard"
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2557a7] px-7 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#164081] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Publish Job
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

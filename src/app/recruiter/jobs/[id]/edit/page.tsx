"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Briefcase, Loader2, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { EXPERIENCE_PRESETS, INDIAN_STATES, JOB_FIELDS } from "@/lib/config";
import type { Job, JobType, WorkMode } from "@/lib/types";

export default function EditJobPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, configured } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notFoundErr, setNotFoundErr] = useState(false);

  const [title, setTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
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

  const MAX_QUESTIONS = 20;

  const hydrate = (job: Job) => {
    setTitle(job.title || "");
    setCompanyName(job.company_name || "");
    setField(job.field || JOB_FIELDS[0]);
    setStateVal(job.state || "delhi-ncr");
    setLocation(job.location || "");
    setWorkMode(job.work_mode || "Hybrid");
    setJobType(job.job_type || "Full-time");
    setExpMin(String(job.experience_min ?? 0));
    setExpMax(String(job.experience_max ?? 2));
    setSalaryMin(job.salary_min ? String(job.salary_min) : "");
    setSalaryMax(job.salary_max ? String(job.salary_max) : "");
    setOpenings(String(job.openings ?? 1));
    setSkillsText((job.skills || []).join(", "));
    setDescription(job.description || "");
    setResponsibilitiesText((job.responsibilities || []).join("\n"));
    setRequirementsText((job.requirements || []).join("\n"));
    setWalkinDate(job.walkin_date ? String(job.walkin_date).slice(0, 10) : "");
    setWalkinTime(job.walkin_time || "");
    setWalkinVenue(job.walkin_venue || "");
    setWalkinMapUrl(job.walkin_map_url || "");
    setExpiresAt(job.expires_at ? String(job.expires_at).slice(0, 10) : "");
    setScreeningQuestions(
      Array.isArray(job.screening_questions) ? job.screening_questions : []
    );
  };

  useEffect(() => {
    const load = async () => {
      if (!configured) {
        if (typeof window !== "undefined") {
          try {
            const raw = window.localStorage.getItem("jobrole_local_posted_jobs");
            const list: Job[] = raw ? JSON.parse(raw) : [];
            const found = list.find((j) => j.id === id);
            if (!found) setNotFoundErr(true);
            else hydrate(found);
          } catch {
            setNotFoundErr(true);
          }
        }
        setLoading(false);
        return;
      }

      if (!user) return;
      const supabase = createClient();
      const { data, error: fetchErr } = await supabase
        .from("jobs")
        .select("*")
        .eq("id", id)
        .eq("recruiter_id", user.id)
        .maybeSingle();

      if (fetchErr || !data) {
        setNotFoundErr(true);
      } else {
        hydrate(data as Job);
      }
      setLoading(false);
    };
    load();
  }, [id, configured, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (jobType === "Walk-in") {
      if (!walkinDate || !walkinTime.trim() || !walkinVenue.trim()) {
        setError(
          "Please fill Walk-in Date, Time Slot, and Venue Address for a Walk-in Drive."
        );
        return;
      }
    }

    const cleanedQuestions = screeningQuestions
      .map((q) => q.trim())
      .filter(Boolean)
      .slice(0, MAX_QUESTIONS);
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
    const expiresAtIso = expiresAt
      ? new Date(`${expiresAt}T23:59:59+05:30`).toISOString()
      : null;

    const payload = {
      title: title.trim(),
      company_name: companyName.trim(),
      field,
      state: stateVal,
      location: location.trim(),
      work_mode: workMode,
      job_type: jobType,
      experience_min: Number(expMin) || 0,
      experience_max: Number(expMax) || 2,
      salary_min: salaryMin ? Number(salaryMin) : null,
      salary_max: salaryMax ? Number(salaryMax) : null,
      openings: Number(openings) || 1,
      skills,
      description: description.trim(),
      responsibilities,
      requirements,
      screening_questions: cleanedQuestions,
      walkin_date: jobType === "Walk-in" ? walkinDate || null : null,
      walkin_time: jobType === "Walk-in" ? walkinTime.trim() : "",
      walkin_venue: jobType === "Walk-in" ? walkinVenue.trim() : "",
      walkin_map_url: jobType === "Walk-in" ? walkinMapUrl.trim() : "",
      expires_at: expiresAtIso,
    };

    if (!configured) {
      if (typeof window !== "undefined") {
        const raw = window.localStorage.getItem("jobrole_local_posted_jobs");
        const list: Job[] = raw ? JSON.parse(raw) : [];
        const updated = list.map((j) => (j.id === id ? { ...j, ...payload } : j));
        window.localStorage.setItem(
          "jobrole_local_posted_jobs",
          JSON.stringify(updated)
        );
      }
      router.push("/recruiter/dashboard");
      router.refresh();
      return;
    }

    if (!user) return;
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase
        .from("jobs")
        .update(payload)
        .eq("id", id)
        .eq("recruiter_id", user.id);

      if (updateErr) {
        setError(updateErr.message);
        setSubmitting(false);
        return;
      }

      router.push("/recruiter/dashboard");
      router.refresh();
    } catch {
      setError("Failed to update job. Please try again.");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#2557a7]" />
      </div>
    );
  }

  if (notFoundErr) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Job not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          You may not have permission to edit this posting.
        </p>
        <Link
          href="/recruiter/dashboard"
          className="mt-4 inline-block rounded-lg bg-[#2557a7] px-5 py-2 text-sm font-bold text-white"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        href="/recruiter/dashboard"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#2557a7]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Recruiter Dashboard
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2557a7]">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Edit Job Posting</h1>
            <p className="text-sm text-slate-600">Update details, deadline, or screening questions</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Job Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Company Name *</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Job Field *</label>
              <select
                value={field}
                onChange={(e) => setField(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              >
                {JOB_FIELDS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">State *</label>
              <select
                value={stateVal}
                onChange={(e) => setStateVal(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              >
                {INDIAN_STATES.filter((s) => s.slug !== "all-openings").map((s) => (
                  <option key={s.slug} value={s.slug}>{s.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">City / Location *</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Work Mode *</label>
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
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Job Type *</label>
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
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Experience Preset</label>
              <select
                onChange={(e) => {
                  const preset = EXPERIENCE_PRESETS.find((p) => p.label === e.target.value);
                  if (preset) {
                    setExpMin(String(preset.min));
                    setExpMax(String(preset.max));
                  }
                }}
                defaultValue=""
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
              >
                <option value="">Custom ({expMin}-{expMax} yrs)</option>
                {EXPERIENCE_PRESETS.map((p) => (
                  <option key={p.label} value={p.label}>{p.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Min Experience (yrs)</label>
              <input type="number" min={0} value={expMin} onChange={(e) => setExpMin(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Max Experience (yrs)</label>
              <input type="number" min={0} value={expMax} onChange={(e) => setExpMax(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Min Salary (₹/yr)</label>
              <input type="number" min={0} step={50000} value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Max Salary (₹/yr)</label>
              <input type="number" min={0} step={50000} value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Openings</label>
              <input type="number" min={1} value={openings} onChange={(e) => setOpenings(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Key Skills (comma separated)</label>
              <input type="text" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Application Deadline (Optional)</label>
              <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]" />
            </div>
          </div>

          {jobType === "Walk-in" && (
            <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
              <h2 className="text-sm font-bold text-amber-950">Walk-in Drive Details *</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Walk-in Date *</label>
                  <input type="date" required value={walkinDate} onChange={(e) => setWalkinDate(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Time Slot *</label>
                  <input type="text" required value={walkinTime} onChange={(e) => setWalkinTime(e.target.value)} placeholder="10:00 AM - 4:00 PM" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Venue Address *</label>
                  <textarea rows={2} required value={walkinVenue} onChange={(e) => setWalkinVenue(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Google Maps Link (Optional)</label>
                  <input type="url" value={walkinMapUrl} onChange={(e) => setWalkinMapUrl(e.target.value)} placeholder="https://maps.google.com/..." className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]" />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Job Description *</label>
            <textarea rows={5} required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]" />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Responsibilities (one per line)</label>
            <textarea rows={3} value={responsibilitiesText} onChange={(e) => setResponsibilitiesText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]" />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Requirements (one per line)</label>
            <textarea rows={3} value={requirementsText} onChange={(e) => setRequirementsText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]" />
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Custom Screening Questions</h2>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#2557a7]">
                {screeningQuestions.length} / {MAX_QUESTIONS}
              </span>
            </div>
            {screeningQuestions.map((q, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="mt-2.5 w-7 shrink-0 text-right font-mono text-xs font-bold text-slate-500">Q{idx + 1}.</span>
                <input
                  type="text"
                  value={q}
                  onChange={(e) =>
                    setScreeningQuestions((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setScreeningQuestions((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="mt-1 rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {screeningQuestions.length < MAX_QUESTIONS && (
              <button
                type="button"
                onClick={() => setScreeningQuestions((prev) => [...prev, ""])}
                className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#2557a7] bg-white px-4 py-2 text-xs font-bold text-[#2557a7] hover:bg-blue-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Custom Question
              </button>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link href="/recruiter/dashboard" className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2557a7] px-7 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#164081] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "./AuthProvider";
import type { Job } from "@/lib/types";

interface ApplyModalProps {
  job: Job;
  onClose: () => void;
  onApplied?: (jobId: string) => void;
}

export function ApplyModal({ job, onClose, onApplied }: ApplyModalProps) {
  const { user, profile, configured } = useAuth();
  const [coverLetter, setCoverLetter] = useState("");
  const [expectedSalary, setExpectedSalary] = useState("");
  const [noticePeriod, setNoticePeriod] = useState("Immediate");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const isRecruiter = profile?.role === "recruiter";

  // Check every required seeker profile field (Certificates are OPTIONAL only)
  const missingFields: string[] = [];
  if (user && !isRecruiter) {
    if (!profile?.full_name?.trim()) missingFields.push("Full Name");
    if (!profile?.phone?.trim()) missingFields.push("Phone Number");
    if (!profile?.location?.trim()) missingFields.push("Preferred Location");
    if (!profile?.headline?.trim()) missingFields.push("Profile Headline");
    if (!profile?.bio?.trim()) missingFields.push("Short Bio / Summary");
    if (!profile?.skills || profile.skills.length === 0)
      missingFields.push("Skills");
    if (!profile?.interested_fields || profile.interested_fields.length === 0)
      missingFields.push("Interested Job Fields");
    if (!profile?.resume_url?.trim()) missingFields.push("Resume (PDF / DOCX)");
  }
  const hasMissingFields = configured && missingFields.length > 0;

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!configured) {
      setError(
        "Supabase is not configured yet. Add your project keys to .env.local to submit applications to the database."
      );
      return;
    }

    if (!user) {
      setError("Please sign in as a Job Seeker to apply.");
      return;
    }

    if (hasMissingFields) {
      setError(
        `Please complete your profile before applying. Missing: ${missingFields.join(
          ", "
        )}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const resumeUrl = profile?.resume_url || "";
      const resumeFilename = profile?.resume_filename || "";

      const { error: insertError } = await supabase
        .from("applications")
        .insert({
          job_id: job.id,
          seeker_id: user.id,
          resume_url: resumeUrl,
          resume_filename: resumeFilename,
          cover_letter: coverLetter.trim(),
          expected_salary: expectedSalary ? Number(expectedSalary) : null,
          notice_period: noticePeriod,
          status: "applied",
        });

      if (insertError) {
        if (insertError.code === "23505") {
          setError("You have already applied to this job.");
        } else {
          setError(insertError.message);
        }
        setSubmitting(false);
        return;
      }

      setSuccess(true);
      onApplied?.(job.id);
    } catch {
      setError("Could not submit application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Apply for {job.title}
            </h2>
            <p className="text-sm text-slate-500">
              <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                {job.job_code || job.id.slice(0, 8).toUpperCase()}
              </span>
              {job.company_name} • {job.location}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {success ? (
            <div className="space-y-4 py-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
              <h3 className="text-xl font-bold text-slate-900">
                Application Submitted!
              </h3>
              <p className="text-sm text-slate-600">
                Your application for{" "}
                <strong>{job.company_name}</strong> (Job ID:{" "}
                <span className="font-mono font-semibold">
                  {job.job_code || job.id.slice(0, 8).toUpperCase()}
                </span>
                ) has been saved to the database. Track its status in your
                Seeker Dashboard.
              </p>
              <div className="flex justify-center gap-3 pt-2">
                {user && !isRecruiter && (
                  <Link
                    href="/seeker/dashboard"
                    className="rounded-lg bg-[#2557a7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#164081]"
                  >
                    View My Applications
                  </Link>
                )}
                <button
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Done
                </button>
              </div>
            </div>
          ) : !user ? (
            <div className="space-y-4 py-4 text-center">
              <p className="text-sm text-slate-600">
                Please login or register as a <strong>Job Seeker</strong> to
                apply for this job.
              </p>
              <div className="flex justify-center gap-3">
                <Link
                  href={`/login?mode=login&role=seeker&redirect=/jobs/${job.id}`}
                  className="rounded-lg bg-[#2557a7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#164081]"
                >
                  Login / Register
                </Link>
              </div>
            </div>
          ) : isRecruiter ? (
            <div className="space-y-4 py-4 text-center">
              <p className="text-sm text-slate-600">
                You are currently signed in as a <strong>Recruiter</strong>. To
                apply for jobs, please sign in with a Job Seeker account.
              </p>
              <button
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleApply} className="space-y-4">
              {hasMissingFields && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <p className="font-bold">
                    Complete your profile before applying
                  </p>
                  <p className="mt-1">
                    Missing required fields:{" "}
                    <span className="font-semibold">
                      {missingFields.join(", ")}
                    </span>
                  </p>
                  <Link
                    href="/seeker/dashboard?tab=profile"
                    onClick={onClose}
                    className="mt-2 inline-block rounded-lg bg-[#2557a7] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#164081]"
                  >
                    Update Profile Now →
                  </Link>
                </div>
              )}
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                  {error}
                </div>
              )}

              {/* Profile snapshot automatically shared with the recruiter */}
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 text-xs text-slate-700">
                <p className="font-bold text-[#2557a7]">
                  Your profile details will be shared (read-only) with the recruiter:
                </p>
                <p className="mt-1 font-medium text-slate-800">
                  {profile?.full_name || user.email}
                  {profile?.phone ? ` • ${profile.phone}` : ""}
                  {profile?.location ? ` • ${profile.location}` : ""}
                </p>
                {profile?.headline && (
                  <p className="mt-0.5 text-slate-600">{profile.headline}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Resume from Profile
                </label>
                {profile?.resume_url ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-5 w-5 shrink-0 text-[#2557a7]" />
                      <span className="truncate text-sm font-medium text-slate-900">
                        {profile.resume_filename || "Saved Profile Resume"}
                      </span>
                    </div>
                    <a
                      href={profile.resume_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#2557a7] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#164081]"
                    >
                      View
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    <span>
                      No resume found in your profile yet. Add it once in your
                      profile and it will be sent automatically.
                    </span>
                    <Link
                      href="/seeker/dashboard?tab=profile"
                      onClick={onClose}
                      className="shrink-0 font-bold text-[#2557a7] hover:underline"
                    >
                      Add Resume in Profile →
                    </Link>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Notice Period
                  </label>
                  <select
                    value={noticePeriod}
                    onChange={(e) => setNoticePeriod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                  >
                    <option>Immediate</option>
                    <option>15 Days</option>
                    <option>30 Days</option>
                    <option>60 Days</option>
                    <option>90 Days</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Expected Annual Salary (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={expectedSalary}
                    onChange={(e) => setExpectedSalary(e.target.value)}
                    placeholder="e.g., 1200000"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Cover Note / Message to Recruiter (Optional)
                </label>
                <textarea
                  rows={3}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Briefly highlight why you're a great fit for this role..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 rounded-lg bg-[#2557a7] px-6 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#164081] disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Submit Application
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

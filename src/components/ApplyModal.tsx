"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileText,
  Loader2,
  Upload,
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
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const isRecruiter = profile?.role === "recruiter";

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

    setSubmitting(true);
    try {
      const supabase = createClient();
      let resumeUrl = profile?.resume_url || "";
      let resumeFilename = profile?.resume_filename || "";

      if (resumeFile) {
        const ext = resumeFile.name.split(".").pop() || "pdf";
        const filePath = `${user.id}/${Date.now()}-resume.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("resumes")
          .upload(filePath, resumeFile, { upsert: true });

        if (uploadError) {
          setError(`Resume upload failed: ${uploadError.message}`);
          setSubmitting(false);
          return;
        }
        const { data: urlData } = supabase.storage
          .from("resumes")
          .getPublicUrl(filePath);
        resumeUrl = urlData.publicUrl;
        resumeFilename = resumeFile.name;

        // Save default resume URL + filename to seeker's own profile in database
        await supabase
          .from("profiles")
          .update({
            resume_url: resumeUrl,
            resume_filename: resumeFilename,
          })
          .eq("id", user.id);
      }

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
                  Resume / CV (PDF, DOC, DOCX)
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-600 transition hover:border-[#2557a7] hover:bg-blue-50/40">
                  {resumeFile ? (
                    <>
                      <FileText className="h-5 w-5 text-[#2557a7]" />
                      <span className="font-medium text-slate-900">
                        {resumeFile.name}
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-5 w-5 text-slate-400" />
                      <span>
                        {profile?.resume_url
                          ? "Replace saved resume (optional)"
                          : "Click to upload your resume"}
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) =>
                      setResumeFile(e.target.files?.[0] || null)
                    }
                  />
                </label>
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

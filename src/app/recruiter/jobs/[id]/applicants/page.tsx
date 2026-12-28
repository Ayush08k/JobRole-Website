"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Download,
  FileSpreadsheet,
  Loader2,
  Mail,
  MapPin,
  NotebookPen,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { CandidateProfileModal } from "@/components/CandidateProfileModal";
import { STATUS_STYLES, formatRelativeDate } from "@/lib/config";
import {
  computeSkillMatch,
  downloadApplicantsCsv,
  resumeViewerUrl,
} from "@/lib/hiring-helpers";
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

  // Interview Scheduler modal state
  const [interviewTarget, setInterviewTarget] = useState<Application | null>(null);
  const [interviewAt, setInterviewAt] = useState("");
  const [interviewMode, setInterviewMode] = useState("Online Video");
  const [interviewLink, setInterviewLink] = useState("");
  const [savingInterview, setSavingInterview] = useState(false);

  // Private Recruiter Notes state
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState("");

  useEffect(() => {
    setViewedIds(getViewedCandidatesFromCookie());
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(""), 3000);
  };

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
          const scoped = localApps.filter((a) => a.job_id === jobId);
          setApplications(scoped);
          const drafts: Record<string, string> = {};
          for (const a of scoped) drafts[a.id] = a.recruiter_notes || "";
          setNoteDrafts(drafts);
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
    ]).then(async ([jobRes, appsRes]) => {
      if (jobRes.data) setJob(jobRes.data as Job);
      if (appsRes.data) {
        const list = appsRes.data as unknown as Application[];
        const appIds = list.map((a) => a.id);
        const notesMap = new Map<string, string>();
        if (appIds.length > 0) {
          const { data: noteRows } = await supabase
            .from("application_notes")
            .select("application_id, note")
            .in("application_id", appIds);
          for (const row of noteRows || []) {
            notesMap.set(row.application_id, row.note || "");
          }
        }
        const merged = list.map((a) => ({
          ...a,
          recruiter_notes: notesMap.get(a.id) || "",
        }));
        setApplications(merged);
        const drafts: Record<string, string> = {};
        for (const a of merged) drafts[a.id] = a.recruiter_notes || "";
        setNoteDrafts(drafts);
      }
      setLoading(false);
    });
  }, [configured, jobId]);

  const persistLocalApps = (updatedList: Application[]) => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("jobrole_local_applications");
      const allApps: Application[] = raw ? JSON.parse(raw) : [];
      const byId = new Map(updatedList.map((a) => [a.id, a]));
      const merged = allApps.map((a) => byId.get(a.id) || a);
      window.localStorage.setItem(
        "jobrole_local_applications",
        JSON.stringify(merged)
      );
    } catch {
      // ignore
    }
  };

  const notifyStatusEmail = async (payload: {
    applicationId: string;
    status: ApplicationStatus;
    interviewAt?: string | null;
    interviewMode?: string | null;
    interviewLink?: string | null;
  }) => {
    if (!configured || payload.status === "applied") return;
    try {
      await fetch("/api/applications/status-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      // Non-blocking email notification
    }
  };

  const handleStatusChange = (app: Application, status: ApplicationStatus) => {
    if (status === "interview") {
      setInterviewTarget(app);
      setInterviewAt(
        app.interview_at
          ? new Date(app.interview_at).toISOString().slice(0, 16)
          : ""
      );
      setInterviewMode(app.interview_mode || "Online Video");
      setInterviewLink(app.interview_link || "");
      return;
    }
    updateStatus(app.id, status);
  };

  const updateStatus = async (
    applicationId: string,
    status: ApplicationStatus,
    extra?: {
      interview_at?: string | null;
      interview_mode?: string | null;
      interview_link?: string | null;
    }
  ) => {
    const patch = { status, ...(extra || {}) };
    if (!configured) {
      setApplications((prev) => {
        const next = prev.map((a) =>
          a.id === applicationId ? { ...a, ...patch } : a
        );
        persistLocalApps(next);
        return next;
      });
      showToast(
        status === "interview"
          ? "Interview scheduled!"
          : `Status updated to ${STATUS_STYLES[status]?.label || status}.`
      );
      return;
    }
    const supabase = createClient();
    const { error } = await supabase
      .from("applications")
      .update(patch)
      .eq("id", applicationId);

    if (!error) {
      setApplications((prev) =>
        prev.map((a) => (a.id === applicationId ? { ...a, ...patch } : a))
      );
      showToast(
        status === "interview"
          ? "Interview scheduled & email update sent!"
          : `Status updated to ${STATUS_STYLES[status]?.label || status}.`
      );
      await notifyStatusEmail({
        applicationId,
        status,
        interviewAt: extra?.interview_at ?? null,
        interviewMode: extra?.interview_mode ?? null,
        interviewLink: extra?.interview_link ?? null,
      });
    }
  };

  const handleSaveInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewTarget || !interviewAt) return;
    setSavingInterview(true);
    const iso = new Date(interviewAt).toISOString();
    await updateStatus(interviewTarget.id, "interview", {
      interview_at: iso,
      interview_mode: interviewMode,
      interview_link: interviewLink.trim(),
    });
    setSavingInterview(false);
    setInterviewTarget(null);
  };

  const handleSaveNote = async (appId: string) => {
    const noteText = (noteDrafts[appId] || "").trim();
    setSavingNoteId(appId);
    if (!configured) {
      setApplications((prev) => {
        const next = prev.map((a) =>
          a.id === appId ? { ...a, recruiter_notes: noteText } : a
        );
        persistLocalApps(next);
        return next;
      });
      setSavingNoteId(null);
      setSavedNoteId(appId);
      window.setTimeout(() => setSavedNoteId(null), 1800);
      return;
    }
    const supabase = createClient();
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();
    if (!currentUser) {
      setSavingNoteId(null);
      return;
    }
    const { error } = await supabase.from("application_notes").upsert(
      {
        application_id: appId,
        recruiter_id: currentUser.id,
        note: noteText,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "application_id" }
    );
    setSavingNoteId(null);
    if (!error) {
      setApplications((prev) =>
        prev.map((a) =>
          a.id === appId ? { ...a, recruiter_notes: noteText } : a
        )
      );
      setSavedNoteId(appId);
      window.setTimeout(() => setSavedNoteId(null), 1800);
    }
  };

  const handleExportCsv = () => {
    if (applications.length === 0) return;
    downloadApplicantsCsv(
      applications,
      job || {
        job_code: "applicants",
        title: "applicants",
        skills: [],
        experience_min: 0,
        experience_max: 20,
      }
    );
    showToast("Candidate sheet exported as CSV.");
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

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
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

        {applications.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export CSV ({applications.length})
          </button>
        )}
      </div>

      {toastMsg && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          {toastMsg}
        </div>
      )}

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
            const matchPct = computeSkillMatch(job, app.seeker);
            const isNoteOpen = openNoteId === app.id;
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
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          matchPct >= 70
                            ? "bg-emerald-50 text-emerald-700"
                            : matchPct >= 40
                            ? "bg-amber-50 text-amber-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <Sparkles className="h-3 w-3" />
                        {matchPct}% Match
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

                    {app.status === "interview" && app.interview_at && (
                      <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-medium text-purple-900">
                        <CalendarClock className="h-3.5 w-3.5 text-purple-700" />
                        <span>
                          {new Date(app.interview_at).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>
                        {app.interview_mode && <span>• {app.interview_mode}</span>}
                        {app.interview_link && (
                          <span className="truncate max-w-[220px] underline">
                            {app.interview_link}
                          </span>
                        )}
                      </div>
                    )}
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
                    <button
                      type="button"
                      onClick={() => setOpenNoteId(isNoteOpen ? null : app.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition ${
                        app.recruiter_notes
                          ? "border-amber-200 bg-amber-50 text-amber-800"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <NotebookPen className="h-3.5 w-3.5" />
                      {app.recruiter_notes ? "Notes" : "Add Note"}
                    </button>
                    {app.resume_url && (
                      <a
                        href={resumeViewerUrl(app.resume_url, "download")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-200"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Resume
                      </a>
                    )}
                    <select
                      value={app.status}
                      onChange={(e) =>
                        handleStatusChange(
                          app,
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

                {isNoteOpen && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-900">
                        Private Recruiter Note (only visible to you)
                      </span>
                      {savedNoteId === app.id && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <Check className="h-3.5 w-3.5" />
                          Saved
                        </span>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      value={noteDrafts[app.id] ?? ""}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [app.id]: e.target.value,
                        }))
                      }
                      placeholder="Write internal interview feedback or follow-up reminders..."
                      className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2557a7]"
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setOpenNoteId(null)}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-white"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        disabled={savingNoteId === app.id}
                        onClick={() => handleSaveNote(app.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2557a7] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#164081] disabled:opacity-60"
                      >
                        {savingNoteId === app.id && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Save Note
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Interview Scheduler Modal with Smooth In/Out Animation */}
      <AnimatePresence>
        {interviewTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
            onClick={() => setInterviewTarget(null)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveInterview}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Schedule Interview
                  </h2>
                  <p className="text-xs text-slate-500">
                    Candidate: {interviewTarget.seeker?.full_name || "Applicant"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInterviewTarget(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={interviewAt}
                    onChange={(e) => setInterviewAt(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Interview Mode *
                  </label>
                  <select
                    value={interviewMode}
                    onChange={(e) => setInterviewMode(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                  >
                    <option>Online Video</option>
                    <option>In-Person</option>
                    <option>Phone Call</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Meeting Link / Venue Address (Optional)
                  </label>
                  <input
                    type="text"
                    value={interviewLink}
                    onChange={(e) => setInterviewLink(e.target.value)}
                    placeholder="Google Meet link, phone note, or office address"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInterviewTarget(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingInterview}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2557a7] px-5 py-2 text-xs font-bold text-white hover:bg-[#164081] disabled:opacity-60"
                >
                  {savingInterview && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Schedule &amp; Notify
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      <CandidateProfileModal
        application={selectedCandidate}
        onClose={() => setSelectedCandidate(null)}
      />
    </div>
  );
}

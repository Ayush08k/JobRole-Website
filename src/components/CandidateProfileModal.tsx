"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Briefcase,
  Download,
  ExternalLink,
  Eye,
  FileText,
  IndianRupee,
  Lock,
  Mail,
  MapPin,
  Phone,
  X,
} from "lucide-react";
import { STATUS_STYLES, formatRelativeDate } from "@/lib/config";
import { isSafeHttpUrl, resumeViewerUrl } from "@/lib/hiring-helpers";
import type { Application } from "@/lib/types";

interface CandidateProfileModalProps {
  application: Application | null;
  onClose: () => void;
}

/**
 * Strictly READ-ONLY Candidate Profile viewer for Recruiters.
 * Recruiters can view profile details and download the resume,
 * but CANNOT edit any seeker information (enforced in UI & Supabase RLS).
 */
export function CandidateProfileModal({
  application,
  onClose,
}: CandidateProfileModalProps) {
  const [modalTab, setModalTab] = React.useState<"profile" | "answers">("profile");

  React.useEffect(() => {
    setModalTab("profile");
  }, [application?.id]);

  const seeker = application?.seeker;
  const resumeUrl = application?.resume_url || seeker?.resume_url || "";
  const resumeName =
    application?.resume_filename || seeker?.resume_filename || "Resume";
  const answersCount = application?.screening_answers?.length || 0;
  const statusStyle = application
    ? STATUS_STYLES[application.status] || STATUS_STYLES.applied
    : STATUS_STYLES.applied;

  return (
    <AnimatePresence>
      {application && (
        <motion.div
          key="cand-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="cand-dialog"
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#2557a7] text-lg font-extrabold text-white shadow-sm">
                  {(seeker?.full_name || "C")[0].toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold text-slate-900">
                      {seeker?.full_name || "Candidate"}
                    </h2>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
                    >
                      {statusStyle.label}
                    </span>
                  </div>
                  {seeker?.headline && (
                    <p className="mt-0.5 text-sm text-slate-600">
                      {seeker.headline}
                    </p>
                  )}
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                    <Lock className="h-3 w-3" />
                    Read-only profile • Only the candidate can edit these details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close profile"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tabs: Candidate Profile vs Screening Answers */}
            <div className="flex shrink-0 gap-2 border-b border-slate-100 px-6">
              <button
                type="button"
                onClick={() => setModalTab("profile")}
                className={`border-b-2 px-3 py-2.5 text-xs font-bold transition ${
                  modalTab === "profile"
                    ? "border-[#2557a7] text-[#2557a7]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Candidate Profile
              </button>
              <button
                type="button"
                onClick={() => setModalTab("answers")}
                className={`border-b-2 px-3 py-2.5 text-xs font-bold transition ${
                  modalTab === "answers"
                    ? "border-[#2557a7] text-[#2557a7]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Screening Answers ({answersCount})
              </button>
            </div>

            {/* Scrollable Read-Only Details */}
            <div className="pane-scroll flex-1 space-y-5 overflow-y-auto p-6">
              {modalTab === "answers" ? (
                answersCount === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                    No custom screening questions were asked for this job.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {application.screening_answers!.map((qa, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-blue-100 bg-blue-50/50 p-3.5"
                      >
                        <p className="text-xs font-bold text-[#164081]">
                          Q{idx + 1}. {qa.question}
                        </p>
                        <p className="mt-1 whitespace-pre-line text-sm text-slate-800">
                          {qa.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <>
              {/* Contact Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                  <Mail className="h-4 w-4 shrink-0 text-[#2557a7]" />
                  <span className="truncate">
                    {seeker?.email || "Not provided"}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                  <Phone className="h-4 w-4 shrink-0 text-[#2557a7]" />
                  <span>{seeker?.phone || "Not provided"}</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                  <MapPin className="h-4 w-4 shrink-0 text-[#2557a7]" />
                  <span>{seeker?.location || "Not provided"}</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                  <Briefcase className="h-4 w-4 shrink-0 text-[#2557a7]" />
                  <span>
                    {seeker?.experience_years ?? 0} yrs experience
                    {application.notice_period
                      ? ` • Notice: ${application.notice_period}`
                      : ""}
                  </span>
                </div>
              </div>

              {application.expected_salary && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-800">
                  <IndianRupee className="h-4 w-4" />
                  Expected CTC: ₹
                  {Number(application.expected_salary).toLocaleString("en-IN")}{" "}
                  / yr
                </div>
              )}

              {/* Bio */}
              {seeker?.bio && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    About Candidate
                  </h3>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {seeker.bio}
                  </p>
                </div>
              )}

              {/* Skills */}
              {seeker?.skills && seeker.skills.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Skills
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {seeker.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2557a7]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Previous Experience (Read-Only) */}
              {seeker?.experiences && seeker.experiences.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Briefcase className="h-3.5 w-3.5" />
                    Previous Experience
                  </h3>
                  <div className="mt-2 space-y-2.5">
                    {seeker.experiences.map((exp) => (
                      <div
                        key={exp.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-sm font-bold text-slate-900">
                            {exp.role}{" "}
                            {exp.company && (
                              <span className="font-semibold text-[#2557a7]">
                                @ {exp.company}
                              </span>
                            )}
                          </p>
                          {exp.duration && (
                            <span className="text-xs font-medium text-slate-500">
                              {exp.duration}
                            </span>
                          )}
                        </div>
                        {exp.description && (
                          <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700">
                            {exp.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Certificates (Read-Only with Public Drive Link) */}
              {seeker?.certificates && seeker.certificates.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Award className="h-3.5 w-3.5" />
                    Certificates
                  </h3>
                  <div className="mt-2 space-y-2.5">
                    {seeker.certificates.map((cert) => (
                      <div
                        key={cert.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {cert.name}
                            </p>
                            <p className="text-xs text-slate-600">
                              {cert.company}
                              {cert.issue_date ? ` • Issued ${cert.issue_date}` : ""}
                            </p>
                          </div>
                          {cert.drive_link && isSafeHttpUrl(cert.drive_link) && (
                            <a
                              href={cert.drive_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#2557a7] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#164081]"
                            >
                              View
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                        {cert.description && (
                          <p className="mt-1.5 whitespace-pre-line text-xs text-slate-700">
                            {cert.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Interested Job Fields (Read-Only) */}
              {seeker?.interested_fields && seeker.interested_fields.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Interested Job Fields
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {seeker.interested_fields.map((field) => (
                      <span
                        key={field}
                        className="rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700"
                      >
                        {field}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Cover Note */}
              {application.cover_letter && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Cover Note (Applied {formatRelativeDate(application.created_at)})
                  </h3>
                  <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700">
                    {application.cover_letter}
                  </p>
                </div>
              )}

              {/* Resume Box */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#2557a7] shadow-xs">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {resumeUrl ? resumeName : "No resume uploaded"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {resumeUrl
                        ? "Attached candidate resume"
                        : "Candidate has not attached a resume file"}
                    </p>
                  </div>
                </div>
                {resumeUrl && (
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={resumeViewerUrl(resumeUrl, "view")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2557a7] bg-white px-4 py-2 text-xs font-bold text-[#2557a7] shadow-xs hover:bg-blue-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Resume
                    </a>
                    <a
                      href={resumeViewerUrl(resumeUrl, "download")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2557a7] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#164081]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Resume
                    </a>
                  </div>
                )}
              </div>
              </>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end border-t border-slate-100 px-6 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

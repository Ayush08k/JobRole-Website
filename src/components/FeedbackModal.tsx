"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  MessageSquarePlus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

export function FeedbackModal({ open, onClose }: FeedbackModalProps) {
  const { user, profile } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [problem, setProblem] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, submitting]);

  const handleClose = () => {
    setError("");
    setSuccess("");
    setProblem("");
    setImageFile(null);
    setImagePreview("");
    onClose();
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError("");
    const file = e.target.files?.[0] || null;
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WEBP, or GIF).");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Image size must be 2 MB or less.");
      e.target.value = "";
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (problem.trim().length < 5) {
      setError("Please describe the problem before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problem: problem.trim(),
          pageUrl:
            typeof window !== "undefined" ? window.location.href : "",
          userName: profile?.full_name || "",
          userEmail: user?.email || profile?.email || "",
          userRole: profile?.role || (user ? "seeker" : "Guest"),
          image:
            imageFile && imagePreview
              ? {
                  name: imageFile.name,
                  type: imageFile.type,
                  base64: imagePreview,
                }
              : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send feedback right now.");
      } else {
        setSuccess(
          data.message || "Thank you! Your feedback has been sent successfully."
        );
        setProblem("");
        setImageFile(null);
        setImagePreview("");
      }
    } catch {
      setError("Unable to send feedback right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="feedback-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => !submitting && handleClose()}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="feedback-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-modal-title"
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[#2557a7]">
                  <MessageSquarePlus className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="feedback-modal-title"
                    className="text-lg font-extrabold text-slate-900"
                  >
                    Feedback
                  </h2>
                  <p className="text-xs text-slate-500">
                    Share a problem or suggestion with us
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleClose}
                aria-label="Close feedback popup"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {success ? (
              <div className="space-y-4 py-6 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                <p className="text-sm font-semibold text-slate-800">
                  {success}
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-xl bg-[#2557a7] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#164081]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                    {error}
                  </div>
                )}

                {/* Section 1: The Problem */}
                <div>
                  <label
                    htmlFor="feedback-problem"
                    className="mb-1.5 block text-sm font-bold text-slate-800"
                  >
                    1. The Problem <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="feedback-problem"
                    rows={4}
                    required
                    minLength={5}
                    maxLength={3000}
                    value={problem}
                    onChange={(e) => setProblem(e.target.value)}
                    placeholder="Describe the issue or feedback in detail..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Section 2: Image (Optional) */}
                <div>
                  <label className="mb-1.5 block text-sm font-bold text-slate-800">
                    2. Image{" "}
                    <span className="text-xs font-medium text-slate-400">
                      (Optional, max 2 MB)
                    </span>
                  </label>

                  {imagePreview ? (
                    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                      <img
                        src={imagePreview}
                        alt="Feedback screenshot preview"
                        className="max-h-44 w-full rounded-lg object-contain"
                      />
                      <div className="mt-2 flex items-center justify-between px-1 text-xs">
                        <span className="truncate font-medium text-slate-600">
                          {imageFile?.name}
                        </span>
                        <button
                          type="button"
                          onClick={removeImage}
                          className="inline-flex shrink-0 items-center gap-1 font-bold text-rose-600 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center transition hover:border-[#2557a7] hover:bg-blue-50/40">
                      <ImagePlus className="h-6 w-6 text-slate-400" />
                      <span className="text-xs font-semibold text-slate-700">
                        Click to upload a screenshot
                      </span>
                      <span className="text-[11px] text-slate-400">
                        PNG, JPG, WEBP, or GIF
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={handleImageChange}
                      />
                    </label>
                  )}
                </div>

                {/* Section 3: Submit Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2557a7] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#164081] active:scale-[0.99] disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Submit Feedback
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

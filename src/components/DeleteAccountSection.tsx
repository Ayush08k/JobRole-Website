"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export function DeleteAccountSection() {
  const router = useRouter();
  const { signOut, configured } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleting) {
        setConfirmOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen, deleting]);

  const isConfirmed = confirmText.trim().toUpperCase() === "DELETE";

  const handleDelete = async () => {
    setError("");
    if (!isConfirmed) {
      setError("Please type DELETE to confirm permanent account removal.");
      return;
    }

    if (!configured) {
      await signOut();
      setConfirmOpen(false);
      router.push("/");
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to delete your account right now.");
        setDeleting(false);
        return;
      }
      await signOut();
      setConfirmOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      setError("Unable to delete your account right now.");
      setDeleting(false);
    }
  };

  return (
    <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50/50 p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-bold text-rose-900">Delete Account</h3>
          <p className="mt-0.5 text-xs text-rose-700">
            Permanently remove your profile, applications, saved jobs, and alerts.
            This action cannot be undone.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setConfirmText("");
            setError("");
            setConfirmOpen(true);
          }}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete Account
        </button>
      </div>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {confirmOpen && (
              <motion.div
                key="delete-account-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
                onClick={() => !deleting && setConfirmOpen(false)}
              >
                <motion.div
                  key="delete-account-dialog"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="delete-account-title"
                  initial={{ opacity: 0, scale: 0.92, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 10 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl"
                >
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <h2
                    id="delete-account-title"
                    className="text-lg font-extrabold text-slate-900"
                  >
                    Delete your account?
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    This will permanently erase your profile, applications, saved
                    jobs, and alerts. Type{" "}
                    <strong className="font-mono text-rose-700">DELETE</strong>{" "}
                    below to confirm.
                  </p>

                  <input
                    type="text"
                    autoFocus
                    value={confirmText}
                    onChange={(e) => {
                      setConfirmText(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Type DELETE"
                    className="mt-4 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-center font-mono text-sm font-bold uppercase tracking-wider outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
                  />

                  {error && (
                    <p className="mt-2 text-xs font-semibold text-rose-600">
                      {error}
                    </p>
                  )}

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmOpen(false)}
                      className="rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleting || !isConfirmed}
                      onClick={handleDelete}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                      Yes, Delete
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}

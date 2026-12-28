"use client";

import React, { useEffect, useState } from "react";
import { Bell, Loader2, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { INDIAN_STATES, JOB_FIELDS, getStateLabel } from "@/lib/config";
import type { JobAlert } from "@/lib/types";

export function JobAlertCard() {
  const { user, configured } = useAuth();
  const [alerts, setAlerts] = useState<JobAlert[]>([]);
  const [field, setField] = useState(JOB_FIELDS[0]);
  const [stateSlug, setStateSlug] = useState("all-openings");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!configured || !user) return;
    setLoading(true);
    fetch("/api/job-alerts")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.alerts)) setAlerts(data.alerts);
      })
      .finally(() => setLoading(false));
  }, [configured, user]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    if (!configured) {
      setMessage("Job alert saved locally for preview.");
      setAlerts((prev) => [
        {
          id: `local-${Date.now()}`,
          email: user?.email || "demo@jobrole.in",
          field,
          state: stateSlug,
          active: true,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/job-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field, state: stateSlug }),
      });
      const data = await res.json();
      if (res.ok && data.alert) {
        setAlerts((prev) => {
          const rest = prev.filter((a) => a.id !== data.alert.id);
          return [data.alert, ...rest];
        });
        setMessage("Job alert created! We'll email you matching new openings.");
      } else {
        setMessage(data.error || "Unable to create alert.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!configured) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      return;
    }
    const res = await fetch(`/api/job-alerts?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }
  };

  return (
    <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex items-center gap-2">
        <Bell className="h-5 w-5 text-[#2557a7]" />
        <h3 className="text-base font-bold text-slate-900">
          Daily Job Alerts (Email)
        </h3>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Get emailed daily whenever new roles match your preferred field and state.
      </p>

      <form
        onSubmit={handleAdd}
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <select
          value={field}
          onChange={(e) => setField(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
        >
          {JOB_FIELDS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>

        <select
          value={stateSlug}
          onChange={(e) => setStateSlug(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2557a7]"
        >
          {INDIAN_STATES.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.label}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2557a7] px-4 py-2 text-xs font-bold text-white hover:bg-[#164081] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Plus className="h-3.5 w-3.5" />
          )}
          Subscribe Alert
        </button>
      </form>

      {message && (
        <p className="mt-2.5 text-xs font-semibold text-emerald-700">
          {message}
        </p>
      )}

      <div className="mt-4 space-y-2">
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
        ) : alerts.length === 0 ? (
          <p className="text-xs text-slate-400">No job alerts subscribed yet.</p>
        ) : (
          alerts.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs"
            >
              <div>
                <span className="font-bold text-slate-900">{a.field}</span>
                <span className="mx-1.5 text-slate-400">•</span>
                <span className="text-slate-600">{getStateLabel(a.state)}</span>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(a.id)}
                className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                aria-label="Remove alert"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

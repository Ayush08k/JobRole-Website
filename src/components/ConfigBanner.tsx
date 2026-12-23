"use client";

import { AlertCircle } from "lucide-react";
import { useAuth } from "./AuthProvider";

export function ConfigBanner({ compact = false }: { compact?: boolean }) {
  const { configured } = useAuth();
  if (configured) return null;

  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 ${
        compact ? "px-3.5 py-2.5 text-xs" : "px-4 py-3 text-sm"
      }`}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <div>
        <span className="font-semibold">Demo Preview Mode:</span> Connect your
        Supabase project by copying <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">.env.example</code> to{" "}
        <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">.env.local</code> and running{" "}
        <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">supabase/schema.sql</code> to enable live accounts, Email OTP, and job applications.
      </div>
    </div>
  );
}

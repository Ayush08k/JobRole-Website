"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { LiquidBlobBackdrop, LiquidReveal } from "@/components/LiquidMotion";
import { SITE_NAME } from "@/lib/config";
import type { UserRole } from "@/lib/types";

type Step = "email" | "otp" | "password" | "done";

export function ForgotPasswordCard({ role }: { role?: UserRole }) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [cooldown, setCooldown] = useState(0);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const isRecruiter = role === "recruiter";
  const backHref = isRecruiter
    ? "/login?mode=login&role=recruiter"
    : role === "seeker"
    ? "/login?mode=login&role=seeker"
    : "/login";
  const roleLabel = isRecruiter
    ? "Recruiter / Job Poster"
    : role === "seeker"
    ? "Job Seeker"
    : "";

  // Step 1: Send 6-digit OTP via Brevo backend (/api/otp/send) with 1-min server cooldown
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid registered email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          purpose: "reset_password",
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (typeof data.retryAfterSeconds === "number") {
          setCooldown(data.retryAfterSeconds);
        }
        setError(data.error || "Could not send OTP right now. Please try again.");
      } else {
        setInfo(
          data.message ||
            `A 6-digit OTP code has been sent to ${trimmedEmail}. Check your inbox (and spam folder).`
        );
        setCooldown(60);
        setStep("otp");
      }
    } catch {
      setError("Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify the 6-digit OTP via backend (/api/otp/verify)
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (otp.trim().length < 6) {
      setError("Please enter the 6-digit OTP sent to your email.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
          purpose: "reset_password",
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.verified) {
        setError(data.error || "Invalid or expired OTP. Please try again.");
      } else {
        setInfo("OTP verified! Now set a strong new password.");
        setStep("password");
      }
    } catch {
      setError("Invalid or expired OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Set New Password via secure server route (/api/auth/reset-password)
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (
      newPassword.length < 8 ||
      !/[a-zA-Z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setError(
        "Password must be at least 8 characters and include a letter and a number."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
          newPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(
          data.error || "Could not update your password. Please try again."
        );
      } else {
        setStep("done");
      }
    } catch {
      setError("Could not update password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const stepIndex =
    step === "email" ? 1 : step === "otp" ? 2 : step === "password" ? 3 : 4;

  const btnBg = isRecruiter
    ? "bg-[#1e3a8a] hover:bg-[#172e6e]"
    : "bg-[#2557a7] hover:bg-[#164081]";

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden px-4 py-12 sm:px-6">
      <LiquidBlobBackdrop
        variant={isRecruiter ? "recruiter" : role === "seeker" ? "seeker" : "hero"}
      />

      <LiquidReveal className="relative mx-auto max-w-md">
        <Link
          href={backHref}
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#2557a7]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {roleLabel ? `${roleLabel} Login` : "Login"}
        </Link>

        <div className="rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-xl shadow-slate-200/50 backdrop-blur-xs sm:p-8">
          <div className="mb-6 text-center">
            <div
              className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl ${
                isRecruiter
                  ? "bg-indigo-50 text-[#1e3a8a]"
                  : "bg-blue-50 text-[#2557a7]"
              }`}
            >
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              {roleLabel ? `${roleLabel} ` : ""}Password Reset
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Verify with a 6-digit email OTP to reset your {SITE_NAME} password
            </p>
          </div>

          <div className="mb-6 flex items-center justify-center gap-2 text-xs font-semibold">
            {["Email", "Verify OTP", "New Password"].map((label, i) => {
              const num = i + 1;
              const active = stepIndex === num;
              const completed = stepIndex > num;
              return (
                <React.Fragment key={label}>
                  <div
                    className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${
                      completed
                        ? "bg-emerald-50 text-emerald-700"
                        : active
                        ? "bg-blue-50 text-[#2557a7]"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    <span>{completed ? "✓" : num}</span>
                    <span>{label}</span>
                  </div>
                  {i < 2 && <span className="h-px w-4 bg-slate-200" />}
                </React.Fragment>
              );
            })}
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          {info && step !== "done" && (
            <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm text-blue-800">
              {info}
            </div>
          )}

          {step === "email" && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      isRecruiter ? "hr@company.com" : "you@example.com"
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading || cooldown > 0}
                className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white disabled:opacity-60 ${btnBg}`}
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {cooldown > 0
                  ? `Please wait ${cooldown}s`
                  : "Send 6-Digit Email OTP"}
              </button>
            </form>
          )}

          {step === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="otp"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Enter 6-Digit OTP
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="123456"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-center font-mono text-lg font-bold tracking-[0.4em] text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white disabled:opacity-60 ${btnBg}`}
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Verify OTP
              </button>
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading || cooldown > 0}
                className="w-full text-center text-xs font-semibold text-[#2557a7] hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
              >
                {cooldown > 0
                  ? `Resend OTP in ${cooldown}s`
                  : "Didn't receive the code? Resend OTP"}
              </button>
            </form>
          )}

          {step === "password" && (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label
                  htmlFor="new-password"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="new-password"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars (letter + number)"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="confirm-password"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white disabled:opacity-60 ${btnBg}`}
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Update Password
              </button>
            </form>
          )}

          {step === "done" && (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
              <h2 className="text-lg font-bold text-slate-900">
                Password Reset Successful
              </h2>
              <p className="text-sm text-slate-600">
                Your {SITE_NAME} password has been updated. Sign in with your
                new password.
              </p>
              <Link
                href={backHref}
                className={`inline-block rounded-xl px-6 py-2.5 text-sm font-bold text-white ${btnBg}`}
              >
                Go to {roleLabel ? `${roleLabel} Login` : "Login"}
              </Link>
            </div>
          )}
        </div>
      </LiquidReveal>
    </div>
  );
}

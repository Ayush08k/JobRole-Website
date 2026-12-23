"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { ConfigBanner } from "@/components/ConfigBanner";
import { LiquidBlobBackdrop, LiquidReveal } from "@/components/LiquidMotion";
import { SITE_NAME, SITE_DOMAIN } from "@/lib/config";
import type { UserRole } from "@/lib/types";

interface RoleAuthFormProps {
  role: UserRole;
  mode: "login" | "register";
}

export function RoleAuthForm({ role, mode }: RoleAuthFormProps) {
  const router = useRouter();
  const { configured, refreshProfile } = useAuth();

  const isRecruiter = role === "recruiter";
  const isRegister = mode === "register";

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [otpNotice, setOtpNotice] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSendOtp = async () => {
    setError("");
    setOtpNotice("");
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setError("Please enter a valid email address first.");
      return;
    }
    if (!configured) {
      setError("Supabase is not configured yet. Add your keys to .env.local.");
      return;
    }
    setSendingOtp(true);
    try {
      const supabase = createClient();
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: {
          shouldCreateUser: true,
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            role,
            company_name: isRecruiter ? companyName.trim() : "",
          },
        },
      });
      if (otpError) {
        setError(otpError.message);
      } else {
        setOtpSent(true);
        setOtpNotice(`6-digit OTP sent to ${trimmed}. Enter it below and click Verify.`);
      }
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError("");
    setOtpNotice("");
    if (otp.trim().length < 6) {
      setError("Please enter the 6-digit OTP code.");
      return;
    }
    setVerifyingOtp(true);
    try {
      const supabase = createClient();
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: "email",
      });
      if (verifyError) {
        setError(verifyError.message);
      } else {
        setEmailVerified(true);
        setOtpNotice("Email verified successfully!");
        if (data.user) {
          await supabase.from("profiles").upsert(
            {
              id: data.user.id,
              email: email.trim(),
              full_name: fullName.trim(),
              phone: phone.trim(),
              role,
              company_name: isRecruiter ? companyName.trim() : "",
              email_verified: true,
              email_verified_at: new Date().toISOString(),
            },
            { onConflict: "id" }
          );
        }
      }
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!configured) {
      setError(
        "Supabase is not configured yet. Add your project keys to .env.local to authenticate."
      );
      return;
    }

    if (isRegister && !emailVerified) {
      setError("Please verify your email address using Send OTP and Verify first.");
      return;
    }

    if (isRegister && password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (isRegister) {
        const { data: userData, error: updateError } =
          await supabase.auth.updateUser({
            password,
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
              role,
              company_name: isRecruiter ? companyName.trim() : "",
            },
          });
        if (updateError) {
          setError(updateError.message);
          setLoading(false);
          return;
        }
        if (userData.user) {
          await supabase.from("profiles").upsert(
            {
              id: userData.user.id,
              email: email.trim(),
              full_name: fullName.trim(),
              phone: phone.trim(),
              role,
              company_name: isRecruiter ? companyName.trim() : "",
              email_verified: true,
              email_verified_at: new Date().toISOString(),
            },
            { onConflict: "id" }
          );
        }
        await refreshProfile();
        router.push(
          isRecruiter ? "/recruiter/dashboard" : "/seeker/dashboard"
        );
        router.refresh();
      } else {
        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
        if (signInError) {
          setError(signInError.message);
          setLoading(false);
          return;
        }
        let actualRole: UserRole | null = null;
        if (data.user) {
          const { data: prof } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", data.user.id)
            .maybeSingle();
          if (prof?.role === "recruiter" || prof?.role === "seeker") {
            actualRole = prof.role;
          } else if (
            data.user.user_metadata?.role === "recruiter" ||
            data.user.user_metadata?.role === "seeker"
          ) {
            actualRole = data.user.user_metadata.role;
          }
        }

        if (actualRole && actualRole !== role) {
          await supabase.auth.signOut();
          setError(
            role === "recruiter"
              ? "Not registered as a Recruiter. This email is registered as a Job Seeker — please use the Job Seeker login."
              : "Not registered as a Job Seeker. This email is registered as a Recruiter — please use the Recruiter login."
          );
          setLoading(false);
          return;
        }

        await refreshProfile();
        router.push(
          role === "recruiter" ? "/recruiter/dashboard" : "/seeker/dashboard"
        );
        router.refresh();
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const benefits = isRecruiter
    ? [
        "Post unlimited job openings with rich skill tags & salary ranges",
        "Manage applicants, download PDF/DOCX resumes & update statuses",
        "Free Email OTP password recovery powered by Supabase Auth",
      ]
    : [
        "One-click apply with saved default resume & instant tracking",
        "Bookmark favorite jobs and filter by Remote, Hybrid, or City",
        "Free Email OTP password recovery powered by Supabase Auth",
      ];

  const accentBg = isRecruiter
    ? "bg-[#1e3a8a] hover:bg-[#172e6e]"
    : isRegister
    ? "bg-[#f05537] hover:bg-[#d94428]"
    : "bg-[#2557a7] hover:bg-[#164081]";

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden py-10 sm:py-14">
      <LiquidBlobBackdrop variant={isRecruiter ? "recruiter" : "seeker"} />

      <div className="relative mx-auto grid max-w-5xl grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
        {/* Left: Role Highlight Panel */}
        <LiquidReveal className="lg:col-span-5">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2557a7] text-white shadow-sm">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-xl font-extrabold leading-none text-[#2557a7]">
                {SITE_NAME}
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                {SITE_DOMAIN}
              </span>
            </div>
          </Link>

          <div className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-700 backdrop-blur-xs">
            {isRecruiter ? (
              <>
                <Building2 className="h-3.5 w-3.5 text-[#1e3a8a]" />
                Employer / Job Poster Portal
              </>
            ) : (
              <>
                <UserCheck className="h-3.5 w-3.5 text-[#f05537]" />
                Job Seeker Portal
              </>
            )}
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {isRecruiter
              ? isRegister
                ? "Hire top talent faster."
                : "Welcome back, Recruiter."
              : isRegister
              ? "Start your career journey."
              : "Welcome back, Job Seeker."}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {isRecruiter
              ? "Reach qualified candidates across India & remote, track every applicant pipeline, and manage your hiring board from one sleek workspace."
              : "Discover curated openings from top companies, apply with one click, and follow your application status in real time."}
          </p>

          <ul className="mt-6 space-y-3">
            {benefits.map((text) => (
              <li
                key={text}
                className="flex items-start gap-2.5 text-sm text-slate-700"
              >
                <CheckCircle2
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isRecruiter ? "text-[#1e3a8a]" : "text-emerald-600"
                  }`}
                />
                <span>{text}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 rounded-xl border border-slate-200/80 bg-white/75 p-4 backdrop-blur-xs">
            <p className="text-xs font-semibold text-slate-600">
              {isRecruiter
                ? "Looking for a job instead?"
                : "Are you a company hiring talent?"}
            </p>
            <Link
              href={
                isRecruiter
                  ? isRegister
                    ? "/seeker/register"
                    : "/seeker/login"
                  : isRegister
                  ? "/recruiter/register"
                  : "/recruiter/login"
              }
              className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[#2557a7] hover:underline"
            >
              <Sparkles className="h-4 w-4" />
              Switch to {isRecruiter ? "Job Seeker" : "Job Poster / Recruiter"}{" "}
              {isRegister ? "Sign Up" : "Login"} →
            </Link>
          </div>
        </LiquidReveal>

        {/* Right: Auth Card */}
        <LiquidReveal delay={0.1} className="lg:col-span-7">
          <div className="rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-xl shadow-slate-200/50 backdrop-blur-xs sm:p-8">
            <div className="mb-5">
              <ConfigBanner compact />
            </div>

            <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {isRecruiter ? "Recruiter" : "Job Seeker"}{" "}
                  {isRegister ? "Sign Up" : "Login"}
                </h2>
                <p className="text-xs text-slate-500">
                  Dedicated {isRecruiter ? "job poster" : "candidate"} portal
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-full bg-slate-100 p-1 text-xs font-semibold">
                <Link
                  href={isRecruiter ? "/recruiter/login" : "/seeker/login"}
                  className={`rounded-full px-3 py-1 transition ${
                    !isRegister
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Login
                </Link>
                <Link
                  href={
                    isRecruiter ? "/recruiter/register" : "/seeker/register"
                  }
                  className={`rounded-full px-3 py-1 transition ${
                    isRegister
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Sign Up
                </Link>
              </div>
            </div>

            {successMsg ? (
              <div className="space-y-4 py-6 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                <h3 className="text-lg font-bold text-slate-900">
                  Verify your email
                </h3>
                <p className="text-sm text-slate-600">{successMsg}</p>
                <Link
                  href={isRecruiter ? "/recruiter/login" : "/seeker/login"}
                  className={`inline-block rounded-xl px-6 py-2.5 text-sm font-bold text-white ${accentBg}`}
                >
                  Go to {isRecruiter ? "Recruiter" : "Seeker"} Login
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                    {error}
                  </div>
                )}
                {otpNotice && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{otpNotice}</span>
                  </div>
                )}

                {isRegister && (
                  <div>
                    <label
                      htmlFor="fullName"
                      className="mb-1.5 block text-sm font-semibold text-slate-700"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="fullName"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={
                          isRecruiter ? "Your full name" : "Enter your name"
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                )}

                {isRegister && (
                  <div>
                    <label
                      htmlFor="phone"
                      className="mb-1.5 block text-sm font-semibold text-slate-700"
                    >
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                )}

                {isRegister && isRecruiter && (
                  <div>
                    <label
                      htmlFor="companyName"
                      className="mb-1.5 block text-sm font-semibold text-slate-700"
                    >
                      Company / Organization Name
                    </label>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="companyName"
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g., FreelanceAyush Tech Labs"
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="email"
                      className="text-sm font-semibold text-slate-700"
                    >
                      {isRecruiter ? "Work Email Address" : "Email Address"}
                    </label>
                    {isRegister && emailVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="email"
                        type="email"
                        required
                        disabled={isRegister && emailVerified}
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (isRegister && (otpSent || emailVerified)) {
                            setOtpSent(false);
                            setEmailVerified(false);
                            setOtp("");
                            setOtpNotice("");
                          }
                        }}
                        placeholder={
                          isRecruiter ? "hr@company.com" : "you@example.com"
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
                      />
                    </div>
                    {isRegister && !emailVerified && (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={sendingOtp || !email.trim()}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#2557a7] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#164081] disabled:opacity-60"
                      >
                        {sendingOtp && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        {otpSent ? "Resend" : "Send OTP"}
                      </button>
                    )}
                  </div>
                </div>

                {isRegister && !emailVerified && (
                  <div>
                    <label
                      htmlFor="roleEmailOtp"
                      className="mb-1.5 block text-sm font-semibold text-slate-700"
                    >
                      Email Verification OTP
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="roleEmailOtp"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otp}
                          onChange={(e) =>
                            setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                          }
                          placeholder="Enter 6-digit OTP"
                          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 font-mono text-sm font-semibold tracking-[0.25em] text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={verifyingOtp || otp.length < 6}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {verifyingOtp && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Verify
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="text-sm font-semibold text-slate-700"
                    >
                      Password
                    </label>
                    {!isRegister && (
                      <Link
                        href={
                          isRecruiter
                            ? "/recruiter/forgot-password"
                            : "/seeker/forgot-password"
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2557a7] hover:underline"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Forgot password? (Email OTP)
                      </Link>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={isRegister ? 6 : undefined}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        isRegister
                          ? "Minimum 6 characters"
                          : "Enter your password"
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-60 ${accentBg}`}
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isRegister ? "Create Account" : "Sign In"} as{" "}
                  {isRecruiter ? "Recruiter" : "Job Seeker"}
                </button>
              </form>
            )}
          </div>
        </LiquidReveal>
      </div>
    </div>
  );
}

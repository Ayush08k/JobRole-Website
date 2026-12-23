"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { ConfigBanner } from "@/components/ConfigBanner";
import { LiquidBlobBackdrop, LiquidReveal } from "@/components/LiquidMotion";
import { SITE_NAME, SITE_DOMAIN } from "@/lib/config";
import type { UserRole } from "@/lib/types";

function UnifiedAuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { configured, refreshProfile } = useAuth();

  const initialMode =
    searchParams.get("mode") === "register" ? "register" : "login";
  const initialRole: UserRole =
    searchParams.get("role") === "recruiter" ? "recruiter" : "seeker";
  const redirectPath = searchParams.get("redirect");

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [role, setRole] = useState<UserRole>(initialRole);

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const isRecruiter = role === "recruiter";
  const isRegister = mode === "register";

  const switchMode = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setError("");
    setSuccessMsg("");
  };

  const switchRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setError("");
    setSuccessMsg("");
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

    if (isRegister && password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (isRegister) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              role,
              company_name: isRecruiter ? companyName.trim() : "",
            },
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          setLoading(false);
          return;
        }

        if (data.session && data.user) {
          await supabase.from("profiles").upsert(
            {
              id: data.user.id,
              email: email.trim(),
              full_name: fullName.trim(),
              role,
              company_name: isRecruiter ? companyName.trim() : "",
            },
            { onConflict: "id" }
          );
          await refreshProfile();
          if (redirectPath && role === "seeker") {
            router.push(redirectPath);
          } else {
            router.push(
              isRecruiter ? "/recruiter/dashboard" : "/seeker/dashboard"
            );
          }
          router.refresh();
        } else {
          setSuccessMsg(
            `Registered as a ${
              isRecruiter ? "Recruiter" : "Job Seeker"
            }! Please confirm your email from your inbox, then sign in.`
          );
        }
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

        // Strict RBAC check: verify the account's database role matches the selected role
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
          // Block cross-role login immediately
          await supabase.auth.signOut();
          setError(
            role === "recruiter"
              ? "Not registered as a Recruiter. This email is registered as a Job Seeker — please select Job Seeker to log in."
              : "Not registered as a Job Seeker. This email is registered as a Recruiter — please select Recruiter to log in."
          );
          setLoading(false);
          return;
        }

        await refreshProfile();
        if (redirectPath && role === "seeker") {
          router.push(redirectPath);
        } else {
          router.push(
            isRecruiter ? "/recruiter/dashboard" : "/seeker/dashboard"
          );
        }
        router.refresh();
      }
    } catch {
      setError("Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden px-4 py-10 sm:px-6 sm:py-14">
      <LiquidBlobBackdrop variant={isRecruiter ? "recruiter" : "seeker"} />

      <LiquidReveal className="relative mx-auto max-w-lg">
        {/* Header */}
        <div className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2557a7] text-white shadow-sm">
              <Briefcase className="h-5 w-5" />
            </div>
            <span className="text-2xl font-extrabold text-[#2557a7]">
              {SITE_NAME}
            </span>
          </Link>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {SITE_DOMAIN}
          </p>
          {redirectPath && (
            <div className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-[#2557a7]">
              Please login or register to apply for this job
            </div>
          )}
        </div>

        <div className="mb-4">
          <ConfigBanner compact />
        </div>

        {/* Main Card with 2 Sections: Login | Register */}
        <div className="rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-xl shadow-slate-200/50 backdrop-blur-xs sm:p-8">
          {/* Section Switcher: Login vs Register */}
          <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`rounded-xl py-2.5 text-sm font-bold transition ${
                mode === "login"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`rounded-xl py-2.5 text-sm font-bold transition ${
                mode === "register"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Register
            </button>
          </div>

          {/* Role Selector inside BOTH Login and Register panels */}
          <div className="mb-5">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              Select your role ({isRegister ? "Register as" : "Login as"})
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => switchRole("seeker")}
                className={`flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left transition ${
                  role === "seeker"
                    ? "border-[#2557a7] bg-blue-50/70 text-[#2557a7]"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`}
              >
                <UserCheck className="h-5 w-5 shrink-0" />
                <div className="leading-tight">
                  <span className="block text-sm font-bold">Job Seeker</span>
                  <span className="text-[11px] opacity-80">Apply to jobs</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => switchRole("recruiter")}
                className={`flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left transition ${
                  role === "recruiter"
                    ? "border-[#1e3a8a] bg-indigo-50/70 text-[#1e3a8a]"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`}
              >
                <Building2 className="h-5 w-5 shrink-0" />
                <div className="leading-tight">
                  <span className="block text-sm font-bold">Recruiter</span>
                  <span className="text-[11px] opacity-80">Post jobs</span>
                </div>
              </button>
            </div>
          </div>

          {successMsg ? (
            <div className="space-y-4 py-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
              <h2 className="text-lg font-bold text-slate-900">
                Verify your email
              </h2>
              <p className="text-sm text-slate-600">{successMsg}</p>
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="rounded-xl bg-[#2557a7] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#164081]"
              >
                Switch to Login
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                  {error}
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
                      placeholder="Enter your full name"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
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
                    Company Name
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
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  {isRecruiter ? "Work Email Address" : "Email Address"}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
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
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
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
                className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-60 ${
                  isRecruiter
                    ? "bg-[#1e3a8a] hover:bg-[#172e6e]"
                    : isRegister
                    ? "bg-[#f05537] hover:bg-[#d94428]"
                    : "bg-[#2557a7] hover:bg-[#164081]"
                }`}
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {isRegister ? "Register" : "Login"} as{" "}
                {isRecruiter ? "Recruiter" : "Job Seeker"}
              </button>
            </form>
          )}
        </div>
      </LiquidReveal>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#2557a7]" />
        </div>
      }
    >
      <UnifiedAuthContent />
    </Suspense>
  );
}

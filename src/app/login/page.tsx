"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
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
  User,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth, DEMO_ACCOUNTS } from "@/components/AuthProvider";
import { ConfigBanner } from "@/components/ConfigBanner";
import { LiquidBlobBackdrop, LiquidReveal } from "@/components/LiquidMotion";
import { SITE_NAME, SITE_DOMAIN } from "@/lib/config";
import type { UserRole } from "@/lib/types";

function UnifiedAuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { configured, refreshProfile, demoLogin } = useAuth();

  const initialMode =
    searchParams.get("mode") === "register" ? "register" : "login";
  const initialRole: UserRole =
    searchParams.get("role") === "recruiter" ? "recruiter" : "seeker";
  const redirectPath = searchParams.get("redirect");

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [role, setRole] = useState<UserRole>(initialRole);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  // Seeker-specific Naukri/Indeed registration fields
  const [workStatus, setWorkStatus] = useState<"Fresher" | "Experienced">(
    "Fresher"
  );
  const [expYears, setExpYears] = useState("0");
  const [currentRole, setCurrentRole] = useState("");
  const [highestEducation, setHighestEducation] = useState("Graduate");
  // Recruiter-specific Naukri/Indeed registration fields
  const [companyName, setCompanyName] = useState("");
  const [recruiterDesignation, setRecruiterDesignation] = useState("");
  const [companySize, setCompanySize] = useState("11-50");
  const [companyIndustry, setCompanyIndustry] = useState("IT & Software");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Inline Email OTP verification states (Register mode)
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [otpNotice, setOtpNotice] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [lockoutLeft, setLockoutLeft] = useState(0);

  React.useEffect(() => {
    if (lockoutLeft <= 0) return;
    const t = window.setInterval(() => {
      setLockoutLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [lockoutLeft]);

  const callLoginGuard = async (
    action: "check" | "fail" | "reset",
    addr: string
  ): Promise<{ locked: boolean; remainingSeconds: number; attemptsLeft: number }> => {
    const trimmed = addr.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@")) {
      return { locked: false, remainingSeconds: 0, attemptsLeft: 5 };
    }
    try {
      const res = await fetch("/api/auth/login-guard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, email: trimmed }),
      });
      const data = await res.json();
      if (typeof data?.locked === "boolean") {
        return {
          locked: data.locked,
          remainingSeconds: Number(data.remainingSeconds) || 0,
          attemptsLeft: Number(data.attemptsLeft) ?? 5,
        };
      }
    } catch {
      // Fail open only on transient network failure; auth check still runs server-side
    }
    return { locked: false, remainingSeconds: 0, attemptsLeft: 5 };
  };

  const checkLockout = async (addr: string) => callLoginGuard("check", addr);

  const recordFailedLogin = async (addr: string) => {
    const guard = await callLoginGuard("fail", addr);
    if (guard.locked && guard.remainingSeconds > 0) {
      setLockoutLeft(guard.remainingSeconds);
    }
    return { locked: guard.locked, left: guard.attemptsLeft };
  };

  const clearFailedLogin = async (addr: string) => {
    setLockoutLeft(0);
    await callLoginGuard("reset", addr);
  };

  const isRecruiter = role === "recruiter";
  const isRegister = mode === "register";

  const resetOtpState = () => {
    setOtpSent(false);
    setEmailVerified(false);
    setOtp("");
    setOtpNotice("");
  };

  const switchMode = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setError("");
    setSuccessMsg("");
    setOtpNotice("");
  };

  const switchRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setError("");
    setSuccessMsg("");
  };

  // Step 1 (Register): Send 6-digit Email OTP via Brevo backend (/api/otp/send)
  const handleSendEmailOtp = async () => {
    setError("");
    setOtpNotice("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address before sending OTP.");
      return;
    }

    setSendingOtp(true);
    try {
      const res = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, purpose: "register" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send OTP.");
      } else {
        setOtpSent(true);
        setOtpNotice(
          data.message ||
            `6-digit OTP sent to ${trimmedEmail}. Enter it below and click Verify.`
        );
      }
    } catch {
      setError("Failed to send OTP. Please try again.");
    } finally {
      setSendingOtp(false);
    }
  };

  // Step 2 (Register): Verify 6-digit Email OTP via Brevo backend (/api/otp/verify)
  const handleVerifyEmailOtp = async () => {
    setError("");
    setOtpNotice("");

    if (otp.trim().length < 6) {
      setError("Please enter the 6-digit OTP sent to your email.");
      return;
    }

    setVerifyingOtp(true);
    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.trim(),
          purpose: "register",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        setError(data.error || "Invalid or expired OTP.");
      } else {
        setEmailVerified(true);
        setOtpNotice(data.message || "Email verified successfully!");
      }
    } catch {
      setError("Invalid or expired OTP. Please request a new one.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!isRegister) {
      setLoading(true);
      const guardStatus = await checkLockout(email);
      if (guardStatus.locked && guardStatus.remainingSeconds > 0) {
        setLockoutLeft(guardStatus.remainingSeconds);
        const mins = Math.floor(guardStatus.remainingSeconds / 60);
        const secs = guardStatus.remainingSeconds % 60;
        setError(
          `Too many incorrect passwords. Please wait ${mins}m ${String(secs).padStart(2, "0")}s before trying again.`
        );
        setLoading(false);
        return;
      }
    }

    if (!configured) {
      if (!isRegister) {
        const res = demoLogin(email, password, role);
        if (!res.ok) {
          const guard = await recordFailedLogin(email);
          setError(
            guard.locked
              ? "5 incorrect passwords entered. Account login locked for 10 minutes."
              : `${res.error || "Invalid credentials."} (${guard.left} attempts left)`
          );
          setLoading(false);
          return;
        }
        await clearFailedLogin(email);
        setLoading(false);
        if (redirectPath && role === "seeker") {
          router.push(redirectPath);
        } else {
          router.push(isRecruiter ? "/recruiter/dashboard" : "/");
        }
        router.refresh();
        return;
      }
      setError(
        "Registration is temporarily unavailable right now. Please try again later."
      );
      return;
    }

    if (isRegister) {
      if (!phone.trim()) {
        setError("Please enter your phone number.");
        return;
      }
      if (!emailVerified) {
        setError(
          "Please verify your email address using the Send OTP and Verify buttons first."
        );
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters long.");
        return;
      }
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (isRegister) {
        // Email was already verified via Brevo OTP (/api/otp/verify) — now create the Supabase Auth user
        const { data: signUpData, error: signUpError } =
          await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: {
                full_name: fullName.trim(),
                phone: phone.trim(),
                location: location.trim(),
                role,
                ...(isRecruiter
                  ? {
                      company_name: companyName.trim(),
                      recruiter_designation: recruiterDesignation.trim(),
                      company_size: companySize,
                      company_industry: companyIndustry,
                      company_website: companyWebsite.trim(),
                    }
                  : {
                      work_status: workStatus,
                      experience_years:
                        workStatus === "Experienced"
                          ? Number(expYears) || 1
                          : 0,
                      target_role: currentRole.trim(),
                      highest_education: highestEducation,
                    }),
              },
            },
          });

        if (signUpError) {
          setError(signUpError.message);
          setLoading(false);
          return;
        }

        const authUser = signUpData.user;
        if (authUser && signUpData.session) {
          await supabase.from("profiles").upsert(
            {
              id: authUser.id,
              email: email.trim(),
              full_name: fullName.trim(),
              phone: phone.trim(),
              location: location.trim(),
              role,
              ...(isRecruiter
                ? {
                    company_name: companyName.trim(),
                    recruiter_designation: recruiterDesignation.trim(),
                    company_size: companySize,
                    company_industry: companyIndustry,
                    company_website: companyWebsite.trim(),
                  }
                : {
                    work_status: workStatus,
                    experience_years:
                      workStatus === "Experienced" ? Number(expYears) || 1 : 0,
                    target_role: currentRole.trim(),
                    highest_education: highestEducation,
                  }),
              email_verified: true,
              email_verified_at: new Date().toISOString(),
            },
            { onConflict: "id" }
          );
        }

        await refreshProfile();
        if (redirectPath && role === "seeker") {
          router.push(redirectPath);
        } else {
          router.push(isRecruiter ? "/recruiter/dashboard" : "/");
        }
        router.refresh();
      } else {
        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (signInError) {
          const guard = await recordFailedLogin(email);
          setError(
            guard.locked
              ? "5 incorrect passwords entered. Account login locked for 10 minutes."
              : `${signInError.message} (${guard.left} attempts left)`
          );
          setLoading(false);
          return;
        }
        await clearFailedLogin(email);

        // Strict RBAC check (plus Admin backend role detection)
        let actualRole: UserRole | null = null;
        let isAdminUser = false;
        if (data.user) {
          const { data: prof } = await supabase
            .from("profiles")
            .select("role, is_admin")
            .eq("id", data.user.id)
            .maybeSingle();

          if (prof?.is_admin === true) {
            isAdminUser = true;
          }

          if (prof?.role === "recruiter" || prof?.role === "seeker") {
            actualRole = prof.role;
          } else if (
            data.user.user_metadata?.role === "recruiter" ||
            data.user.user_metadata?.role === "seeker"
          ) {
            actualRole = data.user.user_metadata.role;
          }
        }

        // Admins can log in directly from the normal /login page regardless of tab
        if (isAdminUser) {
          await refreshProfile();
          router.push("/admin");
          router.refresh();
          return;
        }

        if (actualRole && actualRole !== role) {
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
          router.push(isRecruiter ? "/recruiter/dashboard" : "/");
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
          <Link href="/" className="inline-flex flex-col items-center">
            <img
              src="/jobrole-logo-stacked.png"
              alt={`${SITE_NAME} Logo`}
              className="h-24 w-auto object-contain mix-blend-multiply sm:h-28"
            />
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

        <div className="rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-xl shadow-slate-200/50 backdrop-blur-xs sm:p-8">
          {/* 2 Sections: Login | Register */}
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
              <p className="text-sm text-slate-600">{successMsg}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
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
                      placeholder="Enter your full name"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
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
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              )}

              {isRegister && !isRecruiter && (
                <>
                  <div>
                    <label
                      htmlFor="seekerLocation"
                      className="mb-1.5 block text-sm font-semibold text-slate-700"
                    >
                      Current City / Location *
                    </label>
                    <input
                      id="seekerLocation"
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g., Bengaluru, Noida, Remote"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Work Status *
                      </label>
                      <select
                        value={workStatus}
                        onChange={(e) =>
                          setWorkStatus(
                            e.target.value as "Fresher" | "Experienced"
                          )
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                      >
                        <option value="Fresher">Fresher (0 yr)</option>
                        <option value="Experienced">Experienced</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Highest Education *
                      </label>
                      <select
                        value={highestEducation}
                        onChange={(e) => setHighestEducation(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                      >
                        <option>10th Pass</option>
                        <option>12th Pass</option>
                        <option>Diploma</option>
                        <option>Graduate</option>
                        <option>Postgraduate</option>
                        <option>PhD</option>
                      </select>
                    </div>
                  </div>

                  {workStatus === "Experienced" && (
                    <div>
                      <label
                        htmlFor="seekerExp"
                        className="mb-1.5 block text-sm font-semibold text-slate-700"
                      >
                        Total Experience (Years)
                      </label>
                      <input
                        id="seekerExp"
                        type="number"
                        min={1}
                        max={40}
                        value={expYears}
                        onChange={(e) => setExpYears(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="currentRole"
                      className="mb-1.5 block text-sm font-semibold text-slate-700"
                    >
                      Current / Target Role
                    </label>
                    <input
                      id="currentRole"
                      type="text"
                      value={currentRole}
                      onChange={(e) => setCurrentRole(e.target.value)}
                      placeholder="e.g., Frontend Developer, Data Analyst"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                    />
                  </div>
                </>
              )}

              {isRegister && isRecruiter && (
                <>
                  <div>
                    <label
                      htmlFor="companyName"
                      className="mb-1.5 block text-sm font-semibold text-slate-700"
                    >
                      Company Name *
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

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="designation"
                        className="mb-1.5 block text-sm font-semibold text-slate-700"
                      >
                        Your Designation *
                      </label>
                      <input
                        id="designation"
                        type="text"
                        required
                        value={recruiterDesignation}
                        onChange={(e) =>
                          setRecruiterDesignation(e.target.value)
                        }
                        placeholder="e.g., HR Manager, Founder"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Company Size *
                      </label>
                      <select
                        value={companySize}
                        onChange={(e) => setCompanySize(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                      >
                        <option value="1-10">1 - 10 employees</option>
                        <option value="11-50">11 - 50 employees</option>
                        <option value="51-200">51 - 200 employees</option>
                        <option value="201-500">201 - 500 employees</option>
                        <option value="500+">500+ employees</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Industry *
                      </label>
                      <select
                        value={companyIndustry}
                        onChange={(e) => setCompanyIndustry(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                      >
                        <option>IT & Software</option>
                        <option>Fintech</option>
                        <option>E-commerce</option>
                        <option>Healthcare</option>
                        <option>Education</option>
                        <option>Marketing & Agency</option>
                        <option>Manufacturing</option>
                        <option>Other</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="recLocation"
                        className="mb-1.5 block text-sm font-semibold text-slate-700"
                      >
                        Company Location *
                      </label>
                      <input
                        id="recLocation"
                        type="text"
                        required
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g., Bengaluru, India"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="compWebsite"
                      className="mb-1.5 block text-sm font-semibold text-slate-700"
                    >
                      Company Website (Optional)
                    </label>
                    <input
                      id="compWebsite"
                      type="url"
                      value={companyWebsite}
                      onChange={(e) => setCompanyWebsite(e.target.value)}
                      placeholder="https://yourcompany.com"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2557a7]"
                    />
                  </div>
                </>
              )}

              {/* Email field (with inline Send OTP button on Register) */}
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
                          resetOtpState();
                        }
                      }}
                      placeholder={
                        isRecruiter ? "hr@company.com" : "you@example.com"
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-[#2557a7] focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-600"
                    />
                  </div>
                  {isRegister && !emailVerified && (
                    <button
                      type="button"
                      onClick={handleSendEmailOtp}
                      disabled={sendingOtp || !email.trim()}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#2557a7] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#164081] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {sendingOtp && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      {otpSent ? "Resend" : "Send OTP"}
                    </button>
                  )}
                </div>
              </div>

              {/* Email Verification OTP field with Verify button (Register mode) */}
              {isRegister && !emailVerified && (
                <div>
                  <label
                    htmlFor="emailOtp"
                    className="mb-1.5 block text-sm font-semibold text-slate-700"
                  >
                    Email Verification OTP
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="emailOtp"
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
                      onClick={handleVerifyEmailOtp}
                      disabled={verifyingOtp || otp.length < 6}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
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
                    {isRegister ? "Set Password" : "Password"}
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

              {!configured && !isRegister && (
                <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-700">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#2557a7]">
                      Demo {isRecruiter ? "Recruiter" : "Job Seeker"} Login
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(DEMO_ACCOUNTS[role].email);
                        setPassword(DEMO_ACCOUNTS[role].password);
                        setError("");
                      }}
                      className="rounded-lg bg-[#2557a7] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#164081]"
                    >
                      Auto-fill
                    </button>
                  </div>
                  <div className="mt-2 space-y-0.5 font-mono text-[11px] text-slate-800">
                    <p>
                      <span className="font-sans font-semibold text-slate-500">
                        Email:
                      </span>{" "}
                      {DEMO_ACCOUNTS[role].email}
                    </p>
                    <p>
                      <span className="font-sans font-semibold text-slate-500">
                        Pass:
                      </span>{" "}
                      {DEMO_ACCOUNTS[role].password}
                    </p>
                  </div>
                </div>
              )}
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

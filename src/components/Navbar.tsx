"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  ChevronDown,
  LogOut,
  Menu,
  PlusCircle,
  User,
  X,
  LayoutDashboard,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { SITE_NAME, SITE_DOMAIN } from "@/lib/config";

export function Navbar() {
  const { user, profile, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isRecruiter = profile?.role === "recruiter";

  const handleSignOut = async () => {
    await signOut();
    setMenuOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Brand + Primary Nav */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2557a7] text-white shadow-sm transition group-hover:bg-[#164081]">
              <Briefcase className="h-5 w-5" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-xl font-extrabold tracking-tight text-[#2557a7]">
                {SITE_NAME}
              </span>
              <span className="hidden text-[10px] font-medium text-slate-500 sm:block">
                {SITE_DOMAIN}
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/jobs"
              className={`relative px-3 py-2 text-sm font-semibold transition ${
                pathname === "/" || pathname.startsWith("/jobs")
                  ? "text-[#2557a7]"
                  : "text-slate-700 hover:text-[#2557a7]"
              }`}
            >
              Find Jobs
              {(pathname === "/" || pathname.startsWith("/jobs")) && (
                <span className="absolute inset-x-3 -bottom-[17px] h-0.5 rounded-full bg-[#2557a7]" />
              )}
            </Link>
            <Link
              href="/companies"
              className={`relative px-3 py-2 text-sm font-semibold transition ${
                pathname === "/companies"
                  ? "text-[#2557a7]"
                  : "text-slate-700 hover:text-[#2557a7]"
              }`}
            >
              Companies
              {pathname === "/companies" && (
                <span className="absolute inset-x-3 -bottom-[17px] h-0.5 rounded-full bg-[#2557a7]" />
              )}
            </Link>
            <Link
              href="/resources"
              className={`relative px-3 py-2 text-sm font-semibold transition ${
                pathname === "/resources"
                  ? "text-[#2557a7]"
                  : "text-slate-700 hover:text-[#2557a7]"
              }`}
            >
              Resources
              {pathname === "/resources" && (
                <span className="absolute inset-x-3 -bottom-[17px] h-0.5 rounded-full bg-[#2557a7]" />
              )}
            </Link>
            {user && !isRecruiter && (
              <Link
                href="/seeker/dashboard"
                className={`relative px-3 py-2 text-sm font-semibold transition ${
                  pathname.startsWith("/seeker")
                    ? "text-[#2557a7]"
                    : "text-slate-700 hover:text-[#2557a7]"
                }`}
              >
                My Applications
              </Link>
            )}
            {user && isRecruiter && (
              <Link
                href="/recruiter/dashboard"
                className={`relative px-3 py-2 text-sm font-semibold transition ${
                  pathname.startsWith("/recruiter")
                    ? "text-[#2557a7]"
                    : "text-slate-700 hover:text-[#2557a7]"
                }`}
              >
                Recruiter Dashboard
              </Link>
            )}
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {!user ? (
            <>
              <Link
                href="/seeker/login"
                className="rounded-full border border-[#2557a7] px-4 py-1.5 text-sm font-semibold text-[#2557a7] transition hover:bg-blue-50"
              >
                Seeker Login
              </Link>
              <Link
                href="/seeker/register"
                className="rounded-full bg-[#f05537] px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#d94428]"
              >
                Register
              </Link>
              <span className="h-6 w-px bg-slate-200" />
              <Link
                href="/recruiter/login"
                className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-[#1e3a8a]"
              >
                <Building2 className="h-4 w-4 text-slate-500" />
                Employers / Post Job
              </Link>
            </>
          ) : (
            <>
              {isRecruiter && (
                <Link
                  href="/recruiter/jobs/new"
                  className="flex items-center gap-1.5 rounded-full bg-[#2557a7] px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#164081]"
                >
                  <PlusCircle className="h-4 w-4" />
                  Post a Job
                </Link>
              )}
              <div className="relative">
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2557a7] text-xs font-bold text-white">
                    {(profile?.full_name || user.email || "U")[0].toUpperCase()}
                  </span>
                  <span className="max-w-[130px] truncate">
                    {profile?.full_name || user.email?.split("@")[0]}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      isRecruiter
                        ? "bg-amber-100 text-amber-800"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {isRecruiter ? "Recruiter" : "Seeker"}
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                </button>

                {menuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-2 shadow-lg"
                    onMouseLeave={() => setMenuOpen(false)}
                  >
                    <div className="border-b border-slate-100 px-4 py-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {profile?.full_name || "Account"}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {user.email}
                      </p>
                    </div>
                    <Link
                      href={
                        isRecruiter
                          ? "/recruiter/dashboard"
                          : "/seeker/dashboard"
                      }
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <LayoutDashboard className="h-4 w-4 text-slate-500" />
                      {isRecruiter ? "Recruiter Dashboard" : "Seeker Dashboard"}
                    </Link>
                    {!isRecruiter && (
                      <Link
                        href="/seeker/dashboard?tab=profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <User className="h-4 w-4 text-slate-500" />
                        Profile & Resume
                      </Link>
                    )}
                    <button
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen((o) => !o)}
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <Link
              href="/jobs"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Find Jobs
            </Link>
            <Link
              href="/companies"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Companies
            </Link>
            <Link
              href="/resources"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Resources
            </Link>
            {!user ? (
              <>
                <div className="my-2 h-px bg-slate-100" />
                <Link
                  href="/seeker/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-[#2557a7] px-3 py-2 text-center text-sm font-semibold text-[#2557a7]"
                >
                  Job Seeker Login
                </Link>
                <Link
                  href="/seeker/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-[#f05537] px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Register as Job Seeker
                </Link>
                <Link
                  href="/recruiter/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-[#1e3a8a] px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Employer / Post a Job
                </Link>
              </>
            ) : (
              <>
                <Link
                  href={
                    isRecruiter ? "/recruiter/dashboard" : "/seeker/dashboard"
                  }
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-[#2557a7] hover:bg-blue-50"
                >
                  {isRecruiter ? "Recruiter Dashboard" : "Seeker Dashboard"}
                </Link>
                {isRecruiter && (
                  <Link
                    href="/recruiter/jobs/new"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-[#2557a7] px-3 py-2 text-center text-sm font-semibold text-white"
                  >
                    Post a Job
                  </Link>
                )}
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    handleSignOut();
                  }}
                  className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Sign Out
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

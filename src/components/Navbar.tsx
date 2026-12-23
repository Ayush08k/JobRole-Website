"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  User,
  X,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { INDIAN_STATES, SITE_NAME, SITE_DOMAIN } from "@/lib/config";

const NAV_CATEGORIES = [
  { key: "jobs", label: "Jobs" },
  { key: "internship", label: "Internship" },
  { key: "walk-in", label: "Walk-in" },
] as const;

export function Navbar() {
  const { user, profile, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const isRecruiter = profile?.role === "recruiter";

  const handleSignOut = async () => {
    await signOut();
    setMenuOpen(false);
    router.push("/");
  };

  const handleSelectState = (categoryKey: string, stateSlug: string) => {
    setOpenDropdown(null);
    setMobileOpen(false);
    setMobileExpanded(null);
    router.push(`/browse/${categoryKey}/${stateSlug}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Brand + Primary Nav */}
        <div className="flex items-center gap-6 lg:gap-8">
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

          {/* Desktop Navigation: Jobs, Internship, Walk-in (with State dropdown) + Resources */}
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_CATEGORIES.map((cat) => {
              const isActive = pathname.startsWith(`/browse/${cat.key}`);
              const isOpen = openDropdown === cat.key;
              return (
                <div
                  key={cat.key}
                  className="relative"
                  onMouseEnter={() => setOpenDropdown(cat.key)}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenDropdown(isOpen ? null : cat.key)
                    }
                    className={`relative inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      isActive || isOpen
                        ? "text-[#2557a7]"
                        : "text-slate-700 hover:text-[#2557a7]"
                    }`}
                  >
                    {cat.label}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                    {isActive && (
                      <span className="absolute inset-x-3 -bottom-[17px] h-0.5 rounded-full bg-[#2557a7]" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-full z-50 w-64 pt-1.5">
                      <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/60">
                        <p className="px-3 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Filter {cat.label} by State
                        </p>
                        <div className="max-h-72 overflow-y-auto pane-scroll space-y-0.5">
                          {INDIAN_STATES.map((st) => {
                            const isAll = st.slug === "all-openings";
                            return (
                              <button
                                key={st.slug}
                                type="button"
                                onClick={() =>
                                  handleSelectState(cat.key, st.slug)
                                }
                                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                                  isAll
                                    ? "bg-blue-50 font-bold text-[#2557a7] hover:bg-blue-100"
                                    : "font-medium text-slate-700 hover:bg-slate-50 hover:text-[#2557a7]"
                                }`}
                              >
                                <MapPin
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    isAll
                                      ? "text-[#2557a7]"
                                      : "text-slate-400"
                                  }`}
                                />
                                <span>{st.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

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

        {/* Right: Single Login button when logged out */}
        <div className="hidden items-center gap-3 md:flex">
          {!user ? (
            <Link
              href="/login"
              className="rounded-full bg-[#2557a7] px-6 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#164081]"
            >
              Login
            </Link>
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

      {/* Mobile drawer with expandable State dropdowns for Jobs, Internship, Walk-in */}
      {mobileOpen && (
        <div className="max-h-[80vh] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_CATEGORIES.map((cat) => {
              const expanded = mobileExpanded === cat.key;
              return (
                <div key={cat.key} className="rounded-xl border border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setMobileExpanded(expanded ? null : cat.key)
                    }
                    className="flex w-full items-center justify-between px-3 py-2.5 text-sm font-bold text-slate-900"
                  >
                    <span>{cat.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 transition-transform ${
                        expanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {expanded && (
                    <div className="grid grid-cols-2 gap-1 border-t border-slate-100 bg-slate-50/70 p-2">
                      {INDIAN_STATES.map((st) => {
                        const isAll = st.slug === "all-openings";
                        return (
                          <button
                            key={st.slug}
                            type="button"
                            onClick={() =>
                              handleSelectState(cat.key, st.slug)
                            }
                            className={`rounded-lg px-2.5 py-2 text-left text-xs transition ${
                              isAll
                                ? "col-span-2 bg-blue-100 font-bold text-[#2557a7]"
                                : "bg-white font-medium text-slate-700 hover:bg-blue-50"
                            }`}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            <Link
              href="/resources"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Resources
            </Link>

            {!user ? (
              <>
                <div className="my-2 h-px bg-slate-100" />
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-[#2557a7] px-4 py-2.5 text-center text-sm font-bold text-white"
                >
                  Login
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

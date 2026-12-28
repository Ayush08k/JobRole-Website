"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquarePlus,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "./AuthProvider";
import { FeedbackModal } from "./FeedbackModal";
import { INDIAN_STATES, SITE_NAME } from "@/lib/config";

const AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/seeker/login",
  "/seeker/register",
  "/seeker/forgot-password",
  "/recruiter/login",
  "/recruiter/register",
  "/recruiter/forgot-password",
];

const NAV_CATEGORIES = [
  { key: "jobs", label: "Jobs" },
  { key: "internship", label: "Internship" },
  { key: "walk-in", label: "Walk-in" },
] as const;

function NavbarInner() {
  const { user, profile, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;
      setScrolled(currentY > 12);

      // Always keep visible near top or while any menu/dropdown is open
      if (currentY < 64 || openDropdown || mobileOpen || menuOpen) {
        setHidden(false);
      } else if (currentY > lastScrollY.current + 6) {
        setHidden(true);
      } else if (currentY < lastScrollY.current - 6) {
        setHidden(false);
      }

      lastScrollY.current = currentY;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [openDropdown, mobileOpen, menuOpen]);

  // Hide navbar completely on login, sign up, and forgot-password pages
  if (AUTH_ROUTES.some((route) => pathname === route)) {
    return null;
  }

  const isAdmin = Boolean(profile?.is_admin);
  const isRecruiter = !isAdmin && profile?.role === "recruiter";
  const activeAdminTab = searchParams.get("tab") || "analytics";

  const handleSignOut = async () => {
    setConfirmSignOutOpen(false);
    setMenuOpen(false);
    setMobileOpen(false);
    await signOut();
    router.push("/");
  };

  const handleSelectState = (categoryKey: string, stateSlug: string) => {
    setOpenDropdown(null);
    setMobileOpen(false);
    setMobileExpanded(null);
    router.push(`/browse/${categoryKey}/${stateSlug}`);
  };

  return (
    <>
    <header
      className={`sticky top-0 z-40 px-3 pt-2.5 transition-transform duration-300 ease-out sm:px-5 ${
        hidden ? "-translate-y-full pointer-events-none" : "translate-y-0"
      }`}
    >
      <div
        className={`mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 rounded-2xl border px-4 transition-all duration-300 sm:px-6 ${
          scrolled
            ? "border-slate-200/80 bg-white/75 shadow-lg shadow-slate-900/5 backdrop-blur-xl"
            : "border-white/70 bg-white/65 shadow-sm shadow-slate-900/5 backdrop-blur-lg"
        }`}
      >
        {/* Left: Smaller Logo */}
        <div className="flex shrink-0 items-center md:flex-1">
          <Link
            href={isAdmin ? "/admin" : isRecruiter ? "/recruiter/dashboard" : "/"}
            className="flex items-center shrink-0"
          >
            <img
              src="/jobrole-logo-horizontal.png"
              alt={`${SITE_NAME} Logo`}
              className="h-6 w-auto object-contain sm:h-7"
            />
          </Link>
        </div>

        {/* Center: Role-Aware Navigation */}
        <nav className="hidden items-center justify-center gap-1 md:flex">
          {isAdmin ? (
            <>
              {[
                { label: "Analytics", tab: "analytics", href: "/admin?tab=analytics" },
                { label: "Recruiters", tab: "recruiters", href: "/admin?tab=recruiters" },
                { label: "Jobs", tab: "jobs", href: "/admin?tab=jobs" },
                { label: "Messages", tab: "messages", href: "/admin?tab=messages" },
                { label: "Feedback", tab: "feedbacks", href: "/admin?tab=feedbacks" },
              ].map((item) => {
                const match = pathname === "/admin" && activeAdminTab === item.tab;
                return (
                  <Link
                    key={item.tab}
                    href={item.href}
                    className={`relative px-3 py-2 text-sm font-semibold transition ${
                      match
                        ? "text-[#2557a7]"
                        : "text-slate-700 hover:text-[#2557a7]"
                    }`}
                  >
                    {item.label}
                    {match && (
                      <span className="absolute inset-x-3 -bottom-[11px] h-0.5 rounded-full bg-[#2557a7]" />
                    )}
                  </Link>
                );
              })}
            </>
          ) : isRecruiter ? (
            <>
              {[
                { label: "Dashboard", href: "/recruiter/dashboard", match: pathname === "/recruiter/dashboard" },
                { label: "Post a Job", href: "/recruiter/jobs/new", match: pathname === "/recruiter/jobs/new" },
                { label: "My Jobs", href: "/recruiter/dashboard?tab=jobs", match: pathname.startsWith("/recruiter/jobs/") && pathname !== "/recruiter/jobs/new" },
                { label: "Candidates", href: "/recruiter/candidates", match: pathname === "/recruiter/candidates" },
                { label: "Company Profile", href: "/recruiter/dashboard?tab=company", match: false },
              ].map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`relative px-3 py-2 text-sm font-semibold transition ${
                    item.match
                      ? "text-[#2557a7]"
                      : "text-slate-700 hover:text-[#2557a7]"
                  }`}
                >
                  {item.label}
                  {item.match && (
                    <span className="absolute inset-x-3 -bottom-[11px] h-0.5 rounded-full bg-[#2557a7]" />
                  )}
                </Link>
              ))}
            </>
          ) : (
            <>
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
                        <span className="absolute inset-x-3 -bottom-[11px] h-0.5 rounded-full bg-[#2557a7]" />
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
                  <span className="absolute inset-x-3 -bottom-[11px] h-0.5 rounded-full bg-[#2557a7]" />
                )}
              </Link>
            </>
          )}
        </nav>

        {/* Right: Single Login button when logged out */}
        <div className="hidden items-center justify-end gap-3 md:flex md:flex-1">
          {!user ? (
            <Link
              href="/login"
              className="rounded-full bg-[#2557a7] px-6 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#164081]"
            >
              Login
            </Link>
          ) : (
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
                      isAdmin
                        ? "bg-purple-100 text-purple-800"
                        : isRecruiter
                        ? "bg-amber-100 text-amber-800"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {isAdmin ? "Admin" : isRecruiter ? "Recruiter" : "Seeker"}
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
                    {isAdmin ? (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#2557a7] hover:bg-blue-50"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Admin Console
                      </Link>
                    ) : (
                      <>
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
                          {isRecruiter ? "Recruiter Dashboard" : "My Applications"}
                        </Link>
                        {!isRecruiter && (
                          <>
                            <Link
                              href="/seeker/dashboard?tab=saved"
                              onClick={() => setMenuOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                            >
                              <Bookmark className="h-4 w-4 text-slate-500" />
                              Saved Jobs
                            </Link>
                            <Link
                              href="/seeker/dashboard?tab=profile"
                              onClick={() => setMenuOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                            >
                              <User className="h-4 w-4 text-slate-500" />
                              Profile & Resume
                            </Link>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            setFeedbackOpen(true);
                          }}
                          className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <MessageSquarePlus className="h-4 w-4 text-slate-500" />
                          Feedback
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmSignOutOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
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
    </header>

      {/* Mobile slide-over overlay drawer (outside <header> so transform doesn't clip fixed positioning) */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="mobile-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm md:hidden"
            />
            <motion.aside
              key="mobile-drawer-panel"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="fixed inset-y-0 right-0 z-50 flex w-[82vw] max-w-xs flex-col bg-white shadow-2xl md:hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
                <Link
                  href={isAdmin ? "/admin" : isRecruiter ? "/recruiter/dashboard" : "/"}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center"
                >
                  <img
                    src="/jobrole-logo-horizontal.png"
                    alt={`${SITE_NAME} Logo`}
                    className="h-6 w-auto object-contain"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="pane-scroll flex-1 overflow-y-auto px-4 py-4">
          <div className="flex flex-col gap-1.5">
            {isAdmin ? (
              <>
                <div className="mb-1 flex items-center gap-2.5 rounded-xl bg-purple-50 px-3 py-2.5">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-purple-700" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {profile?.full_name || "Admin"}
                    </p>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-purple-700">
                      Administrator
                    </p>
                  </div>
                </div>
                {[
                  { label: "Analytics", href: "/admin?tab=analytics" },
                  { label: "Recruiters", href: "/admin?tab=recruiters" },
                  { label: "Jobs", href: "/admin?tab=jobs" },
                  { label: "Messages", href: "/admin?tab=messages" },
                  { label: "Feedback", href: "/admin?tab=feedbacks" },
                ].map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-blue-50 hover:text-[#2557a7]"
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="my-2 h-px bg-slate-100" />
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setConfirmSignOutOpen(true);
                  }}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </>
            ) : isRecruiter ? (
              <>
                {[
                  { label: "Dashboard", href: "/recruiter/dashboard" },
                  { label: "Post a Job", href: "/recruiter/jobs/new" },
                  { label: "My Jobs", href: "/recruiter/dashboard?tab=jobs" },
                  { label: "Candidates", href: "/recruiter/candidates" },
                  { label: "Company Profile", href: "/recruiter/dashboard?tab=company" },
                ].map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-blue-50 hover:text-[#2557a7]"
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="my-2 h-px bg-slate-100" />
                {profile?.is_admin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#2557a7] hover:bg-blue-50"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Admin Console
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setFeedbackOpen(true);
                  }}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-blue-50 hover:text-[#2557a7]"
                >
                  <MessageSquarePlus className="h-4 w-4 text-slate-500" />
                  Feedback
                </button>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setConfirmSignOutOpen(true);
                  }}
                  className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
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
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setFeedbackOpen(true);
                  }}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-blue-50 hover:text-[#2557a7]"
                >
                  <MessageSquarePlus className="h-4 w-4 text-slate-500" />
                  Feedback
                </button>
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
                <div className="my-2 h-px bg-slate-100" />
                <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2557a7] text-xs font-bold text-white">
                    {(profile?.full_name || user.email || "U")[0].toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {profile?.full_name || "Account"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>
                </div>
                <Link
                  href="/seeker/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-blue-50 hover:text-[#2557a7]"
                >
                  <LayoutDashboard className="h-4 w-4 text-slate-500" />
                  My Applications
                </Link>
                <Link
                  href="/seeker/dashboard?tab=saved"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-blue-50 hover:text-[#2557a7]"
                >
                  <Bookmark className="h-4 w-4 text-slate-500" />
                  Saved Jobs
                </Link>
                <Link
                  href="/seeker/dashboard?tab=profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-blue-50 hover:text-[#2557a7]"
                >
                  <User className="h-4 w-4 text-slate-500" />
                  Profile &amp; Resume
                </Link>
                {profile?.is_admin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#2557a7] hover:bg-blue-50"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Admin Console
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setFeedbackOpen(true);
                  }}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-blue-50 hover:text-[#2557a7]"
                >
                  <MessageSquarePlus className="h-4 w-4 text-slate-500" />
                  Feedback
                </button>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setConfirmSignOutOpen(true);
                  }}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </>
            )}
              </>
            )}
          </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

    {/* Sign Out Confirmation Popup with smooth in/out transition */}
    <AnimatePresence>
      {confirmSignOutOpen && (
        <motion.div
          key="signout-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => setConfirmSignOutOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="signout-dialog"
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-white/60 bg-white p-6 text-center shadow-2xl"
          >
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <LogOut className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Sign out of Jobrole?
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Are you sure you want to sign out of{" "}
              <span className="font-semibold text-slate-800">
                {profile?.full_name || user?.email || "your account"}
              </span>
              ?
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmSignOutOpen(false)}
                className="rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.98]"
              >
                Yes, Sign Out
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </>
  );
}

export function Navbar() {
  return (
    <Suspense fallback={null}>
      <NavbarInner />
    </Suspense>
  );
}

"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  IndianRupee,
  MapPin,
  Search,
  Users,
  Zap,
  RotateCcw,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "./AuthProvider";
import { ConfigBanner } from "./ConfigBanner";
import { ApplyModal } from "./ApplyModal";
import { ShareJobButton } from "./ShareJobButton";
import { getDeadlineInfo, isSafeHttpUrl } from "@/lib/hiring-helpers";
import {
  LiquidBlobBackdrop,
  LiquidReveal,
  LiquidWaveDivider,
} from "./LiquidMotion";
import {
  JOB_FIELDS,
  POPULAR_ROLES,
  STATE_CITY_MAP,
  formatRelativeDate,
  formatSalary,

} from "@/lib/config";
import { LOCAL_PREVIEW_JOBS } from "@/lib/local-jobs";
import type { Job, JobType, WorkMode } from "@/lib/types";

const PAGE_SIZE = 10;
const MAX_AUTO_LOADS = 2;

interface JobBoardProps {
  heading?: string;
  initialJobs: Job[];
  initialCategory?: "jobs" | "internship" | "walk-in";
  initialStateSlug?: string;
  initialKeyword?: string;
}

export function JobBoard({
  heading,
  initialJobs,
  initialCategory,
  initialStateSlug,
  initialKeyword = "",
}: JobBoardProps) {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const { user, profile, configured, loading: authLoading } = useAuth();
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [autoLoadsDone, setAutoLoadsDone] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [serverHasMore, setServerHasMore] = useState(false);
  const [interestedFields, setInterestedFields] = useState<string[]>([]);
  const [showInterestPicker, setShowInterestPicker] = useState(false);

  // Load user's interested fields (from Supabase profile or localStorage)
  useEffect(() => {
    if (profile?.interested_fields && profile.interested_fields.length > 0) {
      setInterestedFields(profile.interested_fields);
      return;
    }
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("jobrole_interested_fields");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setInterestedFields(parsed);
        }
      } catch {
        // ignore
      }
    }
  }, [profile]);

  const toggleInterestField = (field: string) => {
    setInterestedFields((prev) => {
      const next = prev.includes(field)
        ? prev.filter((f) => f !== field)
        : [...prev, field];
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "jobrole_interested_fields",
          JSON.stringify(next)
        );
      }
      return next;
    });
    setVisibleCount(PAGE_SIZE);
  };

  // Admins go straight to /admin; recruiters go straight to /recruiter/dashboard
  useEffect(() => {
    if (!authLoading && profile?.is_admin) {
      router.replace("/admin");
    } else if (!authLoading && profile?.role === "recruiter" && !initialCategory) {
      router.replace("/recruiter/dashboard");
    }
  }, [authLoading, profile, initialCategory, router]);

  // Search & filter states (Naukri + Indeed style)
  const [keyword, setKeyword] = useState(initialKeyword);
  const [location, setLocation] = useState("");

  // Support Google Sitelinks Searchbox (/jobs?q=...&location=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const qParam = sp.get("q");
    const locParam = sp.get("location");
    if (qParam) setKeyword(qParam);
    if (locParam) setLocation(locParam);
  }, []);
  const [expFilter, setExpFilter] = useState<string>("all");
  const [workModeFilter, setWorkModeFilter] = useState<WorkMode | "all">("all");
  const [jobTypeFilter, setJobTypeFilter] = useState<JobType | "all">(
    initialCategory === "internship"
      ? "Internship"
      : initialCategory === "walk-in"
      ? "Walk-in"
      : "all"
  );

  const [selectedJobId, setSelectedJobId] = useState<string>(
    initialJobs[0]?.id || ""
  );
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [applyTarget, setApplyTarget] = useState<Job | null>(null);

  useEffect(() => {
    if (!configured) {
      let localPosted: Job[] = [];
      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem("jobrole_local_posted_jobs");
          const parsed: Job[] = raw ? JSON.parse(raw) : [];
          localPosted = parsed.filter((j) => j.status === "open");
        } catch {
          localPosted = [];
        }
      }
      const merged = [...localPosted, ...LOCAL_PREVIEW_JOBS];
      setJobs(merged);
      setSelectedJobId(merged[0]?.id || "");
      setServerHasMore(false);
      setLoadingJobs(false);
      return;
    }

    // Fetch ONLY the first 10 jobs from backend /api/jobs (prioritizes interests, then all of India)
    const params = new URLSearchParams({
      limit: String(PAGE_SIZE),
      offset: "0",
    });
    if (interestedFields.length > 0 && !initialCategory) {
      params.set("interests", interestedFields.join(","));
    }
    if (initialCategory === "internship") params.set("jobType", "Internship");
    if (initialCategory === "walk-in") params.set("jobType", "Walk-in");
    if (initialStateSlug && initialStateSlug !== "all-openings") {
      params.set("state", initialStateSlug);
    }

    if (!initialJobs.length) setLoadingJobs(true);
    fetch(`/api/jobs?${params.toString()}`)
      .then((res) => res.json())
      .then((payload) => {
        if (payload.error) {
          setFetchError(payload.error);
        } else if (Array.isArray(payload.jobs)) {
          setJobs(payload.jobs as Job[]);
          setServerHasMore(Boolean(payload.hasMore));
          if (payload.jobs.length > 0) {
            setSelectedJobId(payload.jobs[0].id);
          }
        }
        setLoadingJobs(false);
      })
      .catch(() => {
        setFetchError("Could not reach /api/jobs.");
        setLoadingJobs(false);
      });
  }, [configured, initialCategory, initialStateSlug, interestedFields, initialJobs]);

  useEffect(() => {
    if (!configured) {
      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem("jobrole_saved_jobs");
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) setSavedIds(new Set(parsed));
          }
        } catch {
          // ignore malformed localStorage
        }
      }
      return;
    }
    if (!user) return;
    const supabase = createClient();

    supabase
      .from("saved_jobs")
      .select("job_id")
      .eq("seeker_id", user.id)
      .then(({ data }) => {
        if (data) setSavedIds(new Set(data.map((d) => d.job_id)));
      });

    supabase
      .from("applications")
      .select("job_id")
      .eq("seeker_id", user.id)
      .then(({ data }) => {
        if (data) setAppliedIds(new Set(data.map((d) => d.job_id)));
      });
  }, [configured, user]);

  const filteredJobs = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const loc = location.trim().toLowerCase();

    return jobs.filter((job) => {
      if (q) {
        const hay = [
          job.job_code,
          job.title,
          job.company_name,
          job.description,
          ...(job.skills || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (initialStateSlug && initialStateSlug !== "all-openings") {
        if (job.state && job.state === initialStateSlug) {
          // Exact match on DB state column
        } else {
          const keywords = STATE_CITY_MAP[initialStateSlug] || [
            initialStateSlug.replace(/-/g, " "),
          ];
          const locHay = `${job.location} ${job.work_mode}`.toLowerCase();
          if (!keywords.some((kw) => locHay.includes(kw))) return false;
        }
      }
      if (loc) {
        const locHay = `${job.location} ${job.work_mode}`.toLowerCase();
        if (!locHay.includes(loc)) return false;
      }
      if (workModeFilter !== "all" && job.work_mode !== workModeFilter) {
        return false;
      }
      if (jobTypeFilter !== "all" && job.job_type !== jobTypeFilter) {
        return false;
      }
      if (expFilter !== "all") {
        const expNum = Number(expFilter);
        if (expNum === 0 && job.experience_min > 1) return false;
        if (expNum === 2 && (job.experience_max < 1 || job.experience_min > 3))
          return false;
        if (expNum === 5 && job.experience_max < 4) return false;
      }

      // Prioritize user's interested fields first on the Home page,
      // then continue through ALL other open jobs across all of India in batches of 10.
      return true;
    });
  }, [
    jobs,
    keyword,
    location,
    workModeFilter,
    jobTypeFilter,
    expFilter,
    initialStateSlug,
  ]);

  const orderedJobs = useMemo(() => {
    if (
      initialCategory ||
      keyword.trim() ||
      location.trim() ||
      interestedFields.length === 0
    ) {
      return filteredJobs;
    }
    const matchesInterest = (job: Job) => {
      const hay = [job.field || "", job.title, ...(job.skills || [])]
        .join(" ")
        .toLowerCase();
      return interestedFields.some((f) => {
        const token = f.toLowerCase().split(/[\s/&]+/)[0];
        return hay.includes(token) || hay.includes(f.toLowerCase());
      });
    };
    const matched = filteredJobs.filter(matchesInterest);
    const others = filteredJobs.filter((j) => !matchesInterest(j));
    return [...matched, ...others];
  }, [filteredJobs, initialCategory, keyword, location, interestedFields]);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    setAutoLoadsDone(0);
  }, [keyword, location, workModeFilter, jobTypeFilter, expFilter, initialStateSlug]);

  const visibleJobs = useMemo(
    () => orderedJobs.slice(0, visibleCount),
    [orderedJobs, visibleCount]
  );

  const hasMoreAvailable = configured
    ? serverHasMore
    : visibleCount < orderedJobs.length;
  const hasMoreJobs = hasMoreAvailable && autoLoadsDone < MAX_AUTO_LOADS;

  // Auto-load next 10 openings on scroll, capped at 2 times max
  useEffect(() => {
    if (!hasMoreJobs || loadingJobs) return;
    const node = loadMoreRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingMore) {
          setLoadingMore(true);

          if (configured) {
            const params = new URLSearchParams({
              limit: String(PAGE_SIZE),
              offset: String(jobs.length),
            });
            if (interestedFields.length > 0 && !initialCategory) {
              params.set("interests", interestedFields.join(","));
            }
            if (initialCategory === "internship") params.set("jobType", "Internship");
            if (initialCategory === "walk-in") params.set("jobType", "Walk-in");
            if (initialStateSlug && initialStateSlug !== "all-openings") {
              params.set("state", initialStateSlug);
            }
            fetch(`/api/jobs?${params.toString()}`)
              .then((res) => res.json())
              .then((payload) => {
                if (Array.isArray(payload.jobs)) {
                  setJobs((prev) => {
                    const seen = new Set(prev.map((j) => j.id));
                    const nextRows = (payload.jobs as Job[]).filter(
                      (j) => !seen.has(j.id)
                    );
                    return [...prev, ...nextRows];
                  });
                  setServerHasMore(Boolean(payload.hasMore));
                  setVisibleCount((prev) => prev + PAGE_SIZE);
                  setAutoLoadsDone((prev) => prev + 1);
                }
              })
              .finally(() => setLoadingMore(false));
          } else {
            window.setTimeout(() => {
              setVisibleCount((prev) => prev + PAGE_SIZE);
              setAutoLoadsDone((prev) => prev + 1);
              setLoadingMore(false);
            }, 700);
          }
        }
      },
      { rootMargin: "120px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [
    hasMoreJobs,
    loadingJobs,
    loadingMore,
    configured,
    jobs.length,
    interestedFields,
    initialCategory,
    initialStateSlug,
  ]);

  const selectedJob = useMemo(() => {
    return (
      filteredJobs.find((j) => j.id === selectedJobId) ||
      filteredJobs[0] ||
      null
    );
  }, [filteredJobs, selectedJobId]);

  const toggleSave = async (jobId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const next = new Set(savedIds);
    const alreadySaved = next.has(jobId);

    if (alreadySaved) next.delete(jobId);
    else next.add(jobId);
    setSavedIds(next);

    if (!configured) {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "jobrole_saved_jobs",
          JSON.stringify(Array.from(next))
        );
      }
      return;
    }

    if (configured && user) {
      const supabase = createClient();
      if (alreadySaved) {
        await supabase
          .from("saved_jobs")
          .delete()
          .eq("job_id", jobId)
          .eq("seeker_id", user.id);
      } else {
        await supabase
          .from("saved_jobs")
          .insert({ job_id: jobId, seeker_id: user.id });
      }
    }
  };

  const handleApplyClick = (job: Job) => {
    if (!user) {
      router.push(`/login?mode=login&role=seeker&redirect=/jobs/${job.id}`);
      return;
    }
    setApplyTarget(job);
  };

  const handleCardSelect = (jobId: string) => {
    setSelectedJobId(jobId);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileSheetOpen(true);
    }
  };

  const resetFilters = () => {
    setKeyword("");
    setLocation("");
    setExpFilter("all");
    setWorkModeFilter("all");
    setJobTypeFilter("all");
  };

  const hasFilters =
    Boolean(keyword) ||
    Boolean(location) ||
    expFilter !== "all" ||
    workModeFilter !== "all" ||
    jobTypeFilter !== "all";

  if (!authLoading && (profile?.is_admin || (profile?.role === "recruiter" && !initialCategory))) {
    return null;
  }

  return (
    <div className="min-h-screen pb-14">
      {/* Hero & Naukri-Style Floating Pill Search Bar with Liquid Flow Backdrop */}
      <section className="relative overflow-hidden bg-white">
        <LiquidBlobBackdrop variant="hero" />
        <div className="relative mx-auto max-w-7xl px-4 pb-6 pt-10 sm:px-6 lg:px-8">
          <LiquidReveal className="mx-auto max-w-3xl text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              {heading ?? <>Find <span className="text-[#2557a7]">jobs in India</span> by skill and location</>}
            </h1>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
              Compare salaries and experience requirements for freshers and experienced professionals.
            </p>
          </LiquidReveal>

          {/* Search Pill Bar */}
          <form
            onSubmit={(e) => e.preventDefault()}
            className="mx-auto mt-6 flex max-w-4xl flex-col gap-2 rounded-2xl border border-slate-300 bg-white p-2 shadow-md transition focus-within:border-[#2557a7] focus-within:ring-2 focus-within:ring-blue-100 md:flex-row md:items-center md:gap-0 md:rounded-full"
          >
            <div className="flex flex-1 items-center gap-2.5 px-3 py-2">
              <Search className="h-5 w-5 shrink-0 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Job title, skills, company, or Job ID"
                className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 outline-none"
              />
            </div>

            <div className="hidden h-7 w-px bg-slate-200 md:block" />

            <div className="flex items-center gap-2 border-t border-slate-100 px-3 py-2 md:w-44 md:border-t-0">
              <Briefcase className="h-4 w-4 shrink-0 text-slate-400" />
              <select
                value={expFilter}
                onChange={(e) => setExpFilter(e.target.value)}
                aria-label="Experience level"
                className="w-full bg-transparent text-sm text-slate-700 outline-none"
              >
                <option value="all">Experience</option>
                <option value="0">Fresher (0-1 yr)</option>
                <option value="2">1 - 3 yrs</option>
                <option value="5">4+ yrs</option>
              </select>
            </div>

            <div className="hidden h-7 w-px bg-slate-200 md:block" />

            <div className="flex flex-1 items-center gap-2.5 border-t border-slate-100 px-3 py-2 md:max-w-[230px] md:border-t-0">
              <MapPin className="h-5 w-5 shrink-0 text-slate-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City or remote"
                className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 outline-none"
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#2557a7] px-7 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#164081] md:rounded-full"
            >
              Find jobs
            </button>
          </form>

          {/* Popular Roles Quick Chips (horizontal swipe on mobile like Indeed) */}
          <div className="no-scrollbar mx-auto mt-4 flex max-w-4xl items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible">
            <span className="shrink-0 text-xs font-semibold text-slate-500">
              Popular:
            </span>
            {POPULAR_ROLES.slice(0, 6).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setKeyword(role)}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#2557a7] hover:bg-blue-50 hover:text-[#2557a7]"
              >
                {role}
              </button>
            ))}
          </div>

          {/* Indeed-style Horizontal Scrollable Filter Row */}
          <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
              {(["all", "Remote", "Hybrid", "On-site"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setWorkModeFilter(mode)}
                  className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:py-1.5 ${
                    workModeFilter === mode
                      ? "bg-[#2557a7] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {mode === "all" ? "All Modes" : mode}
                </button>
              ))}

              <span className="mx-1 hidden h-4 w-px shrink-0 bg-slate-200 sm:block" />

              {(
                ["all", "Full-time", "Internship", "Walk-in", "Contract", "Part-time"] as const
              ).map((jt) => (
                <button
                  key={jt}
                  type="button"
                  onClick={() => setJobTypeFilter(jt)}
                  className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:py-1.5 ${
                    jobTypeFilter === jt
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {jt === "all" ? "All Types" : jt}
                </button>
              ))}

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 sm:py-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
        <LiquidWaveDivider fill="#f5f7fa" />
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
        {!configured && (
          <div className="mb-5">
            <ConfigBanner compact />
          </div>
        )}

        {/* Personalized Interests Section on Home Page */}
        {!initialCategory && (
          <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {interestedFields.length > 0
                    ? "Showing openings for your interested fields"
                    : "Personalize your feed — select your interests"}
                </p>
                <p className="text-xs text-slate-500">
                  {interestedFields.length > 0
                    ? `${interestedFields.join(" • ")}`
                    : "Pick the fields you care about to see matching openings first on your home page."}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {interestedFields.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setInterestedFields([]);
                      if (typeof window !== "undefined") {
                        window.localStorage.removeItem(
                          "jobrole_interested_fields"
                        );
                      }
                    }}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowInterestPicker((s) => !s)}
                  className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2557a7] hover:bg-blue-100"
                >
                  {showInterestPicker
                    ? "Done"
                    : interestedFields.length > 0
                    ? "Edit Interests"
                    : "Select Interests"}
                </button>
              </div>
            </div>

            {showInterestPicker && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {JOB_FIELDS.slice(0, 14).map((field) => {
                  const active = interestedFields.includes(field);
                  return (
                    <button
                      key={field}
                      type="button"
                      onClick={() => toggleInterestField(field)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? "border-[#2557a7] bg-[#2557a7] text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#2557a7]"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {field}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {loadingJobs ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <div className="mx-auto mb-3 relative h-8 w-8">
              <span className="absolute inset-0 rounded-full border-[3px] border-blue-100" />
              <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-[#2557a7] border-r-[#dc2626]" />
            </div>
            <p className="text-sm font-semibold text-slate-600">
              Loading openings...
            </p>
          </div>
        ) : fetchError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
            <h2 className="text-base font-bold text-rose-800">
              Could not load openings
            </h2>
            <p className="mt-1 text-sm text-rose-700">
              Please refresh the page and try again.
            </p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Briefcase className="mx-auto h-10 w-10 text-[#2557a7]/70" />
            <h2 className="mt-3 text-lg font-bold text-slate-900">
              {jobs.length === 0
                ? "New openings are added daily — get alerted first"
                : "No exact matches for that filter"}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
              {jobs.length === 0
                ? "Create a free profile to subscribe to daily email alerts for this category, or explore related roles across India below."
                : "Try adjusting your search keywords, Job ID, location, or filters to discover more openings."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {jobs.length === 0 ? (
                <>
                  <Link
                    href="/login?mode=register&role=seeker"
                    className="rounded-lg bg-[#2557a7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#164081]"
                  >
                    Create Free Job Alert
                  </Link>
                  <Link
                    href="/recruiter/jobs/new"
                    className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Hire Talent — Post a Job
                  </Link>
                </>
              ) : (
                <button
                  onClick={resetFilters}
                  className="rounded-lg bg-[#2557a7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#164081]"
                >
                  Reset all filters
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Indeed-Style Split Pane Layout */
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* LEFT PANE: Job Cards List (1-col mobile, 2-col tablet, split-pane list desktop) */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:col-span-5 lg:grid-cols-1 lg:content-start">
              {visibleJobs.map((job, idx) => {
                const isSelected = selectedJob?.id === job.id;
                const isSaved = savedIds.has(job.id);
                const isApplied = appliedIds.has(job.id);

                return (
                  <LiquidReveal key={job.id} delay={Math.min(idx * 0.04, 0.24)} y={16}>
                  <article
                    onClick={() => handleCardSelect(job.id)}
                    className={`cursor-pointer rounded-xl border bg-white p-4 transition duration-300 ${
                      isSelected
                        ? "border-[#2557a7] ring-1 ring-[#2557a7] shadow-md"
                        : "border-slate-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                            {job.job_code || job.id.slice(0, 8).toUpperCase()}
                          </span>
                          {job.is_featured && (
                            <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-[#2557a7]">
                              <Zap className="h-3 w-3" />
                              Featured
                            </span>
                          )}
                          {isApplied && (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" />
                              Applied
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1 text-base font-bold text-slate-900 group-hover:underline">
                          {job.title}
                        </h2>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-slate-700">
                          <span className="font-medium">{job.company_name}</span>
                          {job.is_verified_recruiter && (
                            <BadgeCheck
                              className="h-4 w-4 text-emerald-600"
                              aria-label="Verified recruiter"
                            />
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => toggleSave(job.id, e)}
                        aria-label="Save job"
                        className={`rounded-lg p-1.5 transition ${
                          isSaved
                            ? "text-[#2557a7] bg-blue-50"
                            : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        }`}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${isSaved ? "fill-[#2557a7]" : ""}`}
                        />
                      </button>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {job.location} ({job.work_mode})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                        {job.experience_min}-{job.experience_max} yrs
                      </span>
                    </div>

                    {/* Highlight Pills */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800">
                        <IndianRupee className="h-3 w-3" />
                        {formatSalary(
                          job.salary_min,
                          job.salary_max,
                          job.currency
                        ).replace("₹", "")}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                        {job.job_type}
                      </span>
                    </div>

                    {/* Skills (Naukri style) */}
                    {job.skills && job.skills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {job.skills.slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Posted {formatRelativeDate(job.created_at)}
                      </span>
                      <Link
                        aria-label={`View ${job.title} at ${job.company_name}`}
                        href={`/jobs/${job.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-semibold text-[#2557a7] hover:underline"
                      >
                        View details →
                      </Link>
                      {typeof job.applicants_count === "number" && (
                        <span>{job.applicants_count} applicants</span>
                      )}
                    </div>
                  </article>
                  </LiquidReveal>
                );
              })}

              {/* Infinite Scroll Spinner & End-of-Feed Search Prompt */}
              <div
                ref={loadMoreRef}
                className="col-span-full flex flex-col items-center justify-center py-6 text-center"
              >
                {hasMoreJobs ? (
                  <div className="flex flex-col items-center gap-2.5">
                    <div className="relative h-10 w-10">
                      <span className="absolute inset-0 rounded-full border-[3px] border-blue-100" />
                      <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-[#2557a7] border-r-[#dc2626]" />
                    </div>
                    <p className="text-xs font-semibold text-slate-500">
                      {loadingMore
                        ? "Loading next openings..."
                        : "Scroll for more openings"}
                    </p>
                  </div>
                ) : (
                  <div className="w-full rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-xs">
                    <p className="text-sm font-bold text-slate-800">
                      Looking for more openings?
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Search the job you want from the search section above to
                      explore all listings across India.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        window.scrollTo({ top: 0, behavior: "smooth" });
                        window.setTimeout(
                          () => searchInputRef.current?.focus(),
                          450
                        );
                      }}
                      className="mt-3 rounded-lg bg-[#2557a7] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#164081]"
                    >
                      Search from search section
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT PANE: Sticky Indeed-Style Full Job Detail Panel */}
            {selectedJob && (
              <aside className="hidden lg:col-span-7 lg:block">
                <div className="pane-scroll sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                  {/* Sticky Header */}
                  <div className="border-b border-slate-200 bg-white p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-lg font-extrabold text-[#2557a7]">
                          {selectedJob.company_name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="mb-1 flex items-center gap-2">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                              Job ID: {selectedJob.job_code || selectedJob.id.slice(0, 8).toUpperCase()}
                            </span>
                          </div>
                          <h2 className="text-xl font-extrabold text-slate-900">
                            {selectedJob.title}
                          </h2>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                            <span className="font-semibold text-[#2557a7]">
                              {selectedJob.company_name}
                            </span>
                            {selectedJob.is_verified_recruiter && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                <BadgeCheck className="h-3.5 w-3.5" />
                                Verified
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm text-slate-500">
                            {selectedJob.location} • {selectedJob.work_mode}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/jobs/${selectedJob.id}`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Full page
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      {appliedIds.has(selectedJob.id) ? (
                        <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-5 py-2.5 text-sm font-bold text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="h-4 w-4" />
                          Already Applied
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleApplyClick(selectedJob)}
                          className="rounded-lg bg-[#2557a7] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#164081]"
                        >
                          {!user
                            ? "Apply now"
                            : profile?.role === "recruiter"
                            ? "Switch to Seeker to Apply"
                            : "Apply now"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleSave(selectedJob.id)}
                        className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                          savedIds.has(selectedJob.id)
                            ? "border-[#2557a7] bg-blue-50 text-[#2557a7]"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${
                            savedIds.has(selectedJob.id) ? "fill-[#2557a7]" : ""
                          }`}
                        />
                        {savedIds.has(selectedJob.id) ? "Saved" : "Save"}
                      </button>
                      <ShareJobButton
                        jobId={selectedJob.id}
                        jobTitle={selectedJob.title}
                        companyName={selectedJob.company_name}
                        compact
                      />
                    </div>
                  </div>

                  {/* Body */}
                  <div className="space-y-6 p-6">
                    {selectedJob.job_type === "Walk-in" &&
                      (selectedJob.walkin_date ||
                        selectedJob.walkin_time ||
                        selectedJob.walkin_venue) && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
                          <p className="flex items-center gap-1.5 font-bold">
                            <CalendarDays className="h-4 w-4 text-amber-700" />
                            Walk-in Drive Details
                          </p>
                          <div className="mt-2 space-y-1 text-xs">
                            {selectedJob.walkin_date && (
                              <p>
                                <strong>Date:</strong>{" "}
                                {new Date(selectedJob.walkin_date).toLocaleDateString(
                                  "en-IN",
                                  { day: "numeric", month: "short", year: "numeric" }
                                )}
                              </p>
                            )}
                            {selectedJob.walkin_time && (
                              <p>
                                <strong>Time:</strong> {selectedJob.walkin_time}
                              </p>
                            )}
                            {selectedJob.walkin_venue && (
                              <p>
                                <strong>Venue:</strong> {selectedJob.walkin_venue}
                              </p>
                            )}
                          </div>
                          {selectedJob.walkin_map_url &&
                            isSafeHttpUrl(selectedJob.walkin_map_url) && (
                              <a
                                href={selectedJob.walkin_map_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
                              >
                                Google Maps
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                        </div>
                      )}

                    {getDeadlineInfo(selectedJob.expires_at).label && (
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                        <CalendarDays className="h-3.5 w-3.5" />
                        Apply by {getDeadlineInfo(selectedJob.expires_at).label}
                      </div>
                    )}
                    {/* Job Insights Grid */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Salary
                        </p>
                        <p className="mt-1 text-sm font-bold text-slate-900">
                          {formatSalary(
                            selectedJob.salary_min,
                            selectedJob.salary_max,
                            selectedJob.currency
                          )}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Experience
                        </p>
                        <p className="mt-1 text-sm font-bold text-slate-900">
                          {selectedJob.experience_min} -{" "}
                          {selectedJob.experience_max} Years
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Job Type
                        </p>
                        <p className="mt-1 text-sm font-bold text-slate-900">
                          {selectedJob.job_type}
                        </p>
                      </div>
                    </div>

                    {/* Key Skills */}
                    {selectedJob.skills && selectedJob.skills.length > 0 && (
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Key Skills
                        </h3>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {selectedJob.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2557a7]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Full Description */}
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Full job description
                      </h3>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        {selectedJob.description}
                      </p>
                    </div>

                    {selectedJob.responsibilities &&
                      selectedJob.responsibilities.length > 0 && (
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            Key Responsibilities
                          </h3>
                          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                            {selectedJob.responsibilities.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                    {selectedJob.requirements &&
                      selectedJob.requirements.length > 0 && (
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            Requirements
                          </h3>
                          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                            {selectedJob.requirements.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                    {/* Company Meta */}
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                      <div className="flex items-center gap-2.5 text-slate-700">
                        <Building2 className="h-5 w-5 text-slate-500" />
                        <span>
                          Openings:{" "}
                          <strong className="text-slate-900">
                            {selectedJob.openings}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Users className="h-4 w-4 text-slate-400" />
                        <span>
                          Posted {formatRelativeDate(selectedJob.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </aside>
            )}
          </div>
        )}
      </div>

      {/* Indeed-Style Mobile & Tablet Slide-Up Job Detail Drawer */}
      <AnimatePresence>
        {mobileSheetOpen && selectedJob && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col bg-white lg:hidden"
          >
            <motion.div
              initial={{ y: 36, opacity: 0.9 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex h-full flex-col"
            >
              {/* Sticky Mobile Top Header */}
              <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  <ArrowLeft className="h-5 w-5" />
                  Back
                </button>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                  {selectedJob.job_code || selectedJob.id.slice(0, 8).toUpperCase()}
                </span>
                <Link
                  href={`/jobs/${selectedJob.id}`}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#2557a7]"
                >
                  Full
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Scrollable Mobile Detail Body */}
              <div className="flex-1 space-y-5 overflow-y-auto p-4 pb-28 sm:p-6 sm:pb-28">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-lg font-extrabold text-[#2557a7]">
                    {selectedJob.company_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">
                      {selectedJob.title}
                    </h2>
                    <p className="mt-0.5 text-sm font-semibold text-[#2557a7]">
                      {selectedJob.company_name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {selectedJob.location} • {selectedJob.work_mode}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">
                      Salary
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {formatSalary(
                        selectedJob.salary_min,
                        selectedJob.salary_max,
                        selectedJob.currency
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">
                      Experience
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {selectedJob.experience_min}-{selectedJob.experience_max} yrs
                    </p>
                  </div>
                  <div className="col-span-2 rounded-xl bg-slate-50 p-3 sm:col-span-1">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">
                      Job Type
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {selectedJob.job_type}
                    </p>
                  </div>
                </div>

                {selectedJob.skills && selectedJob.skills.length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Key Skills
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedJob.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2557a7]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Full job description
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {selectedJob.description}
                  </p>
                </div>

                {selectedJob.responsibilities &&
                  selectedJob.responsibilities.length > 0 && (
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Responsibilities
                      </h3>
                      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                        {selectedJob.responsibilities.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                {selectedJob.requirements &&
                  selectedJob.requirements.length > 0 && (
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Requirements
                      </h3>
                      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                        {selectedJob.requirements.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>

              {/* Sticky Bottom Indeed-Style Apply Bar */}
              <div className="fixed inset-x-0 bottom-0 z-10 flex items-center gap-3 border-t border-slate-200 bg-white px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
                {appliedIds.has(selectedJob.id) ? (
                  <span className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 py-3 text-sm font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Already Applied
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleApplyClick(selectedJob)}
                    className="flex-1 rounded-xl bg-[#2557a7] py-3 text-sm font-bold text-white shadow-sm active:scale-[0.99]"
                  >
                    Apply now
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => toggleSave(selectedJob.id)}
                  aria-label="Save job"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                    savedIds.has(selectedJob.id)
                      ? "border-[#2557a7] bg-blue-50 text-[#2557a7]"
                      : "border-slate-300 bg-white text-slate-700"
                  }`}
                >
                  <Bookmark
                    className={`h-5 w-5 ${
                      savedIds.has(selectedJob.id) ? "fill-[#2557a7]" : ""
                    }`}
                  />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {applyTarget && (
        <ApplyModal
          job={applyTarget}
          onClose={() => setApplyTarget(null)}
          onApplied={(jobId) => {
            setAppliedIds((prev) => new Set(prev).add(jobId));
          }}
        />
      )}
    </div>
  );
}

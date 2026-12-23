"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  FileText,
  Lightbulb,
  MessageSquare,
  TrendingUp,
} from "lucide-react";
import {
  LiquidBlobBackdrop,
  LiquidItem,
  LiquidReveal,
  LiquidStagger,
  LiquidWaveDivider,
} from "@/components/LiquidMotion";

const GUIDES = [
  {
    icon: FileText,
    tag: "Resume Tips",
    title: "How to Build an ATS-Friendly Developer Resume in 2026",
    summary:
      "Structure your impact metrics, tech stack keywords, and project links so recruiters shortlist you in under 10 seconds.",
    readTime: "5 min read",
  },
  {
    icon: MessageSquare,
    tag: "Interviews",
    title: "Top 15 Questions Hiring Managers Ask in Final Rounds",
    summary:
      "Practical frameworks for answering system design, ownership, and behavioral prompts with real-world clarity.",
    readTime: "7 min read",
  },
  {
    icon: TrendingUp,
    tag: "Salary Guide",
    title: "India & Remote Tech Salary Benchmarks by Experience",
    summary:
      "Compare realistic annual CTC ranges for Freshers, Mid-Level, and Senior Frontend, Backend, Data & Product roles.",
    readTime: "6 min read",
  },
  {
    icon: Lightbulb,
    tag: "Job Search",
    title: "Standing Out on Jobrole: Cold Notes That Get Replies",
    summary:
      "Write concise 3-line cover notes that directly match a recruiter's job requirements and boost interview callbacks.",
    readTime: "4 min read",
  },
];

export default function ResourcesPage() {
  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden bg-white pb-8 pt-14">
        <LiquidBlobBackdrop variant="hero" />
        <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <LiquidReveal>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-[#2557a7]">
              <BookOpen className="h-3.5 w-3.5" />
              Career Resources
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Guides to help you <span className="text-[#2557a7]">land faster</span>
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">
              Actionable resume checklists, interview prep, and salary insights
              curated for Jobrole candidates.
            </p>
          </LiquidReveal>
        </div>
      </section>

      <LiquidWaveDivider fill="#f5f7fa" />

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <LiquidStagger className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {GUIDES.map((guide) => {
            const Icon = guide.icon;
            return (
              <LiquidItem key={guide.title}>
                <article className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-[#2557a7] hover:shadow-lg">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2557a7]">
                        <Icon className="h-3.5 w-3.5" />
                        {guide.tag}
                      </span>
                      <span className="text-xs font-medium text-slate-400">
                        {guide.readTime}
                      </span>
                    </div>
                    <h2 className="mt-4 text-xl font-bold text-slate-900 transition group-hover:text-[#2557a7]">
                      {guide.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {guide.summary}
                    </p>
                  </div>
                  <Link
                    href="/jobs"
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#2557a7] hover:underline"
                  >
                    Explore matching jobs
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </Link>
                </article>
              </LiquidItem>
            );
          })}
        </LiquidStagger>

        <LiquidReveal className="mt-12 rounded-3xl bg-gradient-to-r from-[#2557a7] to-[#1e3a8a] p-8 text-center text-white shadow-lg sm:p-10">
          <h2 className="text-2xl font-extrabold sm:text-3xl">
            Ready to put these tips to work?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-blue-100">
            Create your free Job Seeker account and apply to verified roles on
            Jobrole in minutes.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/login?mode=register&role=seeker"
              className="rounded-full bg-[#f05537] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#d94428]"
            >
              Create Seeker Account
            </Link>
            <Link
              href="/jobs"
              className="rounded-full bg-white/15 px-6 py-2.5 text-sm font-bold text-white backdrop-blur-xs hover:bg-white/25"
            >
              Browse All Jobs
            </Link>
          </div>
        </LiquidReveal>
      </section>
    </div>
  );
}

import { seo } from "@/lib/seo";

export const metadata = seo("/resources", "Resume Tips, Interview Preparation & Salary Advice", "Prepare for jobs in India with developer resume examples, interview practice, CTC comparisons and tips for contacting recruiters.");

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
    title: "How to write an ATS-friendly developer resume",
    summary: "Use standard headings such as Skills, Projects and Experience. If a role calls for SQL, show where you used it. For example, describe the query you wrote to track weekly orders and link to a project with sample data.",
  },
  {
    icon: MessageSquare,
    tag: "Interviews",
    title: "How to answer a behavioural interview question",
    summary: "Practise answering 'Tell me about a deadline you missed.' Explain what changed, when you alerted the team and what you delivered. End with one planning habit you changed on the next project.",
  },
  {
    icon: TrendingUp,
    tag: "Salary Guide",
    title: "How to compare salary offers in India",
    summary: "Ask for a breakdown of fixed pay, variable pay and employer contributions. A package of 8 lakh with 2 lakh tied to performance has less guaranteed pay than 7 lakh fixed. Compare commuting costs separately.",
  },
  {
    icon: Lightbulb,
    tag: "Job Search",
    title: "What to write in a message to a recruiter",
    summary: "Name the role and job ID, give one example of relevant work and ask a specific question. For a frontend internship, share a live demo and ask whether the team can accommodate your college schedule.",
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
              Resume tips and interview preparation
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
                    Browse jobs in India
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

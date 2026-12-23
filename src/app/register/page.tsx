"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Building2, UserCheck, Briefcase } from "lucide-react";
import { LiquidBlobBackdrop, LiquidReveal } from "@/components/LiquidMotion";
import { SITE_NAME, SITE_DOMAIN } from "@/lib/config";

export default function RegisterGatewayPage() {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden py-14">
      <LiquidBlobBackdrop variant="hero" />
      <div className="relative mx-auto max-w-4xl px-4 sm:px-6">
        <LiquidReveal className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f05537] text-white shadow-md">
            <Briefcase className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
            Join {SITE_NAME} Today
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Create your free account on <span className="font-semibold">{SITE_DOMAIN}</span>
          </p>
        </LiquidReveal>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <LiquidReveal delay={0.05}>
            <Link
              href="/seeker/register"
              className="group flex h-full flex-col justify-between rounded-3xl border border-slate-200 bg-white/95 p-8 shadow-sm backdrop-blur-xs transition hover:-translate-y-1 hover:border-[#f05537] hover:shadow-xl"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#f05537] transition group-hover:bg-[#f05537] group-hover:text-white">
                  <UserCheck className="h-6 w-6" />
                </div>
                <h2 className="mt-5 text-2xl font-bold text-slate-900">
                  Register as Job Seeker
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Build your profile, save your resume once, and apply instantly
                  to top tech, product, and design roles.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#f05537]">
                Create Seeker Account
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          </LiquidReveal>

          <LiquidReveal delay={0.12}>
            <Link
              href="/recruiter/register"
              className="group flex h-full flex-col justify-between rounded-3xl border border-slate-200 bg-white/95 p-8 shadow-sm backdrop-blur-xs transition hover:-translate-y-1 hover:border-[#1e3a8a] hover:shadow-xl"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#1e3a8a] transition group-hover:bg-[#1e3a8a] group-hover:text-white">
                  <Building2 className="h-6 w-6" />
                </div>
                <h2 className="mt-5 text-2xl font-bold text-slate-900">
                  Register as Job Poster / Recruiter
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  List openings in seconds, screen applicants with downloadable
                  resumes, and hire your next star team member.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#1e3a8a]">
                Create Recruiter Account
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          </LiquidReveal>
        </div>

        <LiquidReveal delay={0.18} className="mt-8 text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-[#2557a7] hover:underline">
            Sign in to your account
          </Link>
        </LiquidReveal>
      </div>
    </div>
  );
}

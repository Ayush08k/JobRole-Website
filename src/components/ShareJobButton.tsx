"use client";

import React, { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { SITE_NAME, SITE_URL } from "@/lib/config";

interface ShareJobButtonProps {
  jobId: string;
  jobTitle: string;
  companyName: string;
  compact?: boolean;
}

export function ShareJobButton({
  jobId,
  jobTitle,
  companyName,
  compact = false,
}: ShareJobButtonProps) {
  const [copied, setCopied] = useState(false);

  const getUrl = () => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/jobs/${jobId}`;
    }
    return `${SITE_URL}/jobs/${jobId}`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getUrl());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleWhatsApp = () => {
    const url = getUrl();
    const text = `Check out this opening on ${SITE_NAME}: ${jobTitle} at ${companyName}\n${url}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleLinkedIn = () => {
    const url = getUrl();
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  if (compact) {
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleCopy}
          title="Copy job link"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleWhatsApp}
          title="Share on WhatsApp"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
        >
          WhatsApp
        </button>
        <button
          type="button"
          onClick={handleLinkedIn}
          title="Share on LinkedIn"
          className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-[#2557a7] transition hover:bg-blue-100"
        >
          LinkedIn
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
        <Share2 className="h-3.5 w-3.5" />
        Share:
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            Link Copied
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            Copy Link
          </>
        )}
      </button>
      <button
        type="button"
        onClick={handleWhatsApp}
        className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
      >
        WhatsApp
      </button>
      <button
        type="button"
        onClick={handleLinkedIn}
        className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#2557a7] transition hover:bg-blue-100"
      >
        LinkedIn
      </button>
    </div>
  );
}

import type { MetadataRoute } from "next";
import {
  fieldToSlug,
  INDIAN_STATES,
  JOB_FIELDS,
  SITE_URL,
  isSupabaseConfigured,
} from "@/lib/config";
import { directory } from "@/lib/public-jobs";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  const add = (
    path: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
    lastModified?: Date
  ) => {
    const url = new URL(path, SITE_URL).href;
    if (!entries.has(url)) {
      entries.set(url, { url, lastModified, changeFrequency, priority });
    }
  };

  const now = new Date();

  // Core static & trust pages
  add("/", 1.0, "daily", now);
  add("/companies", 0.8, "daily", now);
  add("/resources", 0.8, "weekly", now);
  add("/about", 0.6, "monthly", now);
  add("/contact", 0.6, "monthly", now);
  add("/privacy-policy", 0.3, "yearly", now);
  add("/terms", 0.3, "yearly", now);

  // Category hub pages
  add("/browse/jobs/remote", 0.9, "daily", now);
  add("/browse/internship/all-openings", 0.9, "daily", now);
  add("/browse/internship/remote", 0.8, "daily", now);
  add("/browse/walk-in/all-openings", 0.9, "daily", now);

  // All 29 Indian states + Remote SEO hubs
  for (const state of INDIAN_STATES) {
    if (state.slug !== "all-openings" && state.slug !== "remote") {
      add(`/browse/jobs/${state.slug}`, 0.8, "daily", now);
    }
  }

  // All 25 high-intent job field hubs (e.g., Software Engineering Jobs in India)
  for (const field of JOB_FIELDS) {
    add(`/browse/field/${fieldToSlug(field)}`, 0.8, "daily", now);
  }

  // Every active live job posting with real lastModified timestamp
  if (isSupabaseConfigured()) {
    const jobs = await directory();
    for (const job of jobs) {
      const mod = job.updated_at || job.created_at;
      add(
        `/jobs/${job.id}`,
        0.9,
        "daily",
        mod ? new Date(mod) : now
      );
      if (job.state && job.state !== "all-openings") {
        if (job.job_type === "Internship" || job.job_type === "Walk-in") {
          add(`/browse/${job.job_type.toLowerCase()}/${job.state}`, 0.7, "daily", now);
        }
      }
    }
  }

  return Array.from(entries.values());
}

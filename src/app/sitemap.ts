import type { MetadataRoute } from "next";
import { INDIAN_STATES, SITE_URL, isSupabaseConfigured } from "@/lib/config";
import { directory } from "@/lib/public-jobs";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = new Set(["/resources"]);
  if (isSupabaseConfigured()) {
    paths.add("/");
    for (const job of await directory()) {
      paths.add("/companies");
      paths.add("/jobs/" + job.id);
      const states = ["all-openings"];
      if (job.state && job.state !== "remote" && INDIAN_STATES.some(s => s.slug === job.state)) states.push(job.state);
      if (job.work_mode === "Remote") states.push("remote");
      for (const state of states) {
        if (state !== "all-openings") paths.add("/browse/jobs/" + state);
        if (job.job_type === "Internship" || job.job_type === "Walk-in") {
          paths.add("/browse/" + job.job_type.toLowerCase() + "/" + state);
        }
      }
    }
  }
  return Array.from(paths, path => ({ url: new URL(path, SITE_URL).href }));
}

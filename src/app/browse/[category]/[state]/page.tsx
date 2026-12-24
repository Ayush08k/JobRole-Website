import { notFound } from "next/navigation";
import { JobBoard } from "@/components/JobBoard";
import { INDIAN_STATES, isSupabaseConfigured } from "@/lib/config";
import { firstJobs } from "@/lib/public-jobs";
import { seo } from "@/lib/seo";

type Props = { params: Promise<{ category: string; state: string }> };

async function browse({ params }: Props) {
  const { category, state } = await params;
  const region = INDIAN_STATES.find(s => s.slug === state);
  if (!region || (category !== "jobs" && category !== "internship" && category !== "walk-in")) notFound();
  const role = category === "jobs" ? "Jobs" : category === "internship" ? "Internships" : "Walk-in Interviews";
  const title = state === "remote" ? "Work From Home " + role + " in India"
    : role + " in " + (state === "all-openings" ? "India" : region.label);
  const jobs = await firstJobs(category, state);
  return { category, state, title, jobs } as const;
}

export async function generateMetadata(props: Props) {
  const { category, state, title, jobs } = await browse(props);
  const path = category === "jobs" && state === "all-openings" ? "/" : "/browse/" + category + "/" + state;
  return seo(path, title, "Explore " + title + ". Compare employers, required skills, experience and salary details before you apply.",
    isSupabaseConfigured() && jobs.length > 0);
}

export default async function BrowsePage(props: Props) {
  const { category, state, title, jobs } = await browse(props);
  return <JobBoard key={category + state} heading={title} initialJobs={jobs} initialCategory={category} initialStateSlug={state} />;
}

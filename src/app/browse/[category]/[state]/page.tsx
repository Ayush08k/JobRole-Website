import { notFound } from "next/navigation";
import { JobBoard } from "@/components/JobBoard";
import { INDIAN_STATES, SITE_URL, isSupabaseConfigured } from "@/lib/config";
import { firstJobs } from "@/lib/public-jobs";
import { buildBreadcrumbJsonLd, JsonLd, seo } from "@/lib/seo";
import { BrowseSeoContent } from "@/components/BrowseSeoContent";

type Props = { params: Promise<{ category: string; state: string }> };

async function browse({ params }: Props) {
  const { category, state } = await params;
  const region = INDIAN_STATES.find((s) => s.slug === state);
  if (
    !region ||
    (category !== "jobs" && category !== "internship" && category !== "walk-in")
  ) {
    notFound();
  }
  const role =
    category === "jobs"
      ? "Jobs"
      : category === "internship"
      ? "Internships"
      : "Walk-in Interviews";
  const locationLabel = state === "all-openings" ? "India" : region.label;
  const title =
    state === "remote"
      ? `Work From Home ${role} in India`
      : `${role} in ${locationLabel}`;
  const jobs = await firstJobs(category, state);
  return { category, state, role, locationLabel, title, jobs } as const;
}

export async function generateMetadata(props: Props) {
  const { category, state, role, locationLabel, title } = await browse(props);
  const path =
    category === "jobs" && state === "all-openings"
      ? "/"
      : `/browse/${category}/${state}`;
  const description = `Find verified ${title.toLowerCase()} for freshers and experienced candidates. Compare company details, skills, experience, and salary before applying online.`;
  const keywords = [
    title,
    `${role} in ${locationLabel}`,
    `freshers ${role.toLowerCase()} in ${locationLabel}`,
    state === "remote" ? "remote jobs India" : `${locationLabel} hiring`,
    "apply online",
  ];
  return seo(path, title, description, isSupabaseConfigured(), keywords);
}

export default async function BrowsePage(props: Props) {
  const { category, state, role, title, jobs } = await browse(props);
  const path =
    category === "jobs" && state === "all-openings"
      ? "/"
      : `/browse/${category}/${state}`;

  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: role, path: `/browse/${category}/all-openings` },
    ...(state !== "all-openings" ? [{ name: title, path }] : []),
  ]);

  const itemListSchema =
    jobs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: title,
          itemListElement: jobs.slice(0, 10).map((job, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            url: new URL(`/jobs/${job.id}`, SITE_URL).href,
            name: `${job.title} at ${job.company_name}`,
          })),
        }
      : null;

  return (
    <>
      <JsonLd data={breadcrumbs} />
      {itemListSchema && <JsonLd data={itemListSchema} />}
      <JobBoard
        key={category + state}
        heading={title}
        initialJobs={jobs}
        initialCategory={category}
        initialStateSlug={state}
      />
      <BrowseSeoContent
        title={title}
        contextLabel={role}
        description={`Browse verified ${title.toLowerCase()} from startups and growing employers across India. Whether you are a fresher looking for your first opportunity, a student seeking an internship, or an experienced professional comparing salaries and remote flexibility, JobRole connects you directly with hiring managers.`}
      />
    </>
  );
}

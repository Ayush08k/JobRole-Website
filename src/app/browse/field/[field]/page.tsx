import { notFound } from "next/navigation";
import { JobBoard } from "@/components/JobBoard";
import { isSupabaseConfigured, SITE_URL, slugToField } from "@/lib/config";
import { jobsByField } from "@/lib/public-jobs";
import { buildBreadcrumbJsonLd, JsonLd, seo } from "@/lib/seo";
import { BrowseSeoContent } from "@/components/BrowseSeoContent";

type Props = { params: Promise<{ field: string }> };

export async function generateMetadata({ params }: Props) {
  const { field: slug } = await params;
  const fieldName = slugToField(slug);
  if (!fieldName) notFound();
  const title = `${fieldName} Jobs in India`;
  const description = `Explore latest ${fieldName.toLowerCase()} jobs, internships, and remote openings across India. Compare salaries, required skills, and apply online free.`;
  return seo(`/browse/field/${slug}`, title, description, isSupabaseConfigured(), [
    `${fieldName} jobs`,
    `${fieldName} jobs in India`,
    `freshers ${fieldName} jobs`,
    `remote ${fieldName} jobs`,
    `${fieldName} hiring India`,
  ]);
}

export default async function FieldBrowsePage({ params }: Props) {
  const { field: slug } = await params;
  const fieldName = slugToField(slug);
  if (!fieldName) notFound();

  const jobs = await jobsByField(fieldName);
  const title = `${fieldName} Jobs in India`;

  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Jobs by Field", path: "/jobs" },
    { name: title, path: `/browse/field/${slug}` },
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
        key={`field-${slug}`}
        heading={title}
        initialJobs={jobs}
        initialKeyword={fieldName.split(" ")[0]}
      />
      <BrowseSeoContent
        title={title}
        contextLabel={fieldName}
        description={`Discover ${fieldName} careers across India for freshers, interns, and experienced professionals. ${title} include full-time, hybrid, contract, and remote opportunities posted directly by hiring teams and growing startups. Compare required skills, experience levels, salary bands, and apply directly with your saved profile.`}
      />
    </>
  );
}

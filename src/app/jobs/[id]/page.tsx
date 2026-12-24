import { getJob } from "@/lib/public-jobs";
import { isSupabaseConfigured, SITE_URL } from "@/lib/config";
import { JsonLd, seo } from "@/lib/seo";
import JobDetail from "./JobDetail";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const job = await getJob((await params).id);
  return seo("/jobs/" + job.id, job.title + " at " + job.company_name + " - " + job.location,
    [job.job_type, job.work_mode, job.description].join(" - ").replace(/\s+/g, " ").slice(0, 160),
    isSupabaseConfigured());
}

function paragraph(value: string) {
  return "<p>" + value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\n", "<br>") + "</p>";
}

export default async function JobPage({ params }: Props) {
  const job = await getJob((await params).id);
  const remote = job.work_mode === "Remote";
  const posting = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    url: new URL("/jobs/" + job.id, SITE_URL).href,
    title: job.title,
    description: [job.description, ...(job.responsibilities ?? []), ...(job.requirements ?? [])].map(paragraph).join(""),
    datePosted: job.created_at,
    hiringOrganization: { "@type": "Organization", name: job.company_name },
    employmentType: {
      "Full-time": "FULL_TIME", "Part-time": "PART_TIME", Internship: "INTERN",
      Freelance: "CONTRACTOR", Contract: "CONTRACTOR", "Walk-in": undefined,
    }[job.job_type],
    ...(remote ? {
      jobLocationType: "TELECOMMUTE",
      applicantLocationRequirements: { "@type": "Country", name: "India" },
    } : {
      jobLocation: { "@type": "Place", address: {
        "@type": "PostalAddress", addressLocality: job.location, addressCountry: "IN",
      } },
    }),
  };
  return <>
    {isSupabaseConfigured() && <JsonLd data={posting} />}
    <JobDetail key={job.id} job={job} />
  </>;
}

import { getJob } from "@/lib/public-jobs";
import { getStateLabel, isSupabaseConfigured, SITE_NAME, SITE_URL } from "@/lib/config";
import { buildBreadcrumbJsonLd, JsonLd, seo } from "@/lib/seo";
import JobDetail from "./JobDetail";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const job = await getJob((await params).id);
  const region = job.state ? getStateLabel(job.state) : job.location;
  const heading = `${job.title} at ${job.company_name} — ${job.location}`;
  const description = `${job.company_name} is hiring for ${job.title} (${job.job_type}, ${job.work_mode}) in ${job.location}. ${job.experience_min}-${job.experience_max} yrs experience. ${job.description}`
    .replace(/\s+/g, " ")
    .slice(0, 158);
  const keywords = [
    job.title,
    `${job.title} jobs`,
    `${job.title} jobs in ${job.location}`,
    `${job.company_name} careers`,
    `${job.company_name} jobs`,
    ...(job.field ? [`${job.field} jobs in ${region}`] : []),
    ...(job.skills || []).slice(0, 6),
    `${job.job_type} jobs India`,
  ];
  return seo("/jobs/" + job.id, heading, description, isSupabaseConfigured(), keywords);
}

function paragraph(value: string) {
  return (
    "<p>" +
    value
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll("\n", "<br>") +
    "</p>"
  );
}

export default async function JobPage({ params }: Props) {
  const job = await getJob((await params).id);
  const remote = job.work_mode === "Remote";
  const createdMs = new Date(job.created_at).getTime();
  const validThroughIso = job.expires_at
    ? new Date(job.expires_at).toISOString()
    : new Date(
        (Number.isNaN(createdMs) ? Date.now() : createdMs) + 60 * 24 * 60 * 60 * 1000
      ).toISOString();

  const walkinDetails =
    job.job_type === "Walk-in" && (job.walkin_date || job.walkin_time || job.walkin_venue)
      ? [
          `Walk-in Date: ${job.walkin_date || "Check listing"}`,
          `Time: ${job.walkin_time || "Check listing"}`,
          `Venue: ${job.walkin_venue || job.location}`,
        ]
      : [];

  const employmentType = {
    "Full-time": "FULL_TIME",
    "Part-time": "PART_TIME",
    Internship: "INTERN",
    Freelance: "CONTRACTOR",
    Contract: "CONTRACTOR",
    "Walk-in": "FULL_TIME",
  }[job.job_type];

  const posting: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    url: new URL("/jobs/" + job.id, SITE_URL).href,
    title: job.title,
    description: [
      job.description,
      ...(job.responsibilities ?? []),
      ...(job.requirements ?? []),
      ...walkinDetails,
    ]
      .filter(Boolean)
      .map(paragraph)
      .join(""),
    datePosted: job.created_at,
    validThrough: validThroughIso,
    directApply: true,
    identifier: {
      "@type": "PropertyValue",
      name: SITE_NAME,
      value: job.job_code || job.id,
    },
    hiringOrganization: {
      "@type": "Organization",
      name: job.company_name,
      sameAs: SITE_URL,
      logo: `${SITE_URL}/icon.png`,
    },
    employmentType,
    ...(job.skills && job.skills.length > 0
      ? { skills: job.skills.join(", ") }
      : {}),
    ...(job.experience_min > 0
      ? {
          experienceRequirements: {
            "@type": "OccupationalExperienceRequirements",
            monthsOfExperience: job.experience_min * 12,
          },
        }
      : {}),
    ...(job.salary_min || job.salary_max
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: job.currency || "INR",
            value: {
              "@type": "QuantitativeValue",
              ...(job.salary_min ? { minValue: job.salary_min } : {}),
              ...(job.salary_max ? { maxValue: job.salary_max } : {}),
              unitText: "YEAR",
            },
          },
        }
      : {}),
    ...(remote
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: "India" },
        }
      : {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              streetAddress: job.walkin_venue || undefined,
              addressLocality: job.location,
              addressRegion: job.state ? getStateLabel(job.state) : undefined,
              addressCountry: "IN",
            },
          },
        }),
  };

  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    {
      name: job.job_type === "Internship" ? "Internships" : job.job_type === "Walk-in" ? "Walk-in Interviews" : "Jobs",
      path:
        job.job_type === "Internship"
          ? "/browse/internship/all-openings"
          : job.job_type === "Walk-in"
          ? "/browse/walk-in/all-openings"
          : "/browse/jobs/all-openings",
    },
    { name: job.title, path: `/jobs/${job.id}` },
  ]);

  return (
    <>
      {isSupabaseConfigured() && <JsonLd data={posting} />}
      <JsonLd data={breadcrumbs} />
      <JobDetail key={job.id} job={job} />
    </>
  );
}

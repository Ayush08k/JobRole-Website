import { JobBoard } from "@/components/JobBoard";
import { firstJobs } from "@/lib/public-jobs";
import { SITE_NAME, SITE_URL, isSupabaseConfigured } from "@/lib/config";
import { JsonLd, seo } from "@/lib/seo";

export const metadata = seo(
  "/",
  "Jobs in India for Freshers & Experienced Professionals",
  "Search verified full-time jobs, work from home jobs, internships, and walk-in interviews across all 29 Indian states. Compare salaries and apply online free.",
  isSupabaseConfigured(),
  [
    "jobs in India",
    "freshers jobs",
    "work from home jobs India",
    "internships India",
    "walk-in interviews today",
    "IT jobs Bengaluru",
    "jobs in Delhi NCR",
    "remote jobs",
    "startup jobs India",
    "jobrole",
  ]
);

export default async function HomePage() {
  const jobs = await firstJobs();

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/jobs?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  const itemListSchema =
    jobs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Latest Job Openings in India",
          itemListElement: jobs.slice(0, 10).map((job, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            url: new URL(`/jobs/${job.id}`, SITE_URL).href,
            name: `${job.title} at ${job.company_name}`,
          })),
        }
      : null;

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `Is ${SITE_NAME} free for job seekers?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Yes, creating a profile, uploading your resume, saving jobs, and applying to openings on ${SITE_NAME} is completely free for job seekers across India.`,
        },
      },
      {
        "@type": "Question",
        name: `Can freshers and students find internships and walk-in jobs on ${SITE_NAME}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Yes, ${SITE_NAME} lists fresher jobs, paid internships, remote work-from-home openings, and verified walk-in interview drives across all 29 Indian states.`,
        },
      },
      {
        "@type": "Question",
        name: `How do recruiters post a job on ${SITE_NAME}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Recruiters can register a company account, complete their verified company details, and publish job, internship, or walk-in drive openings with custom screening questions.`,
        },
      },
    ],
  };

  return (
    <>
      <JsonLd data={websiteSchema} />
      {itemListSchema && <JsonLd data={itemListSchema} />}
      <JsonLd data={faqSchema} />
      <JobBoard initialJobs={jobs} />
    </>
  );
}

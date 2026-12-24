import { JobBoard } from "@/components/JobBoard";
import { firstJobs } from "@/lib/public-jobs";
import { SITE_NAME, SITE_URL, isSupabaseConfigured } from "@/lib/config";
import { JsonLd, seo } from "@/lib/seo";

export const metadata = seo("/", "Jobs in India for Freshers & Experienced Professionals",
  "Search full-time jobs, work from home jobs, internships and walk-in interviews across India. Filter by location and experience and apply online.", isSupabaseConfigured());

export default async function HomePage() {
  return <>
    <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL }} />
    <JobBoard initialJobs={await firstJobs()} />
  </>;
}

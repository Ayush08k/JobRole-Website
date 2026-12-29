import Link from "next/link";
import { fieldToSlug, SITE_NAME, SITE_DOMAIN, PARENT_DOMAIN } from "@/lib/config";

const TOP_STATES = [
  { label: "Jobs in Bengaluru", slug: "karnataka" },
  { label: "Jobs in Delhi NCR", slug: "delhi-ncr" },
  { label: "Jobs in Mumbai", slug: "maharashtra" },
  { label: "Jobs in Hyderabad", slug: "telangana" },
  { label: "Jobs in Chennai", slug: "tamil-nadu" },
  { label: "Jobs in Noida / UP", slug: "uttar-pradesh" },
  { label: "Jobs in Haryana", slug: "haryana" },
  { label: "Jobs in Gujarat", slug: "gujarat" },
  { label: "Work From Home Jobs", slug: "remote" },
];

const TOP_FIELDS = [
  "Software Engineering",
  "Frontend Development",
  "Full Stack Development",
  "Data Science & Analytics",
  "AI / Machine Learning",
  "Digital Marketing & SEO",
  "UI/UX Design",
  "Sales & Business Development",
  "Human Resources (HR)",
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Crawlable SEO directory columns (Naukri / Indeed style) */}
        <div className="grid gap-8 border-b border-slate-100 pb-8 text-left sm:grid-cols-3">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              Jobs by Location
            </h2>
            <ul className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-slate-600">
              {TOP_STATES.map((st) => (
                <li key={st.slug}>
                  <Link
                    href={`/browse/jobs/${st.slug}`}
                    className="transition hover:text-[#2557a7] hover:underline"
                  >
                    {st.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              Jobs by Category
            </h2>
            <ul className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-slate-600">
              {TOP_FIELDS.map((f) => (
                <li key={f}>
                  <Link
                    href={`/browse/field/${fieldToSlug(f)}`}
                    className="transition hover:text-[#2557a7] hover:underline"
                  >
                    {f} Jobs
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              Explore {SITE_NAME}
            </h2>
            <ul className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-slate-600">
              <li>
                <Link href="/browse/jobs/remote" className="hover:text-[#2557a7] hover:underline">
                  Work from home jobs
                </Link>
              </li>
              <li>
                <Link href="/browse/internship/all-openings" className="hover:text-[#2557a7] hover:underline">
                  Internships in India
                </Link>
              </li>
              <li>
                <Link href="/browse/walk-in/all-openings" className="hover:text-[#2557a7] hover:underline">
                  Walk-in interviews
                </Link>
              </li>
              <li>
                <Link href="/companies" className="hover:text-[#2557a7] hover:underline">
                  Companies hiring
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-[#2557a7] hover:underline">
                  Career advice &amp; resume tips
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#2557a7] hover:underline">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#2557a7] hover:underline">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center gap-3 pt-7 text-center">
          <Link href="/" className="inline-flex items-center">
            <img
              src="/jobrole-logo-horizontal.png"
              alt={`${SITE_NAME} Logo`}
              className="h-7 w-auto object-contain"
            />
          </Link>
          <nav aria-label="Legal" className="flex flex-wrap justify-center gap-4 text-xs font-medium text-slate-500">
            <Link href="/about" className="hover:text-slate-900">About</Link>
            <Link href="/contact" className="hover:text-slate-900">Contact</Link>
            <Link href="/privacy-policy" className="hover:text-slate-900">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-slate-900">Terms</Link>
          </nav>
          <p className="max-w-md text-xs text-slate-500">
            Find your next opportunity or hire top talent faster. Powered by{" "}
            <span className="font-semibold text-slate-700">{PARENT_DOMAIN}</span>.
          </p>
          <p className="text-xs text-slate-400">
            © 2026 {SITE_NAME} ({SITE_DOMAIN}). All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

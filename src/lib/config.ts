export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "Jobrole";
export const SITE_DOMAIN = "jobrole.freelanceayush.com";
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://jobrole.freelanceayush.com";
export const PARENT_DOMAIN = "freelanceayush.com";

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      key &&
      url.startsWith("http") &&
      !url.includes("your-project-ref") &&
      !key.includes("your-anon-public-key")
  );
}

export function formatSalary(
  min: number | null,
  max: number | null,
  currency = "INR"
): string {
  if (!min && !max) return "Not disclosed";
  const fmt = (val: number) => {
    if (currency === "INR") {
      if (val >= 100000) {
        const lakhs = val / 100000;
        return `₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(1)}L`;
      }
      return `₹${val.toLocaleString("en-IN")}`;
    }
    return `$${val.toLocaleString("en-US")}`;
  };
  if (min && max) return `${fmt(min)} - ${fmt(max)} / yr`;
  if (min) return `${fmt(min)}+ / yr`;
  return `Up to ${fmt(max!)} / yr`;
}

export function formatRelativeDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Recently";
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 30) return `${diffDays} days ago`;
  return `${Math.floor(diffDays / 30)}mo ago`;
}

export const POPULAR_CITIES = [
  "Bengaluru",
  "Hyderabad",
  "Mumbai",
  "Delhi NCR",
  "Pune",
  "Chennai",
  "Noida",
  "Gurugram",
  "Remote",
];

export const POPULAR_ROLES = [
  "Software Engineer",
  "Frontend Developer",
  "Full Stack Developer",
  "Data Analyst",
  "Product Manager",
  "UI/UX Designer",
  "React.js",
  "Node.js",
];

export const STATUS_STYLES: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  applied: {
    label: "Applied",
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  shortlisted: {
    label: "Shortlisted",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
  interview: {
    label: "Interview",
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
  },
  rejected: {
    label: "Not Selected",
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
  },
  hired: {
    label: "Hired",
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
  },
};

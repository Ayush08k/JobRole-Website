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

export const INDIAN_STATES = [
  { label: "All Openings", slug: "all-openings" },
  { label: "Andhra Pradesh", slug: "andhra-pradesh" },
  { label: "Arunachal Pradesh", slug: "arunachal-pradesh" },
  { label: "Assam", slug: "assam" },
  { label: "Bihar", slug: "bihar" },
  { label: "Chhattisgarh", slug: "chhattisgarh" },
  { label: "Delhi NCR", slug: "delhi-ncr" },
  { label: "Goa", slug: "goa" },
  { label: "Gujarat", slug: "gujarat" },
  { label: "Haryana", slug: "haryana" },
  { label: "Himachal Pradesh", slug: "himachal-pradesh" },
  { label: "Jharkhand", slug: "jharkhand" },
  { label: "Karnataka", slug: "karnataka" },
  { label: "Kerala", slug: "kerala" },
  { label: "Madhya Pradesh", slug: "madhya-pradesh" },
  { label: "Maharashtra", slug: "maharashtra" },
  { label: "Manipur", slug: "manipur" },
  { label: "Meghalaya", slug: "meghalaya" },
  { label: "Mizoram", slug: "mizoram" },
  { label: "Nagaland", slug: "nagaland" },
  { label: "Odisha", slug: "odisha" },
  { label: "Punjab", slug: "punjab" },
  { label: "Rajasthan", slug: "rajasthan" },
  { label: "Sikkim", slug: "sikkim" },
  { label: "Tamil Nadu", slug: "tamil-nadu" },
  { label: "Telangana", slug: "telangana" },
  { label: "Tripura", slug: "tripura" },
  { label: "Uttar Pradesh", slug: "uttar-pradesh" },
  { label: "Uttarakhand", slug: "uttarakhand" },
  { label: "West Bengal", slug: "west-bengal" },
  { label: "Remote", slug: "remote" },
];

export const STATE_CITY_MAP: Record<string, string[]> = {
  "andhra-pradesh": ["andhra pradesh", "visakhapatnam", "vizag", "vijayawada", "guntur", "tirupati"],
  "arunachal-pradesh": ["arunachal pradesh", "itanagar"],
  assam: ["assam", "guwahati", "silchar", "dibrugarh"],
  bihar: ["bihar", "patna", "gaya", "muzaffarpur", "bhagalpur"],
  chhattisgarh: ["chhattisgarh", "raipur", "bilaspur", "bhilai"],
  "delhi-ncr": ["delhi", "new delhi", "ncr", "noida", "gurugram", "gurgaon", "faridabad", "ghaziabad"],
  goa: ["goa", "panaji", "margao", "vasco"],
  gujarat: ["gujarat", "ahmedabad", "surat", "vadodara", "rajkot", "gandhinagar"],
  haryana: ["haryana", "gurugram", "gurgaon", "faridabad", "panipat", "ambala", "hisar"],
  "himachal-pradesh": ["himachal pradesh", "shimla", "dharamshala", "solan", "manali"],
  jharkhand: ["jharkhand", "ranchi", "jamshedpur", "dhanbad", "bokaro"],
  karnataka: ["karnataka", "bengaluru", "bangalore", "mysuru", "mysore", "mangaluru", "hubballi"],
  kerala: ["kerala", "kochi", "trivandrum", "thiruvananthapuram", "kozhikode", "thrissur"],
  "madhya-pradesh": ["madhya pradesh", "indore", "bhopal", "gwalior", "jabalpur", "ujjain"],
  maharashtra: ["maharashtra", "mumbai", "pune", "nagpur", "thane", "navi mumbai", "nashik"],
  manipur: ["manipur", "imphal"],
  meghalaya: ["meghalaya", "shillong"],
  mizoram: ["mizoram", "aizawl"],
  nagaland: ["nagaland", "kohima", "dimapur"],
  odisha: ["odisha", "bhubaneswar", "cuttack", "rourkela", "puri"],
  punjab: ["punjab", "chandigarh", "ludhiana", "amritsar", "jalandhar", "mohali", "patiala"],
  rajasthan: ["rajasthan", "jaipur", "udaipur", "jodhpur", "kota", "ajmer"],
  sikkim: ["sikkim", "gangtok"],
  "tamil-nadu": ["tamil nadu", "chennai", "coimbatore", "madurai", "trichy", "salem"],
  telangana: ["telangana", "hyderabad", "secunderabad", "warangal"],
  tripura: ["tripura", "agartala"],
  "uttar-pradesh": ["uttar pradesh", "noida", "lucknow", "kanpur", "agra", "varanasi", "prayagraj", "ghaziabad"],
  uttarakhand: ["uttarakhand", "dehradun", "haridwar", "roorkee", "haldwani"],
  "west-bengal": ["west bengal", "kolkata", "howrah", "siliguri", "durgapur"],
  remote: ["remote", "work from home", "wfh"],
};

export function getStateLabel(slug: string): string {
  return (
    INDIAN_STATES.find((s) => s.slug === slug)?.label ||
    slug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  );
}

export const JOB_FIELDS = [
  "Software Engineering",
  "Frontend Development",
  "Backend Development",
  "Full Stack Development",
  "Mobile App Development",
  "Data Science & Analytics",
  "AI / Machine Learning",
  "DevOps & Cloud",
  "Cybersecurity",
  "QA & Testing",
  "Product Management",
  "UI/UX Design",
  "Graphic Design & Creative",
  "Digital Marketing & SEO",
  "Sales & Business Development",
  "Human Resources (HR)",
  "Finance & Accounting",
  "Operations & Supply Chain",
  "Customer Support & BPO",
  "Content Writing & Media",
  "Core Engineering (Mech/Civil/EE)",
  "Education & Teaching",
  "Healthcare & Pharma",
  "Legal & Compliance",
  "Other",
];

export function fieldToSlug(field: string): string {
  return field
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function slugToField(slug: string): string | undefined {
  return JOB_FIELDS.find((f) => fieldToSlug(f) === slug);
}

export const EXPERIENCE_PRESETS = [
  { label: "Fresher (0-1 yr)", min: 0, max: 1 },
  { label: "1 - 3 yrs", min: 1, max: 3 },
  { label: "3 - 6 yrs", min: 3, max: 6 },
  { label: "6 - 10 yrs", min: 6, max: 10 },
  { label: "10+ yrs", min: 10, max: 20 },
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

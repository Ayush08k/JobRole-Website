export type UserRole = "seeker" | "recruiter";

export type WorkMode = "On-site" | "Hybrid" | "Remote";

export type JobType =
  | "Full-time"
  | "Part-time"
  | "Contract"
  | "Internship"
  | "Walk-in"
  | "Freelance";

export type ApplicationStatus =
  | "applied"
  | "shortlisted"
  | "interview"
  | "rejected"
  | "hired";

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  duration: string;
  description: string;
}

export interface CertificateItem {
  id: string;
  name: string;
  company: string;
  issue_date: string;
  description: string;
  drive_link: string;
}

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  email: string;
  phone?: string;
  email_verified?: boolean;
  email_verified_at?: string;
  location?: string;
  headline?: string;
  bio?: string;
  skills?: string[];
  interested_fields?: string[];
  work_status?: string;
  target_role?: string;
  highest_education?: string;
  experience_years?: number;
  experiences?: ExperienceItem[];
  certificates?: CertificateItem[];
  company_name?: string;
  company_website?: string;
  recruiter_designation?: string;
  company_size?: string;
  company_industry?: string;
  resume_url?: string;
  resume_filename?: string;
  is_admin?: boolean;
  is_verified_recruiter?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ScreeningAnswer {
  question: string;
  answer: string;
}

export interface Job {
  id: string;
  job_code: string;
  recruiter_id: string;
  title: string;
  company_name: string;
  field?: string;
  state?: string;
  location: string;
  work_mode: WorkMode;
  job_type: JobType;
  experience_min: number;
  experience_max: number;
  salary_min: number | null;
  salary_max: number | null;
  currency: string;
  skills: string[];
  description: string;
  responsibilities?: string[];
  requirements?: string[];
  openings: number;
  screening_questions?: string[];
  walkin_date?: string | null;
  walkin_time?: string | null;
  walkin_venue?: string | null;
  walkin_map_url?: string | null;
  expires_at?: string | null;
  is_featured?: boolean;
  is_verified_recruiter?: boolean;
  status: "open" | "closed";
  created_at: string;
  updated_at?: string;
  rating?: number;
  reviews_count?: number;
  applicants_count?: number;
}

export interface Application {
  id: string;
  job_id: string;
  seeker_id: string;
  resume_url: string;
  resume_filename?: string;
  cover_letter?: string;
  screening_answers?: ScreeningAnswer[];
  expected_salary?: number | null;
  notice_period?: string;
  status: ApplicationStatus;
  interview_at?: string | null;
  interview_mode?: string | null;
  interview_link?: string | null;
  recruiter_notes?: string | null;
  created_at: string;
  updated_at?: string;
  job?: Job;
  seeker?: Profile;
}

export interface JobAlert {
  id: string;
  seeker_id?: string | null;
  email: string;
  field: string;
  state: string;
  active: boolean;
  last_sent_at?: string | null;
  created_at: string;
}

export interface SavedJob {
  id: string;
  job_id: string;
  seeker_id: string;
  created_at: string;
}

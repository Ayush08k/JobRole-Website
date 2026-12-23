-- ============================================================
-- Jobrole (jobrole.freelanceayush.com) — Initial Seed Jobs SQL
-- Run this in Supabase SQL Editor AFTER running schema.sql
-- AND AFTER registering at least one Recruiter account.
-- Every job automatically receives a unique JOB-YYYY-XXXX ID.
-- ============================================================

do $$
declare
  v_recruiter_id uuid;
begin
  select id into v_recruiter_id
  from public.profiles
  where role = 'recruiter'
  order by created_at asc
  limit 1;

  if v_recruiter_id is null then
    raise exception 'No recruiter profile found. Please register a recruiter account first, then run seed.sql.';
  end if;

  insert into public.jobs (
    recruiter_id, title, company_name, location, work_mode, job_type,
    experience_min, experience_max, salary_min, salary_max, currency,
    skills, description, responsibilities, requirements, openings, is_featured, status
  ) values
  (
    v_recruiter_id,
    'Senior Frontend Engineer (React / Next.js)',
    'Razorpay',
    'Bengaluru',
    'Hybrid',
    'Full-time',
    3, 6, 1800000, 2800000, 'INR',
    array['React.js','Next.js','TypeScript','Tailwind CSS','Redux'],
    'Join the merchant experience team to build fast, reliable, and accessible payment dashboards used by millions of businesses across India.',
    array['Architect scalable React / Next.js web applications with TypeScript.','Optimize Core Web Vitals, bundle sizes, and rendering performance.','Partner with design teams to build accessible UI components.'],
    array['3+ years of experience with React, Next.js, and TypeScript.','Strong fundamentals in HTML, CSS, Tailwind CSS, and REST APIs.'],
    3, true, 'open'
  ),
  (
    v_recruiter_id,
    'Full Stack Developer (Next.js + Supabase)',
    'FreelanceAyush Tech Labs',
    'Remote',
    'Remote',
    'Full-time',
    1, 4, 800000, 1500000, 'INR',
    array['Next.js','Supabase','PostgreSQL','Node.js','TypeScript'],
    'Build modern SaaS products and client web platforms under the freelanceayush.com ecosystem.',
    array['Build full-stack features using Next.js App Router and Supabase.','Design clean PostgreSQL schemas and Row-Level Security policies.'],
    array['1-4 years shipping full-stack web applications.','Hands-on experience with React, SQL databases, and REST APIs.'],
    2, true, 'open'
  ),
  (
    v_recruiter_id,
    'Backend Software Engineer - Java / Spring Boot',
    'Flipkart',
    'Bengaluru',
    'Hybrid',
    'Full-time',
    2, 5, 1600000, 2600000, 'INR',
    array['Java','Spring Boot','Microservices','Kafka','MySQL'],
    'Design and operate high-throughput distributed services powering nationwide supply chain and order fulfillment.',
    array['Build low-latency microservices in Java and Spring Boot.','Handle high-volume event streams with Kafka and Redis.'],
    array['2+ years of backend engineering in Java or Go.','Strong data structures, algorithms, and system design basics.'],
    5, false, 'open'
  ),
  (
    v_recruiter_id,
    'Data Analyst - SQL, Python & Power BI',
    'Swiggy',
    'Hyderabad',
    'On-site',
    'Full-time',
    1, 3, 750000, 1200000, 'INR',
    array['SQL','Python','Power BI','Excel'],
    'Uncover actionable insights from millions of daily orders with growth and city operations teams.',
    array['Write optimized SQL queries and build automated Power BI dashboards.','Run cohort analyses and A/B test evaluations.'],
    array['1-3 years in analytics or business intelligence.','Proficiency in SQL, Excel, and Power BI / Tableau.'],
    2, false, 'open'
  ),
  (
    v_recruiter_id,
    'UI/UX Product Designer',
    'CRED',
    'Mumbai',
    'Hybrid',
    'Full-time',
    2, 5, 1400000, 2200000, 'INR',
    array['Figma','Prototyping','Design Systems','User Research'],
    'Craft high-trust, refined mobile and web interfaces that delight millions of members across India.',
    array['Own end-to-end UX flows from wireframes to Figma specs.','Maintain and evolve the cross-platform design system.'],
    array['Strong portfolio demonstrating visual craft and product thinking.','2+ years designing consumer web or mobile apps.'],
    1, false, 'open'
  ),
  (
    v_recruiter_id,
    'Frontend Developer Intern (React)',
    'Zoho',
    'Chennai',
    'On-site',
    'Internship',
    0, 1, 300000, 480000, 'INR',
    array['HTML','CSS','JavaScript','React.js','Git'],
    'A 6-month hands-on internship working on customer-facing productivity software with a path to full-time.',
    array['Build reusable UI widgets and fix frontend bugs.','Learn production coding standards and Git workflows.'],
    array['Final-year student or recent graduate in CS/IT.','Solid foundation in JavaScript, HTML, CSS, and React.'],
    8, false, 'open'
  ),
  (
    v_recruiter_id,
    'Walk-in Drive: Technical Support & Operations Associate',
    'Infosys BPM',
    'Noida, Delhi NCR',
    'On-site',
    'Walk-in',
    0, 2, 320000, 500000, 'INR',
    array['Communication','Troubleshooting','Excel','Customer Support'],
    'Open walk-in interview drive this week at our Noida Sector 62 campus. Bring 2 copies of your updated resume and a valid ID.',
    array['Handle technical queries and troubleshoot client workflows.','Document resolutions accurately in the ticketing system.'],
    array['Any graduate with strong communication skills.','Comfortable working from the Noida office.'],
    15, false, 'open'
  ),
  (
    v_recruiter_id,
    'Walk-in Interview: Sales & Business Development Executive',
    'HDFC Life',
    'Mumbai, Maharashtra',
    'On-site',
    'Walk-in',
    0, 3, 360000, 650000, 'INR',
    array['Sales','Client Relations','Negotiation','CRM'],
    'Direct walk-in interviews for energetic sales executives in Mumbai. Immediate offer letters for shortlisted candidates.',
    array['Build and manage client relationships across Mumbai.','Meet monthly acquisition and advisory targets.'],
    array['Graduate in any stream.','0-3 years in B2C or financial services sales.'],
    10, false, 'open'
  );
end $$;

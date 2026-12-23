import { redirect } from "next/navigation";

export default function RecruiterLoginRedirect() {
  redirect("/login?mode=login&role=recruiter");
}

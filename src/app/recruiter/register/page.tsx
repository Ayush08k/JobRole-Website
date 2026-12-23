import { redirect } from "next/navigation";

export default function RecruiterRegisterRedirect() {
  redirect("/login?mode=register&role=recruiter");
}

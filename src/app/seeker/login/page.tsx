import { redirect } from "next/navigation";

export default function SeekerLoginRedirect() {
  redirect("/login?mode=login&role=seeker");
}

import { redirect } from "next/navigation";

export default function SeekerRegisterRedirect() {
  redirect("/login?mode=register&role=seeker");
}

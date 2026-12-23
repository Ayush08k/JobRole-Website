import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { JobBoard } from "@/components/JobBoard";

export default async function BrowseCategoryStatePage({
  params,
}: {
  params: Promise<{ category: string; state: string }>;
}) {
  const { category, state } = await params;

  const validCategory: "jobs" | "internship" | "walk-in" =
    category === "internship"
      ? "internship"
      : category === "walk-in"
      ? "walk-in"
      : "jobs";

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#2557a7]" />
        </div>
      }
    >
      <JobBoard
        initialCategory={validCategory}
        initialStateSlug={state || "all-openings"}
      />
    </Suspense>
  );
}

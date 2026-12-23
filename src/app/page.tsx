import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { JobBoard } from "@/components/JobBoard";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#2557a7]" />
        </div>
      }
    >
      <JobBoard />
    </Suspense>
  );
}

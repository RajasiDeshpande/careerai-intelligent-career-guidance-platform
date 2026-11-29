"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Database, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DatabaseUnavailable() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <section aria-labelledby="database-unavailable" className="rounded-3xl border bg-card p-6 sm:p-10">
      <div className="career-icon">
        <Database aria-hidden="true" />
      </div>
      <h1 id="database-unavailable" className="mt-4 text-2xl font-bold">
        Industry Insights is temporarily unavailable
      </h1>
      <p className="mt-2 max-w-lg text-muted-foreground">
        CareerAI couldn’t connect to the database. Try again in a moment.
      </p>
      <Button
        type="button"
        className="mt-5"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        <RefreshCw aria-hidden="true" className={pending ? "motion-safe:animate-spin" : undefined} />
        {pending ? "Trying again…" : "Try again"}
      </Button>
    </section>
  );
}

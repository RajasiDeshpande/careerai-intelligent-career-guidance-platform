import { Loader2 } from "lucide-react";

export default function RouteLoadingSkeleton({
  label = "Loading module…",
  subtitle = "Preparing your workspace and syncing career data.",
}) {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-card/70 p-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>{label}</span>
          </div>
          <div className="h-8 w-64 animate-pulse rounded-lg bg-muted sm:w-80" />
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="h-10 w-36 animate-pulse rounded-lg bg-muted" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="space-y-3 rounded-xl border border-border/70 bg-card/60 p-5">
            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
            <div className="h-7 w-20 animate-pulse rounded bg-muted/80" />
            <div className="h-3 w-32 animate-pulse rounded bg-muted/60" />
          </div>
        ))}
      </div>

      <div className="space-y-4 rounded-2xl border border-border/70 bg-card/60 p-6">
        <div className="h-5 w-48 animate-pulse rounded bg-muted" />
        <div className="h-56 w-full animate-pulse rounded-xl bg-muted/70" />
      </div>
    </div>
  );
}


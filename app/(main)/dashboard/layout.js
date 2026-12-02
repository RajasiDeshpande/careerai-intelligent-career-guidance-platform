import { Suspense } from "react";
import RouteLoadingSkeleton from "@/components/route-loading-skeleton";

export default function Layout({ children }) {
  return (
    <Suspense
      fallback={
        <RouteLoadingSkeleton
          label="Loading Industry Insights…"
          subtitle="Fetching live market outlook, salary benchmarks, and skill demand."
        />
      }
    >
      {children}
    </Suspense>
  );
}

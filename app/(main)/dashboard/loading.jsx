import RouteLoadingSkeleton from "@/components/route-loading-skeleton";

export default function DashboardLoading() {
  return (
    <RouteLoadingSkeleton
      label="Loading Industry Insights…"
      subtitle="Fetching live market outlook, salary benchmarks, and skill demand."
    />
  );
}


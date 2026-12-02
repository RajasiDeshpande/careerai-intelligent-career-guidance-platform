import RouteLoadingSkeleton from "@/components/route-loading-skeleton";

export default function InterviewLoading() {
  return (
    <RouteLoadingSkeleton
      label="Loading Interview Preparation…"
      subtitle="Loading placement modules, performance trends, and past sessions."
    />
  );
}


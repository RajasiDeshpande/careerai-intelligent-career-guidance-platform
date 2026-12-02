import RouteLoadingSkeleton from "@/components/route-loading-skeleton";

export default function CoverLetterLoading() {
  return (
    <RouteLoadingSkeleton
      label="Loading Cover Letters…"
      subtitle="Retrieving your saved letters and generator workspace."
    />
  );
}


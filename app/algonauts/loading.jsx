import RouteLoadingSkeleton from "@/components/route-loading-skeleton";

export default function AlgoNautsLoading() {
  return (
    <div className="career-shell pb-16 pt-24 sm:pt-28">
      <RouteLoadingSkeleton
        label="Loading Team AlgoNauts…"
        subtitle="Opening CareerAI creators showcase."
      />
    </div>
  );
}


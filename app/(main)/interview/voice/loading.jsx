import RouteLoadingSkeleton from "@/components/route-loading-skeleton";

export default function VoiceInterviewLoading() {
  return (
    <RouteLoadingSkeleton
      label="Loading Live AI Voice Interview…"
      subtitle="Syncing your interview profile and upcoming scheduled sessions."
    />
  );
}


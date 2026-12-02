import { Suspense } from "react";
import RouteLoadingSkeleton from "@/components/route-loading-skeleton";

export default function Layout({ children }) {
  return (
    <div className="px-5">
      <Suspense
        fallback={
          <RouteLoadingSkeleton
            label="Loading Interview Studio…"
            subtitle="Preparing placement modules, analytics, and live interview tools."
          />
        }
      >
        {children}
      </Suspense>
    </div>
  );
}

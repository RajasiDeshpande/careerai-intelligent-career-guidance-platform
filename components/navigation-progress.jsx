"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

const ROUTE_LABELS = [
  ["/interview/voice", "Live AI Voice Interview"],
  ["/interview/mock", "Technical Quiz"],
  ["/interview", "Interview Preparation"],
  ["/ai-cover-letter/new", "Cover Letter Generator"],
  ["/ai-cover-letter", "Cover Letters"],
  ["/resume", "Resume Builder"],
  ["/dashboard/profile", "Profile Editor"],
  ["/dashboard", "Industry Insights"],
  ["/onboarding", "Onboarding"],
  ["/algonauts", "Team AlgoNauts"],
];

function resolveRouteLabel(pathname) {
  for (const [prefix, label] of ROUTE_LABELS) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return label;
    }
  }
  return "module";
}

export default function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navState, setNavState] = useState({ active: false, label: "" });
  const [showBadge, setShowBadge] = useState(false);
  const timeoutRef = useRef(null);
  const badgeTimerRef = useRef(null);
  const currentRouteKey = `${pathname}?${searchParams?.toString() || ""}`;

  // Clear loading state whenever the active route commits
  useEffect(() => {
    clearTimeout(timeoutRef.current);
    clearTimeout(badgeTimerRef.current);
    setNavState({ active: false, label: "" });
    setShowBadge(false);
  }, [currentRouteKey]);

  useEffect(() => {
    const startProgress = (label) => {
      clearTimeout(timeoutRef.current);
      clearTimeout(badgeTimerRef.current);
      setNavState({ active: true, label });
      badgeTimerRef.current = setTimeout(() => setShowBadge(true), 120);
      timeoutRef.current = setTimeout(() => {
        setNavState({ active: false, label: "" });
        setShowBadge(false);
      }, 15000);
    };

    const handleClick = (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = event.target?.closest?.("a[href]");
      if (!anchor) return;
      if (anchor.hasAttribute("download")) return;
      const target = anchor.getAttribute("target");
      if (target && target !== "_self") return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;

      let parsed;
      try {
        parsed = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (parsed.origin !== window.location.origin) return;
      if (parsed.pathname === pathname && parsed.search === window.location.search) return;

      const label = anchor.dataset.navLabel || resolveRouteLabel(parsed.pathname);
      startProgress(label);
    };

    const handlePopState = () => {
      startProgress(resolveRouteLabel(window.location.pathname));
    };

    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", handlePopState);
    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", handlePopState);
      clearTimeout(timeoutRef.current);
      clearTimeout(badgeTimerRef.current);
    };
  }, [pathname]);

  if (!navState.active) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden bg-primary/20"
      >
        <div className="career-progress-sweep h-full w-2/3 rounded-full bg-gradient-to-r from-sky-400 via-primary to-cyan-300 shadow-[0_0_12px_hsl(var(--primary)/0.75)]" />
      </div>

      {showBadge && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-5 right-5 z-[90] flex items-center gap-2 rounded-full border border-primary/35 bg-card/95 px-3.5 py-2 text-xs font-medium text-foreground shadow-xl backdrop-blur-md"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
          <span>Opening {navState.label}…</span>
        </div>
      )}
    </>
  );
}


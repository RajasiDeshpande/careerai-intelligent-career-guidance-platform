"use client";

import { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  FileText,
  GraduationCap,
  Mic,
  PenBox,
  StarsIcon,
} from "lucide-react";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const GROWTH_TOOLS = [
  { href: "/resume", label: "Build Resume", navLabel: "Resume Builder", icon: FileText },
  { href: "/ai-cover-letter", label: "Cover Letter", navLabel: "Cover Letters", icon: PenBox },
  { href: "/interview", label: "Interview Prep", navLabel: "Interview Preparation", icon: GraduationCap },
  { href: "/interview/voice", label: "Live AI Interview", navLabel: "Live AI Voice Interview", icon: Mic },
];

export default function GrowthToolsMenu() {
  const router = useRouter();
  const prefetchedRef = useRef(false);

  const warmToolRoutes = () => {
    if (prefetchedRef.current) return;
    prefetchedRef.current = true;
    for (const tool of GROWTH_TOOLS) {
      router.prefetch(tool.href);
    }
  };

  return (
    <DropdownMenu onOpenChange={(open) => open && warmToolRoutes()}>
      <DropdownMenuTrigger asChild>
        <Button
          className="h-10 gap-2"
          onMouseEnter={warmToolRoutes}
          onFocus={warmToolRoutes}
        >
          <StarsIcon className="h-4 w-4" />
          <span className="max-md:sr-only">Growth Tools</span>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-52 rounded-xl p-1.5">
        {GROWTH_TOOLS.map(({ href, label, navLabel, icon: Icon }) => (
          <DropdownMenuItem key={href} asChild>
            <Link href={href} data-nav-label={navLabel} className="h-10 gap-2">
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}


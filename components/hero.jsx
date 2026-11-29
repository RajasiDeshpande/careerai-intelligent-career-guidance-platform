import InterviewPreview from "./interview-preview";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HeroSection() {
  return (
    <section className="career-hero">
      <div className="career-shell grid items-center gap-12 lg:grid-cols-[0.87fr_1.13fr] lg:gap-10">
        <div className="career-enter">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium text-primary">
            <Sparkles aria-hidden="true" className="size-4" />
            AI career coach
          </p>
          <h1 className="mt-6 text-balance text-5xl font-extrabold leading-[0.99] tracking-[-0.065em] sm:text-6xl xl:text-7xl">
            Make your next <span className="text-primary">career move.</span>
          </h1>
          <p className="mt-6 max-w-md text-pretty text-lg leading-relaxed text-muted-foreground">
            Explore your industry, build stronger applications, and practice for
            interviews with guidance tailored to your role.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 px-6">
              <Link href="/dashboard">Get started</Link>
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              className="h-12 px-6"
              aria-describedby="demo-status"
              disabled
            >
              Watch Demo
            </Button>
          </div>
          <p id="demo-status" className="mt-2 text-sm text-muted-foreground">
            Demo coming soon
          </p>
        </div>
        <InterviewPreview />
      </div>
    </section>
  );
}

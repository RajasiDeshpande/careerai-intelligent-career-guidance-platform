import Link from "next/link";
import { Activity, ChartNoAxesCombined, Cpu, PencilLine, Radar } from "lucide-react";
import { Button } from "@/components/ui/button";
import styles from "./dashboard-hero.module.css";

export default function DashboardHero({ industry, specialization }) {
  return (
    <section className={`${styles.hero} relative isolate overflow-hidden rounded-3xl border p-5 sm:p-8 lg:p-10`}>
      <div className="relative z-10 max-w-xl md:w-[59%]">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-blue-300">
          <Activity aria-hidden="true" className="size-4" />
          <span>{industry}</span>
          {specialization && (
            <>
              <span aria-hidden="true" className="text-blue-300/50">/</span>
              <span>{specialization}</span>
            </>
          )}
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Industry Insights</h1>
        <p className="mt-3 max-w-sm text-pretty leading-relaxed text-muted-foreground">
          Explore market demand, compare salaries by role, and see which skills are worth building next.
        </p>
        <Button asChild variant="outline" className="mt-6 h-10 border-blue-400/40 bg-card text-blue-100">
          <Link href="/dashboard/profile">
            <PencilLine aria-hidden="true" />
            Edit profile
          </Link>
        </Button>
      </div>
      <div aria-hidden="true" className={styles.visual}>
        <div className={styles.orbit} />
        <div className={styles.core}>
          <Radar className="size-14 stroke-[1.25]" />
        </div>
        <div className={`${styles.tile} ${styles.chart}`}><ChartNoAxesCombined className="size-5" /></div>
        <div className={`${styles.tile} ${styles.chip}`}><Cpu className="size-5" /></div>
      </div>
    </section>
  );
}

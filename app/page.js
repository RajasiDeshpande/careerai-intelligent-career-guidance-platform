import Link from "next/link";
import Image from "next/image";
import { Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import HeroSection from "@/components/hero";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { features } from "@/data/features";
import { testimonial } from "@/data/testimonial";
import { faqs } from "@/data/faqs";
import { howItWorks } from "@/data/howItWorks";

const stats = [
  ["50+", "Industries covered"],
  ["1,000+", "Interview questions"],
  ["95%", "Success rate"],
  ["24/7", "AI support"],
];

export default function LandingPage() {
  return (
    <>
      <HeroSection />

      <div className="border-y border-border bg-card">
        <dl className="career-shell grid grid-cols-2 gap-y-6 py-7 md:grid-cols-4">
          {stats.map(([value, label]) => (
            <div key={label} className="text-center odd:border-r md:border-r md:last:border-r-0">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-2xl font-bold tracking-tight text-primary sm:text-3xl">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section id="features" className="career-shell career-section scroll-mt-20">
        <h2 className="career-heading">Tools for every step of your job search</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <Card key={feature.title} className="career-lift p-6">
              <div aria-hidden="true" className="career-icon">{feature.icon}</div>
              <h3 className="mt-5 text-lg font-semibold tracking-tight">{feature.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{feature.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-muted/50">
        <div className="career-shell career-section">
          <h2 className="career-heading">How it works</h2>
          <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {howItWorks.map((step, index) => (
              <li key={step.title} className="relative border-t border-border pt-5">
                <div className="flex items-center justify-between">
                  <div aria-hidden="true" className="career-icon">{step.icon}</div>
                  <span className="text-sm font-semibold text-primary">Step {index + 1}</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold">
                  {step.href ? (
                    <Link
                      href={step.href}
                      prefetch={false}
                      className="text-primary underline-offset-4 after:absolute after:inset-0 hover:underline focus-visible:underline"
                    >
                      {step.title}
                    </Link>
                  ) : (
                    step.title
                  )}
                </h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="career-shell career-section">
        <h2 className="career-heading">What our users say</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {testimonial.map((story) => (
            <Card key={story.author} className="flex flex-col gap-5 p-6">
              <Quote aria-hidden="true" className="size-5 text-primary" />
              <blockquote className="flex-1 leading-relaxed text-muted-foreground">{story.quote}</blockquote>
              <div className="flex items-center gap-3 border-t border-border pt-4">
                <Image width={40} height={40} src={story.image} alt="" className="size-10 shrink-0 rounded-full object-cover" />
                <div>
                  <p className="font-semibold">{story.author}</p>
                  <p className="text-sm text-muted-foreground">{story.role} · {story.company}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-muted/50">
        <div className="career-shell career-section grid gap-8 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
          <h2 className="career-heading">Frequently asked questions</h2>
          <Accordion type="single" collapsible className="rounded-2xl border border-border bg-card px-5 sm:px-6">
            {faqs.map((faq, index) => (
              <AccordionItem key={faq.question} value={`item-${index}`} className="last:border-b-0">
                <AccordionTrigger className="gap-3 text-left text-base">{faq.question}</AccordionTrigger>
                <AccordionContent className="text-base leading-relaxed text-muted-foreground">{faq.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="career-shell py-10 sm:py-16">
        <div className="career-cta flex flex-col items-start gap-6 rounded-2xl border border-border p-6 sm:p-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="career-heading">Ready for your next career move?</h2>
            <p className="mt-3 text-muted-foreground">Get guidance tailored to your industry and goals.</p>
          </div>
          <Button asChild size="lg" className="h-12 shrink-0">
            <Link href="/dashboard">Get started</Link>
          </Button>
        </div>
      </section>
    </>
  );
}

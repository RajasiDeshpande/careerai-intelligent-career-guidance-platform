import Link from "next/link";
import { ClipboardCheck, Mic, ArrowRight } from "lucide-react";
import { getPlacementDashboardData } from "@/actions/placement";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import StatsCards from "./_components/stats-cards";
import PerformanceChart from "./_components/performace-chart";
import QuizList from "./_components/quiz-list";
import VoiceHistoryList from "./_components/voice-history-list";
import PlacementHub from "./_components/placement-hub";

export default async function InterviewPrepPage() {
  const dashboardData = await getPlacementDashboardData();
  const assessments = dashboardData.legacyTechnicalAssessments;
  const voiceSessions = dashboardData.voiceSessions;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-5xl font-bold gradient-title sm:text-6xl">
            Interview Preparation
          </h1>
          <p className="mt-2 text-muted-foreground">
            Master Aptitude, Technical, Coding, Verbal Ability, and Live AI Voice Interviews.
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="career-lift border-border/80">
          <CardHeader>
            <div className="career-icon mb-2">
              <ClipboardCheck aria-hidden="true" />
            </div>
            <CardTitle className="text-2xl">Technical Quiz</CardTitle>
            <CardDescription>
              10-question adaptive multiple-choice assessment with instant explanations and score tracking.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full justify-between">
              <Link href="/interview/mock">
                Start Technical Quiz
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="career-lift border-primary/40 bg-gradient-to-br from-card to-primary/5">
          <CardHeader>
            <div className="career-icon mb-2">
              <Mic aria-hidden="true" />
            </div>
            <CardTitle className="text-2xl">Live AI Voice Interview</CardTitle>
            <CardDescription>
              Real-time conversational voice interview or schedule an upcoming AI interview session.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full justify-between">
              <Link href="/interview/voice">
                Launch or Schedule Voice Interview
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <PlacementHub data={dashboardData} />

      <div className="space-y-6">
        <StatsCards assessments={assessments} />
        <PerformanceChart assessments={assessments} />
        <QuizList assessments={assessments} />
        <VoiceHistoryList sessions={voiceSessions} />
      </div>
    </div>
  );
}

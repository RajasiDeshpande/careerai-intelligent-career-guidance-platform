"use client";

import { AlertTriangle, CheckCircle2, MessageSquare, Sparkles, Target, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default function VoiceReport({ report, sessionMeta, latencyMetrics }) {
  if (!report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Evaluation Report Unavailable</CardTitle>
          <CardDescription>
            This session ended before a structured evaluation report could be generated.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const isIncomplete = report.assessmentStatus === "incomplete";

  return (
    <div className="space-y-6">
      {isIncomplete && (
        <div className="flex items-start gap-3 rounded-xl border border-yellow-500/40 bg-yellow-500/10 p-4 text-sm text-yellow-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-400" />
          <div>
            <p className="font-semibold">Incomplete Assessment</p>
            <p className="text-yellow-200/80">
              {report.insufficientEvidenceReason ||
                "Insufficient candidate responses were recorded to produce a complete score."}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Overall Score</CardDescription>
            <CardTitle className="text-3xl font-bold">
              {report.overallScore != null ? `${report.overallScore.toFixed(1)}%` : "N/A"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.overallScore != null && <Progress value={report.overallScore} />}
            {sessionMeta && (
              <p className="mt-2 text-xs text-muted-foreground">
                {sessionMeta.role} · {sessionMeta.interviewType} ({sessionMeta.difficulty})
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Technical Performance</CardDescription>
            <CardTitle className="text-3xl font-bold">
              {report.technicalPerformance?.score != null
                ? `${report.technicalPerformance.score.toFixed(1)}%`
                : "N/A"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{report.technicalPerformance?.summary}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Communication Performance</CardDescription>
            <CardTitle className="text-3xl font-bold">
              {report.communicationPerformance?.score != null
                ? `${report.communicationPerformance.score.toFixed(1)}%`
                : "N/A"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{report.communicationPerformance?.summary}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.strengths?.length ? (
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
                {report.strengths.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No strengths recorded.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="h-5 w-5 text-amber-400" />
              Areas to Improve
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.weaknesses?.length ? (
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
                {report.weaknesses.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No specific weaknesses recorded.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {report.questionEvaluations?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <MessageSquare className="h-5 w-5 text-primary" />
              Question-by-Question Evaluation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {report.questionEvaluations.map((q, idx) => (
              <div key={idx} className="space-y-2 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-medium">
                    Q{idx + 1}. {q.question}
                  </p>
                  <div className="flex gap-2">
                    <Badge variant="outline">{q.relevance}</Badge>
                    <Badge variant="secondary">{q.verdict}</Badge>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Answer Summary:</span>{" "}
                  {q.candidateAnswerSummary}
                </p>
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Feedback:</span> {q.feedback}
                </p>
                {q.suggestedImprovedAnswer && (
                  <p className="rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Suggested Improved Answer:</span>{" "}
                    {q.suggestedImprovedAnswer}
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-primary" />
              Recommended Topics
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {report.recommendedPreparationTopics?.length ? (
              report.recommendedPreparationTopics.map((topic, idx) => (
                <Badge key={idx} variant="secondary">
                  {topic}
                </Badge>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No specific topics flagged.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              Next Steps
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.improvementSuggestions?.length ? (
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
                {report.improvementSuggestions.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Keep practicing with mock interviews.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {latencyMetrics?.samples > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Measured Pipeline Latency ({latencyMetrics.samples} turns)</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
            <div>
              <p className="text-xs text-muted-foreground">Median Total</p>
              <p className="font-semibold">{latencyMetrics.medianTotalMs ?? "—"} ms</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">P95 Total</p>
              <p className="font-semibold">{latencyMetrics.p95TotalMs ?? "—"} ms</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Median STT</p>
              <p className="font-semibold">{latencyMetrics.medianSttMs ?? "—"} ms</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Median Groq</p>
              <p className="font-semibold">{latencyMetrics.medianGroqMs ?? "—"} ms</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Median TTS</p>
              <p className="font-semibold">{latencyMetrics.medianTtsMs ?? "—"} ms</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}


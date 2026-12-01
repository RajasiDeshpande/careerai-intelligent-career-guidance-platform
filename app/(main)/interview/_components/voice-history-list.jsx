import Link from "next/link";
import { format } from "date-fns";
import { Mic, Clock, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function VoiceHistoryList({ sessions }) {
  const completed = sessions.filter((s) => s.status === "COMPLETED");
  const incomplete = sessions.filter((s) => s.status !== "COMPLETED");

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <CardTitle className="gradient-title text-3xl md:text-4xl">
              Live AI Voice Interviews
            </CardTitle>
            <CardDescription>
              Review completed voice interview reports and incomplete sessions
            </CardDescription>
          </div>
          <Button asChild>
            <Link href="/interview/voice" className="gap-2">
              <Mic className="h-4 w-4" />
              Start Voice Interview
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No voice interviews yet. Start a live conversational AI interview to get detailed feedback.
          </p>
        ) : (
          <>
            {completed.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Completed Assessments ({completed.length})
                </h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {completed.map((session) => (
                    <Link
                      key={session.id}
                      href={`/interview/voice/${session.id}`}
                      className="block rounded-xl border border-border bg-card/60 p-4 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{session.role}</p>
                          <p className="text-xs text-muted-foreground">
                            {session.interviewType} · {session.difficulty} · {session.experienceLevel}
                          </p>
                        </div>
                        <Badge variant="secondary">
                          {session.overallScore != null ? `${session.overallScore.toFixed(1)}%` : "Scored"}
                        </Badge>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {Math.max(1, Math.round((session.durationSeconds || 0) / 60))} min
                        </span>
                        <span className="inline-flex items-center gap-1 text-primary">
                          View Report <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {incomplete.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Incomplete / Interrupted Sessions ({incomplete.length})
                </h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {incomplete.map((session) => (
                    <Link
                      key={session.id}
                      href={`/interview/voice/${session.id}`}
                      className="block rounded-xl border border-border/70 bg-muted/20 p-4 transition-colors hover:bg-muted/40"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{session.role}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(session.createdAt), "MMM dd, yyyy HH:mm")}
                          </p>
                        </div>
                        <Badge variant="outline">{session.status}</Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}


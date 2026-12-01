import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getVoiceInterviewById } from "@/actions/voice-interview";
import VoiceReport from "../_components/voice-report";

export default async function VoiceInterviewDetailPage({ params }) {
  const { id } = await params;
  const session = await getVoiceInterviewById(id);

  if (!session) {
    notFound();
  }

  return (
    <div className="container mx-auto space-y-6 py-4">
      <Button asChild variant="link" className="w-fit gap-2 pl-0">
        <Link href="/interview">
          <ArrowLeft className="h-4 w-4" />
          Back to Interview Preparation
        </Link>
      </Button>

      <div>
        <h1 className="text-4xl font-bold gradient-title">
          {session.role} — Voice Interview Report
        </h1>
        <p className="text-sm text-muted-foreground">
          {session.interviewType} · {session.difficulty} · {session.experienceLevel} · Status: {session.status}
        </p>
      </div>

      <VoiceReport
        report={session.report}
        sessionMeta={session}
        latencyMetrics={session.latencyMetrics}
      />

      {session.transcript?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Conversation Transcript</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {session.transcript.map((entry, idx) => (
              <div
                key={entry.id || idx}
                className={`rounded-xl p-3 text-sm ${
                  entry.speaker === "ai"
                    ? "border border-primary/20 bg-primary/5"
                    : "border border-border bg-muted/40"
                }`}
              >
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {entry.speaker === "ai" ? "Interviewer" : "You"}
                </p>
                <p>{entry.text}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}


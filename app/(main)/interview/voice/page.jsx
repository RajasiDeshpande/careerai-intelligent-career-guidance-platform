import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getVoiceInterviewContext } from "@/actions/voice-interview";
import { getScheduledInterviews } from "@/actions/schedule";
import VoicePortal from "./_components/voice-portal";

export const metadata = {
  title: "Live AI Voice Interview | CareerAI",
};

export default async function VoiceInterviewPage() {
  const [profileContext, scheduledData] = await Promise.all([
    getVoiceInterviewContext().catch(() => ({
      industry: "",
      skills: [],
      experience: null,
      hasResume: false,
    })),
    getScheduledInterviews().catch(() => ({
      upcoming: [],
      history: [],
      reminders: [],
    })),
  ]);

  return (
    <div className="container mx-auto space-y-6 py-4">
      <div className="flex flex-col space-y-2">
        <Button asChild variant="link" className="w-fit gap-2 pl-0">
          <Link href="/interview">
            <ArrowLeft className="h-4 w-4" />
            Back to Interview Preparation
          </Link>
        </Button>

        <div>
          <h1 className="text-4xl font-bold gradient-title sm:text-5xl">
            Live AI Voice Interview
          </h1>
          <p className="text-muted-foreground">
            Start a real-time conversational interview immediately or schedule an upcoming session.
          </p>
        </div>
      </div>

      <VoicePortal profileContext={profileContext} scheduledData={scheduledData} />
    </div>
  );
}

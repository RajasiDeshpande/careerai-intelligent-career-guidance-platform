"use client";

import { useState } from "react";
import { Calendar, Mic } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import VoiceInterviewRoom from "./voice-interview-room";
import VoiceScheduler from "./voice-scheduler";

export default function VoicePortal({ profileContext, scheduledData }) {
  const [tab, setTab] = useState("now");
  const [presetConfig, setPresetConfig] = useState(null);

  const handleJoinScheduled = (savedCfg) => {
    setPresetConfig(savedCfg);
    setTab("now");
  };

  return (
    <Tabs value={tab} onValueChange={setTab} className="space-y-6">
      <TabsList className="grid w-full max-w-md grid-cols-2">
        <TabsTrigger value="now" className="gap-2">
          <Mic className="h-4 w-4" />
          Start Interview Now
        </TabsTrigger>
        <TabsTrigger value="schedule" className="gap-2">
          <Calendar className="h-4 w-4" />
          Schedule Interview
        </TabsTrigger>
      </TabsList>

      <TabsContent value="now">
        <VoiceInterviewRoom profileContext={profileContext} presetConfig={presetConfig} />
      </TabsContent>

      <TabsContent value="schedule">
        <VoiceScheduler
          initialData={scheduledData}
          hasResume={Boolean(profileContext?.hasResume)}
          onJoinScheduled={handleJoinScheduled}
        />
      </TabsContent>
    </Tabs>
  );
}


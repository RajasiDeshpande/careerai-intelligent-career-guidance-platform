"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Calendar, Clock, Loader2, Play, RefreshCw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DIFFICULTIES, EXPERIENCE_LEVELS, INTERVIEW_TYPES } from "@/lib/voice-interview/schemas.mjs";
import {
  cancelScheduledInterview,
  markScheduledInterviewJoined,
  rescheduleInterview,
  scheduleInterview,
} from "@/actions/schedule";

function formatInTz(isoDate, timeZone) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone,
    }).format(new Date(isoDate));
  } catch {
    return new Date(isoDate).toLocaleString();
  }
}

function Countdown({ targetIso }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const diffMin = Math.round((new Date(targetIso).getTime() - now) / 60_000);
  if (diffMin <= 0) return <Badge variant="default">Ready to Join</Badge>;
  if (diffMin < 60) return <Badge variant="secondary">In {diffMin}m</Badge>;
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return (
    <Badge variant="outline">
      In {hrs}h {mins}m
    </Badge>
  );
}

export default function VoiceScheduler({ initialData, hasResume, onJoinScheduled }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [rescheduleId, setRescheduleId] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");

  const defaultTz =
    typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC";

  const [form, setForm] = useState({
    role: "AI Engineer",
    interviewType: "Mixed",
    experienceLevel: "Mid-Level",
    difficulty: "Adaptive",
    date: "",
    time: "",
    timeZone: defaultTz,
    durationMinutes: "15",
    questionLimit: "5",
    topics: "",
    useResume: Boolean(hasResume),
    reminderMinutesBefore: "15",
  });

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!form.date || !form.time) {
      toast.error("Select both a date and time.");
      return;
    }
    const localIso = new Date(`${form.date}T${form.time}`).toISOString();
    setSubmitting(true);
    try {
      await scheduleInterview({
        role: form.role,
        interviewType: form.interviewType,
        experienceLevel: form.experienceLevel,
        difficulty: form.difficulty,
        scheduledForIso: localIso,
        timeZone: form.timeZone,
        durationMinutes: Number(form.durationMinutes),
        questionLimit: Number(form.questionLimit),
        topics: form.topics
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        useResume: form.useResume,
        reminderMinutesBefore: Number(form.reminderMinutesBefore),
      });
      toast.success("Interview scheduled!");
      setForm((f) => ({ ...f, date: "", time: "" }));
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Failed to schedule interview");
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (item) => {
    try {
      await markScheduledInterviewJoined(item.id);
      onJoinScheduled?.({
        role: item.role,
        interviewType: item.interviewType,
        experienceLevel: item.experienceLevel,
        difficulty: item.difficulty,
        durationMinutes: String(item.durationMinutes),
        questionLimit: String(item.questionLimit),
        useResume: item.useResume,
      });
    } catch (err) {
      toast.error(err.message || "Unable to join scheduled interview");
    }
  };

  const handleCancel = async (id) => {
    try {
      await cancelScheduledInterview(id);
      toast.success("Scheduled interview cancelled");
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Failed to cancel");
    }
  };

  const handleReschedule = async (id) => {
    if (!rescheduleDate || !rescheduleTime) {
      toast.error("Select a new date and time");
      return;
    }
    try {
      await rescheduleInterview({
        id,
        scheduledForIso: new Date(`${rescheduleDate}T${rescheduleTime}`).toISOString(),
        timeZone: defaultTz,
      });
      toast.success("Interview rescheduled");
      setRescheduleId(null);
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Failed to reschedule");
    }
  };

  const { upcoming = [], history = [], reminders = [] } = initialData || {};

  return (
    <div className="space-y-6">
      {reminders.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4 text-sm">
          <Bell className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div className="space-y-1">
            <p className="font-semibold">Upcoming Interview Reminder</p>
            {reminders.map((r) => (
              <p key={r.id} className="text-muted-foreground">
                {r.role} ({r.interviewType}) at {formatInTz(r.scheduledFor, r.timeZone)} ({r.timeZone})
              </p>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Calendar className="h-5 w-5 text-primary" />
              Schedule an AI Voice Interview
            </CardTitle>
            <CardDescription>
              Book a future session in your time zone with in-app reminders. Your microphone and camera remain off until you explicitly join and start.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSchedule} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="sched-role">Target Role</Label>
                <Input
                  id="sched-role"
                  value={form.role}
                  onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                  required
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select
                    value={form.interviewType}
                    onValueChange={(v) => setForm((f) => ({ ...f, interviewType: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {INTERVIEW_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Experience</Label>
                  <Select
                    value={form.experienceLevel}
                    onValueChange={(v) => setForm((f) => ({ ...f, experienceLevel: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPERIENCE_LEVELS.map((l) => (
                        <SelectItem key={l} value={l}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Difficulty</Label>
                  <Select
                    value={form.difficulty}
                    onValueChange={(v) => setForm((f) => ({ ...f, difficulty: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DIFFICULTIES.map((d) => (
                        <SelectItem key={d} value={d}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="sched-date">Date</Label>
                  <Input
                    id="sched-date"
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sched-time">Time</Label>
                  <Input
                    id="sched-time"
                    type="time"
                    value={form.time}
                    onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sched-tz">Time Zone</Label>
                  <Input
                    id="sched-tz"
                    value={form.timeZone}
                    onChange={(e) => setForm((f) => ({ ...f, timeZone: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Duration</Label>
                  <Select
                    value={form.durationMinutes}
                    onValueChange={(v) => setForm((f) => ({ ...f, durationMinutes: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["10", "15", "25", "30"].map((m) => (
                        <SelectItem key={m} value={m}>
                          {m} min
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Questions</Label>
                  <Select
                    value={form.questionLimit}
                    onValueChange={(v) => setForm((f) => ({ ...f, questionLimit: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["3", "5", "8", "10"].map((q) => (
                        <SelectItem key={q} value={q}>
                          {q} questions
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Reminder</Label>
                  <Select
                    value={form.reminderMinutesBefore}
                    onValueChange={(v) => setForm((f) => ({ ...f, reminderMinutesBefore: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["5", "15", "30", "60"].map((m) => (
                        <SelectItem key={m} value={m}>
                          {m} min before
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sched-topics">Preferred Technical Topics (comma-separated)</Label>
                <Input
                  id="sched-topics"
                  placeholder="e.g., System Design, RAG, SQL Indexing"
                  value={form.topics}
                  onChange={(e) => setForm((f) => ({ ...f, topics: e.target.value }))}
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full gap-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Schedule Interview
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Clock className="h-4 w-4 text-primary" />
                Upcoming Interviews ({upcoming.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcoming.length === 0 ? (
                <p className="text-sm text-muted-foreground">No upcoming scheduled interviews.</p>
              ) : (
                upcoming.map((item) => (
                  <div key={item.id} className="space-y-2 rounded-xl border border-border p-3 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">{item.role}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatInTz(item.scheduledFor, item.timeZone)} ({item.timeZone})
                        </p>
                      </div>
                      <Countdown targetIso={item.scheduledFor} />
                    </div>

                    {rescheduleId === item.id ? (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Input
                          type="date"
                          value={rescheduleDate}
                          onChange={(e) => setRescheduleDate(e.target.value)}
                          className="h-8 w-36 text-xs"
                        />
                        <Input
                          type="time"
                          value={rescheduleTime}
                          onChange={(e) => setRescheduleTime(e.target.value)}
                          className="h-8 w-28 text-xs"
                        />
                        <Button size="sm" onClick={() => handleReschedule(item.id)}>
                          Save
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setRescheduleId(null)}>
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button size="sm" onClick={() => handleJoin(item)} className="gap-1.5">
                          <Play className="h-3.5 w-3.5" />
                          Join Interview
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setRescheduleId(item.id)}
                          className="gap-1.5"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Reschedule
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCancel(item.id)}
                          className="gap-1.5 text-destructive"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {history.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Scheduled History ({history.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {history.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-medium">{item.role}</p>
                      <p className="text-muted-foreground">{formatInTz(item.scheduledFor, item.timeZone)}</p>
                    </div>
                    <Badge variant="outline">{item.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}


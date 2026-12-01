"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Camera,
  CameraOff,
  Eye,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Play,
  RefreshCw,
  ShieldCheck,
  User,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DIFFICULTIES, EXPERIENCE_LEVELS, INTERVIEW_TYPES } from "@/lib/voice-interview/schemas.mjs";
import { CameraManager, MicrophoneStreamer, Pcm24kPlayer } from "./voice-audio";
import VoiceOrb from "./voice-orb";
import VoiceReport from "./voice-report";

const STATE_LABELS = {
  IDLE: "Ready",
  INITIALIZING: "Initializing…",
  AI_SPEAKING: "Interviewer Speaking",
  LISTENING: "Listening to You",
  PROCESSING: "Processing Answer…",
  GENERATING_RESPONSE: "Thinking…",
  PAUSED: "Interview Paused",
  RECONNECTING: "Reconnecting…",
  COMPLETED: "Interview Completed",
  ERROR: "Connection Issue",
};

const ACTIVE_TIMER_STATES = new Set([
  "AI_SPEAKING",
  "LISTENING",
  "PROCESSING",
  "GENERATING_RESPONSE",
]);

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getVoiceHealthUrl() {
  const wsUrl = process.env.NEXT_PUBLIC_VOICE_WS_URL?.trim() || "ws://localhost:8001";
  const parsed = new URL(wsUrl);
  parsed.protocol = parsed.protocol === "wss:" ? "https:" : "http:";
  parsed.pathname = "/health";
  return parsed.toString();
}

export default function VoiceInterviewRoom({ profileContext, presetConfig = null }) {
  const [config, setConfig] = useState({
    role: profileContext?.industry ? `${profileContext.industry.replace(/-/g, " ")} Engineer` : "",
    experienceLevel:
      profileContext?.experience >= 6
        ? "Senior"
        : profileContext?.experience >= 2
          ? "Mid-Level"
          : "Entry / Junior",
    difficulty: "Adaptive",
    interviewType: "Mixed",
    questionLimit: "5",
    durationMinutes: "15",
    useResume: Boolean(profileContext?.hasResume),
    enableCamera: true,
    allowVisualContext: false,
  });

  const [phase, setPhase] = useState("setup"); // setup | connecting | live | completed
  const [interviewState, setInterviewState] = useState("IDLE");
  const [sessionId, setSessionId] = useState(null);
  const [questionsAsked, setQuestionsAsked] = useState(0);
  const [questionLimit, setQuestionLimit] = useState(5);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [muted, setMuted] = useState(false);

  // Camera state (independent from voice state)
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraStatus, setCameraStatus] = useState("off"); // off | active | denied | unavailable
  const [cameraDevices, setCameraDevices] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState("");
  const [sharingVisual, setSharingVisual] = useState(false);

  const [showTranscript, setShowTranscript] = useState(true);
  const [transcript, setTranscript] = useState([]);
  const [liveInterim, setLiveInterim] = useState("");
  const [streamingAiText, setStreamingAiText] = useState("");
  const [micLevel, setMicLevel] = useState(0);
  const [aiLevel, setAiLevel] = useState(0);
  const [errorBanner, setErrorBanner] = useState(null);

  const wsRef = useRef(null);
  const micRef = useRef(null);
  const camRef = useRef(null);
  const videoRef = useRef(null);
  const transcriptEndRef = useRef(null);
  const playerRef = useRef(null);
  const activeResponseIdRef = useRef(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef(null);
  const intentionalCloseRef = useRef(false);
  const sessionIdRef = useRef(null);
  const interviewStateRef = useRef("IDLE");

  const [finalReport, setFinalReport] = useState(null);
  const [finalLatency, setFinalLatency] = useState(null);

  useEffect(() => {
    interviewStateRef.current = interviewState;
  }, [interviewState]);

  useEffect(() => {
    if (presetConfig) {
      setConfig((prev) => ({
        ...prev,
        ...presetConfig,
      }));
    }
  }, [presetConfig]);

  // Interview timer runs ONLY while session is in an active conversational state.
  useEffect(() => {
    if (phase !== "live" || !ACTIVE_TIMER_STATES.has(interviewState)) return;
    const id = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [phase, interviewState]);

  // Auto-scroll transcript panel
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript, streamingAiText, liveInterim]);

  const cleanupResources = useCallback(() => {
    intentionalCloseRef.current = true;
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    micRef.current?.stop();
    micRef.current = null;
    camRef.current?.stop();
    camRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraEnabled(false);
    setCameraStatus("off");
    playerRef.current?.destroy();
    playerRef.current = null;
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore close errors
      }
      wsRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  const sendControl = useCallback((payload) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const startCamera = useCallback(async (deviceId = "") => {
    try {
      if (!camRef.current) {
        camRef.current = new CameraManager({
          onDeviceEnded: () => {
            setCameraEnabled(false);
            setCameraStatus("unavailable");
            if (videoRef.current) videoRef.current.srcObject = null;
          },
        });
      }
      const stream = await camRef.current.start(deviceId || undefined);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraEnabled(true);
      setCameraStatus("active");
      const devices = await camRef.current.listDevices();
      setCameraDevices(devices);
      if (!deviceId && devices[0]?.deviceId) {
        setSelectedCameraId(devices[0].deviceId);
      }
    } catch (err) {
      setCameraEnabled(false);
      if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
        setCameraStatus("denied");
      } else {
        setCameraStatus("unavailable");
      }
    }
  }, []);

  const stopCamera = useCallback(() => {
    camRef.current?.stop();
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraEnabled(false);
    setCameraStatus("off");
  }, []);

  const toggleCamera = async () => {
    if (cameraEnabled) {
      stopCamera();
    } else {
      await startCamera(selectedCameraId);
    }
  };

  const handleCameraDeviceChange = async (deviceId) => {
    setSelectedCameraId(deviceId);
    if (cameraEnabled) {
      await startCamera(deviceId);
    }
  };

  const shareVisualFrame = async () => {
    if (!cameraEnabled || !config.allowVisualContext || !sessionIdRef.current || !videoRef.current) return;
    const base64 = camRef.current?.captureFrameBase64(videoRef.current);
    if (!base64) {
      toast.error("Camera frame not ready yet.");
      return;
    }
    setSharingVisual(true);
    try {
      const res = await fetch("/api/interview/voice/visual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sessionIdRef.current, imageBase64: base64 }),
      });
      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json") ? await res.json() : {};
      if (!res.ok) throw new Error(data.error || "Visual context unavailable");
      sendControl({ type: "visual_context", summary: data.summary });
      toast.success("Shared visual context with interviewer.");
    } catch (err) {
      toast.error(err.message || "Could not analyze visual frame.");
    } finally {
      setSharingVisual(false);
    }
  };

  const connectWebSocket = useCallback(
    async (existingSessionId = null) => {
      setErrorBanner(null);

      // Verify voice server health before requesting ticket
      try {
        const healthRes = await fetch(getVoiceHealthUrl(), { cache: "no-store" });
        if (!healthRes.ok) throw new Error("Voice server health check failed");
        const health = await healthRes.json();
        if (!health.providersConfigured) {
          throw new Error(
            `Voice AI providers are not configured (${(health.missingConfig || []).join(", ")}).`
          );
        }
      } catch (err) {
        throw new Error(
          err.message?.includes("providers")
            ? err.message
            : "Voice server is offline. Run `npm run dev` to start both web and voice services."
        );
      }

      const res = await fetch("/api/interview/voice/ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          existingSessionId
            ? { sessionId: existingSessionId }
            : {
                role: config.role,
                experienceLevel: config.experienceLevel,
                difficulty: config.difficulty,
                interviewType: config.interviewType,
                questionLimit: Number(config.questionLimit),
                durationMinutes: Number(config.durationMinutes),
                useResume: config.useResume,
              }
        ),
      });

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          res.status === 401
            ? "Your session expired. Please sign in again."
            : `Unexpected server response (${res.status}).`
        );
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to initialize voice interview");
      }

      sessionIdRef.current = data.sessionId;
      setSessionId(data.sessionId);
      setQuestionLimit(Number(config.questionLimit));

      const wsUrl = `${data.wsUrl}?ticket=${encodeURIComponent(data.ticket)}`;
      const ws = new WebSocket(wsUrl);
      ws.binaryType = "arraybuffer";
      wsRef.current = ws;

      ws.onopen = () => {
        reconnectAttemptRef.current = 0;
        setPhase("live");
      };

      ws.onmessage = (event) => {
        if (event.data instanceof ArrayBuffer) {
          playerRef.current?.enqueuePcm16(event.data);
          return;
        }

        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        switch (msg.type) {
          case "session_attached":
            setInterviewState(msg.state);
            setQuestionsAsked(msg.questionsAsked || 0);
            if (Array.isArray(msg.transcript)) setTranscript(msg.transcript);
            break;
          case "state_change":
            setInterviewState(msg.state);
            if (msg.state === "ERROR" && msg.message) {
              setErrorBanner({ recoverable: false, message: msg.message });
            }
            break;
          case "ai_response_start":
            activeResponseIdRef.current = msg.responseId;
            setStreamingAiText("");
            break;
          case "ai_text_delta":
            if (msg.responseId === activeResponseIdRef.current) {
              setStreamingAiText((prev) => prev + msg.delta);
            }
            break;
          case "tts_flushed":
            if (msg.responseId === activeResponseIdRef.current) {
              playerRef.current?.markFlushed();
            }
            break;
          case "clear_audio":
            playerRef.current?.clear();
            setStreamingAiText("");
            break;
          case "stt_transcript":
            setLiveInterim(msg.text || "");
            break;
          case "transcript_committed":
            setLiveInterim("");
            setStreamingAiText("");
            setTranscript((prev) => [
              ...prev,
              {
                id: `${Date.now()}-${Math.random()}`,
                speaker: msg.speaker,
                text: msg.text,
              },
            ]);
            if (typeof msg.questionsAsked === "number") {
              setQuestionsAsked(msg.questionsAsked);
            }
            break;
          case "error":
            setErrorBanner({ recoverable: Boolean(msg.recoverable), message: msg.message });
            toast.error(msg.message);
            break;
          case "interview_completed":
            setFinalReport(msg.report);
            setFinalLatency(msg.latencyMetrics || null);
            setInterviewState("COMPLETED");
            setPhase("completed");
            cleanupResources();
            break;
          default:
            break;
        }
      };

      ws.onclose = (closeEvent) => {
        if (intentionalCloseRef.current || interviewStateRef.current === "COMPLETED") return;
        // Do not infinitely reconnect on auth/policy rejection (1008).
        if (closeEvent.code === 1008) {
          setInterviewState("ERROR");
          setErrorBanner({
            recoverable: false,
            message: closeEvent.reason || "Session authorization failed.",
          });
          return;
        }

        const attempt = reconnectAttemptRef.current + 1;
        reconnectAttemptRef.current = attempt;
        if (attempt <= 3 && sessionIdRef.current) {
          setInterviewState("RECONNECTING");
          const delay = Math.min(6000, 1000 * 2 ** (attempt - 1));
          reconnectTimerRef.current = setTimeout(() => {
            connectWebSocket(sessionIdRef.current).catch((err) => {
              setInterviewState("ERROR");
              setErrorBanner({ recoverable: false, message: err.message });
            });
          }, delay);
        } else {
          setInterviewState("ERROR");
          setErrorBanner({
            recoverable: false,
            message: "Lost connection to the voice interview server.",
          });
        }
      };
    },
    [cleanupResources, config]
  );

  const startInterview = async (e) => {
    e.preventDefault();
    if (!config.role.trim()) {
      toast.error("Please enter a target job role.");
      return;
    }

    intentionalCloseRef.current = false;
    reconnectAttemptRef.current = 0;
    setErrorBanner(null);
    setTranscript([]);
    setFinalReport(null);
    setElapsedSeconds(0);
    setQuestionsAsked(0);
    setInterviewState("INITIALIZING");
    setPhase("connecting");

    try {
      const player = new Pcm24kPlayer({
        onLevel: (lvl) => setAiLevel(lvl),
        onPlaybackStateChange: () => {},
        onQueueDrained: () => {
          sendControl({
            type: "playback_ended",
            responseId: activeResponseIdRef.current || undefined,
          });
        },
      });
      playerRef.current = player;

      const mic = new MicrophoneStreamer({
        onPcmChunk: (pcmBuffer) => {
          if (
            wsRef.current?.readyState === WebSocket.OPEN &&
            interviewStateRef.current !== "PAUSED" &&
            interviewStateRef.current !== "COMPLETED"
          ) {
            wsRef.current.send(pcmBuffer);
          }
        },
        onLevel: (lvl) => {
          setMicLevel(lvl);
          if (interviewStateRef.current === "AI_SPEAKING" && lvl > 0.22) {
            playerRef.current?.clear();
            sendControl({ type: "barge_in" });
          }
        },
        onDeviceEnded: () => {
          setErrorBanner({
            recoverable: true,
            message: "Microphone disconnected. Reconnect your microphone and resume.",
          });
          sendControl({ type: "pause" });
        },
      });

      await mic.start();
      micRef.current = mic;

      if (config.enableCamera) {
        await startCamera(selectedCameraId);
      }

      await connectWebSocket(null);
    } catch (err) {
      cleanupResources();
      setInterviewState("IDLE");
      setPhase("setup");
      const msg =
        err?.name === "NotAllowedError"
          ? "Microphone permission was denied. Please allow microphone access to start the voice interview."
          : err.message || "Could not start voice interview.";
      setErrorBanner({ recoverable: true, message: msg });
      toast.error(msg);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    micRef.current?.setMuted(next);
  };

  const togglePause = () => {
    if (interviewState === "PAUSED") {
      sendControl({ type: "resume" });
    } else {
      playerRef.current?.clear();
      sendControl({ type: "pause" });
    }
  };

  const endInterview = () => {
    playerRef.current?.clear();
    sendControl({ type: "end_interview" });
  };

  if (phase === "completed") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Interview Complete</h2>
            <p className="text-sm text-muted-foreground">
              Duration: {formatTimer(elapsedSeconds)} · Questions covered: {questionsAsked}
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setPhase("setup");
                setInterviewState("IDLE");
                setFinalReport(null);
              }}
            >
              Start Another Interview
            </Button>
            {sessionId && (
              <Button asChild>
                <Link href={`/interview/voice/${sessionId}`}>Open Saved Report</Link>
              </Button>
            )}
          </div>
        </div>

        <VoiceReport report={finalReport} sessionMeta={config} latencyMetrics={finalLatency} />
      </div>
    );
  }

  if (phase === "setup") {
    return (
      <Card className="mx-auto max-w-3xl border-border/80 bg-card/90">
        <CardHeader>
          <CardTitle className="text-2xl">Configure Your Live AI Voice Interview</CardTitle>
          <CardDescription>
            Customize your role, difficulty, and camera preferences. The AI interviewer adapts dynamically to your spoken responses.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {errorBanner && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive-foreground">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
              <p>{errorBanner.message}</p>
            </div>
          )}

          <form onSubmit={startInterview} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="voice-role">Target Job Role</Label>
              <Input
                id="voice-role"
                placeholder="e.g., AI Engineer"
                value={config.role}
                onChange={(e) => setConfig((c) => ({ ...c, role: e.target.value }))}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Experience Level</Label>
                <Select
                  value={config.experienceLevel}
                  onValueChange={(v) => setConfig((c) => ({ ...c, experienceLevel: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPERIENCE_LEVELS.map((lvl) => (
                      <SelectItem key={lvl} value={lvl}>
                        {lvl}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Interview Difficulty</Label>
                <Select
                  value={config.difficulty}
                  onValueChange={(v) => setConfig((c) => ({ ...c, difficulty: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DIFFICULTIES.map((diff) => (
                      <SelectItem key={diff} value={diff}>
                        {diff}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Interview Type</Label>
                <Select
                  value={config.interviewType}
                  onValueChange={(v) => setConfig((c) => ({ ...c, interviewType: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INTERVIEW_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Questions</Label>
                  <Select
                    value={config.questionLimit}
                    onValueChange={(v) => setConfig((c) => ({ ...c, questionLimit: v }))}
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

                <div className="space-y-2">
                  <Label>Time Limit</Label>
                  <Select
                    value={config.durationMinutes}
                    onValueChange={(v) => setConfig((c) => ({ ...c, durationMinutes: v }))}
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
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Personalize with Saved Resume</p>
                  <p className="text-xs text-muted-foreground">
                    {profileContext?.hasResume
                      ? "Uses your saved resume experience and skills (personal contact details are stripped)."
                      : "No saved resume found. Your profile industry and skills will still be used."}
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Use saved resume for interview personalization"
                  className="mt-1 h-4 w-4 accent-primary"
                  disabled={!profileContext?.hasResume}
                  checked={config.useResume}
                  onChange={(e) => setConfig((c) => ({ ...c, useResume: e.target.checked }))}
                />
              </div>

              <div className="flex items-start justify-between gap-4 border-t border-border/60 pt-3">
                <div>
                  <p className="text-sm font-medium">Enable Candidate Camera Preview</p>
                  <p className="text-xs text-muted-foreground">
                    Local mirrored video preview for a realistic virtual interview. Interview continues normally if denied or turned off.
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Enable candidate camera preview"
                  className="mt-1 h-4 w-4 accent-primary"
                  checked={config.enableCamera}
                  onChange={(e) => setConfig((c) => ({ ...c, enableCamera: e.target.checked }))}
                />
              </div>

              {config.enableCamera && (
                <div className="flex items-start justify-between gap-4 border-t border-border/60 pt-3">
                  <div>
                    <p className="text-sm font-medium">Optional Visual Context Sharing</p>
                    <p className="text-xs text-muted-foreground">
                      Allows you to manually share a single snapshot of a diagram or document. Never scores appearance or facial expressions.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    aria-label="Allow optional visual context sharing"
                    className="mt-1 h-4 w-4 accent-primary"
                    checked={config.allowVisualContext}
                    onChange={(e) => setConfig((c) => ({ ...c, allowVisualContext: e.target.checked }))}
                  />
                </div>
              )}

              <div className="flex items-start gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p>
                  Microphone audio is streamed to Deepgram and Groq LLM. Raw microphone audio and camera frames are never stored.
                </p>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full gap-2">
              <Mic className="h-4 w-4" />
              Start Live Voice Interview
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Interview Info Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card/80 px-5 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{config.role}</span>
          <Badge variant="outline">{config.interviewType}</Badge>
          <Badge variant="outline">{config.difficulty}</Badge>
          <span className="text-xs text-muted-foreground">
            Question {Math.min(questionsAsked, questionLimit)}/{questionLimit}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono">
            {formatTimer(elapsedSeconds)}
          </Badge>
          <Badge variant={interviewState === "LISTENING" ? "default" : "secondary"}>
            {STATE_LABELS[interviewState] || interviewState}
          </Badge>
        </div>
      </div>

      {errorBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <span>{errorBanner.message}</span>
          </div>
          {!errorBanner.recoverable && (
            <Button size="sm" variant="outline" onClick={() => setPhase("setup")}>
              Return to Setup
            </Button>
          )}
        </div>
      )}

      {interviewState === "RECONNECTING" && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
          <RefreshCw className="h-4 w-4 animate-spin" />
          Reconnecting to voice interview session…
        </div>
      )}

      {/* Main Split Stage: AI Voice Orb + Candidate Camera + Optional Transcript */}
      <div className={`grid gap-4 ${showTranscript ? "lg:grid-cols-[1.55fr_0.85fr]" : "grid-cols-1"}`}>
        <div className="grid gap-4 md:grid-cols-2">
          {/* AI Interviewer Panel */}
          <Card className="flex min-h-[340px] flex-col items-center justify-center border-primary/30 bg-gradient-to-b from-card to-background p-6">
            {phase === "connecting" ? (
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="text-sm">Connecting to voice interviewer…</p>
              </div>
            ) : (
              <>
                <VoiceOrb state={interviewState} aiLevel={aiLevel} micLevel={micLevel} />
                <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                  {interviewState === "AI_SPEAKING" ? (
                    <>
                      <Volume2 className="h-4 w-4 text-primary" />
                      <span>Interviewer speaking (speak to interrupt)</span>
                    </>
                  ) : (
                    <span>{STATE_LABELS[interviewState] || interviewState}</span>
                  )}
                </div>
                {liveInterim && (
                  <p className="mt-3 max-w-xs rounded-lg bg-muted/60 px-3 py-1.5 text-center text-xs italic text-muted-foreground">
                    “{liveInterim}”
                  </p>
                )}
              </>
            )}
          </Card>

          {/* Candidate Camera Panel */}
          <Card className="flex min-h-[340px] flex-col justify-between overflow-hidden border-border/80 bg-card/90">
            <div className="relative flex flex-1 items-center justify-center bg-black/60">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover -scale-x-100 ${cameraEnabled ? "block" : "hidden"}`}
              />
              {!cameraEnabled && (
                <div className="flex flex-col items-center gap-2 p-6 text-center text-muted-foreground">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                    <User className="h-8 w-8" />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    {cameraStatus === "denied"
                      ? "Camera Permission Denied"
                      : cameraStatus === "unavailable"
                        ? "Camera Unavailable"
                        : "Camera Off"}
                  </p>
                  <p className="text-xs">Voice interview continues normally without video.</p>
                </div>
              )}

              <div className="absolute left-3 top-3 flex items-center gap-2">
                <Badge variant={cameraEnabled ? "default" : "secondary"} className="text-[11px]">
                  {cameraEnabled ? "Camera On" : cameraStatus === "denied" ? "Blocked" : "Camera Off"}
                </Badge>
              </div>

              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-xs text-white">
                  {muted ? (
                    <>
                      <MicOff className="h-3.5 w-3.5 text-rose-400" />
                      <span>Muted</span>
                    </>
                  ) : (
                    <>
                      <Mic
                        className={`h-3.5 w-3.5 ${micLevel > 0.04 ? "text-emerald-400" : "text-slate-300"}`}
                      />
                      <span>{micLevel > 0.04 ? "Speaking" : "Mic Ready"}</span>
                    </>
                  )}
                </div>

                {cameraEnabled && config.allowVisualContext && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={sharingVisual}
                    onClick={shareVisualFrame}
                    className="h-7 gap-1.5 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {sharingVisual ? "Analyzing…" : "Share Frame"}
                  </Button>
                )}
              </div>
            </div>

            {cameraDevices.length > 1 && (
              <div className="border-t border-border/60 p-2.5">
                <Select value={selectedCameraId} onValueChange={handleCameraDeviceChange}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Select camera" />
                  </SelectTrigger>
                  <SelectContent>
                    {cameraDevices.map((d, idx) => (
                      <SelectItem key={d.deviceId} value={d.deviceId}>
                        {d.label || `Camera ${idx + 1}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </Card>
        </div>

        {/* Optional Transcript Panel */}
        {showTranscript && (
          <Card className="flex max-h-[380px] flex-col border-border/80">
            <CardHeader className="border-b border-border/60 py-3">
              <CardTitle className="text-sm font-semibold">Conversation Transcript</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 space-y-3 overflow-y-auto p-4">
              {transcript.length === 0 && !streamingAiText && (
                <p className="text-xs text-muted-foreground">
                  The interviewer&apos;s opening question will appear here as the conversation starts.
                </p>
              )}
              {transcript.map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-xl p-3 text-xs leading-relaxed ${
                    entry.speaker === "ai"
                      ? "border border-primary/20 bg-primary/5"
                      : "border border-border bg-muted/40"
                  }`}
                >
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {entry.speaker === "ai" ? "Interviewer" : "You"}
                  </p>
                  <p>{entry.text}</p>
                </div>
              ))}
              {streamingAiText && (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs leading-relaxed">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-primary">
                    Interviewer (speaking…)
                  </p>
                  <p>{streamingAiText}</p>
                </div>
              )}
              <div ref={transcriptEndRef} />
            </CardContent>
          </Card>
        )}
      </div>

      {/* Bottom Control Bar */}
      <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-border/80 bg-card/90 p-3">
        <Button
          type="button"
          variant={muted ? "destructive" : "outline"}
          onClick={toggleMute}
          disabled={phase === "connecting"}
          className="gap-2"
        >
          {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          {muted ? "Unmute" : "Mute"}
        </Button>

        <Button
          type="button"
          variant={cameraEnabled ? "outline" : "secondary"}
          onClick={toggleCamera}
          className="gap-2"
        >
          {cameraEnabled ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />}
          {cameraEnabled ? "Camera Off" : "Camera On"}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={togglePause}
          disabled={phase === "connecting"}
          className="gap-2"
        >
          {interviewState === "PAUSED" ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          {interviewState === "PAUSED" ? "Resume" : "Pause"}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => setShowTranscript((v) => !v)}
          className="gap-2"
        >
          <MessageSquare className="h-4 w-4" />
          {showTranscript ? "Hide Transcript" : "Show Transcript"}
        </Button>

        <Button type="button" variant="destructive" onClick={endInterview} className="gap-2">
          <PhoneOff className="h-4 w-4" />
          End Interview
        </Button>
      </div>
    </div>
  );
}

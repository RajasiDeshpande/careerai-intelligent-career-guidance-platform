"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  BookOpen,
  Brain,
  CheckCircle2,
  Code2,
  Cpu,
  Loader2,
  Play,
  Send,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  generateCodingProblem,
  generatePlacementQuiz,
  runCodingSubmission,
  submitPlacementQuiz,
} from "@/actions/placement";

const CATEGORY_TOPICS = {
  Aptitude: [
    "Quantitative Aptitude",
    "Logical Reasoning",
    "Numerical Ability",
    "Percentages",
    "Profit and Loss",
    "Time and Work",
    "Speed, Distance and Time",
    "Probability",
    "Number Systems",
    "Data Interpretation",
    "Number and Pattern Series",
  ],
  Technical: [
    "Data Structures & Algorithms",
    "DBMS",
    "Operating Systems",
    "Computer Networks",
    "OOP",
    "Software Engineering",
    "Web Development",
    "AI & Machine Learning",
    "Programming Languages",
  ],
  Verbal: [
    "Reading Comprehension",
    "Grammar",
    "Vocabulary",
    "Sentence Correction",
    "Fill in the Blanks",
    "Synonyms and Antonyms",
    "Para Jumbles",
    "Error Identification",
    "Verbal Reasoning",
  ],
  Coding: [
    "Arrays & Hashing",
    "Two Pointers & Sliding Window",
    "Strings",
    "Stacks & Queues",
    "Binary Search",
    "Trees & Graphs",
    "Dynamic Programming",
    "Recursion & Backtracking",
  ],
};

function CategoryAnalytics({ category, data }) {
  const { analytics } = data;
  const chartData = (analytics.trend || []).map((pt, idx) => ({
    label: `#${idx + 1} (${format(new Date(pt.date), "MMM d")})`,
    score: pt.score ?? 0,
  }));

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-1 pt-4">
            <CardDescription>{category} Assessments</CardDescription>
            <CardTitle className="text-2xl">{analytics.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-4">
            <CardDescription>Average Score</CardDescription>
            <CardTitle className="text-2xl">
              {analytics.averageScore != null ? `${analytics.averageScore}%` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-4">
            <CardDescription>Latest Score</CardDescription>
            <CardTitle className="text-2xl">
              {analytics.latestScore != null ? `${analytics.latestScore}%` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-4">
            <CardDescription>Best Score</CardDescription>
            <CardTitle className="text-2xl">
              {analytics.bestScore != null ? `${analytics.bestScore}%` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {chartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{category} Performance Trend</CardTitle>
          </CardHeader>
          <CardContent className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {(analytics.strengths?.length > 0 || analytics.weakAreas?.length > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Topic Strengths</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {analytics.strengths.length ? (
                analytics.strengths.map((s) => (
                  <Badge key={s} variant="secondary">
                    {s}
                  </Badge>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">Complete more {category} tests to identify strengths.</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Areas to Improve</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {analytics.weakAreas.length ? (
                analytics.weakAreas.map((w) => (
                  <Badge key={w} variant="outline">
                    {w}
                  </Badge>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">No weak topics detected yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function QuizPractice({ category, onCompleted }) {
  const [selectedTopics, setSelectedTopics] = useState([CATEGORY_TOPICS[category][0]]);
  const [customTopic, setCustomTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [questionCount, setQuestionCount] = useState("5");
  const [timed, setTimed] = useState(false);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState("10");

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!quiz || result || secondsLeft == null) return;
    if (secondsLeft <= 0) {
      handleSubmit();
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz, result, secondsLeft]);

  const toggleTopic = (topic) => {
    setSelectedTopics((prev) =>
      prev.includes(topic)
        ? prev.length > 1
          ? prev.filter((t) => t !== topic)
          : prev
        : [...prev, topic]
    );
  };

  const handleStart = async () => {
    setLoading(true);
    setResult(null);
    setAnswers({});
    try {
      const data = await generatePlacementQuiz({
        category,
        topics: selectedTopics,
        difficulty,
        questionCount: Number(questionCount),
        timed,
        timeLimitMinutes: Number(timeLimitMinutes),
        customTopic: category === "Technical" ? customTopic : undefined,
      });
      setQuiz(data);
      setStartedAt(Date.now());
      setSecondsLeft(data.timeLimitSeconds);
    } catch (err) {
      toast.error(err.message || `Failed to generate ${category} quiz`);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!quiz || submitting) return;
    setSubmitting(true);
    try {
      const timeSpentSeconds = startedAt ? Math.round((Date.now() - startedAt) / 1000) : null;
      const payload = quiz.questions.map((q) => ({
        questionId: q.id,
        selectedOption: answers[q.id] || "",
      }));
      const graded = await submitPlacementQuiz({
        attemptId: quiz.attemptId,
        answers: payload,
        timeSpentSeconds,
      });
      setResult(graded);
      setQuiz(null);
      toast.success(`${category} assessment graded: ${graded.quizScore.toFixed(1)}%`);
      onCompleted?.();
    } catch (err) {
      toast.error(err.message || "Failed to grade assessment");
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-xl">
              <Trophy className="h-5 w-5 text-yellow-400" />
              {category} Result: {result.quizScore.toFixed(1)}%
            </CardTitle>
            <Button size="sm" onClick={() => setResult(null)}>
              New {category} Practice
            </Button>
          </div>
          {result.improvementTip && <CardDescription>{result.improvementTip}</CardDescription>}
        </CardHeader>
        <CardContent className="space-y-3">
          {result.questions.map((q, idx) => (
            <div key={idx} className="space-y-1.5 rounded-xl border border-border p-3 text-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">
                  {idx + 1}. {q.question}
                </p>
                {q.isCorrect ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Your answer: {q.userAnswer} · Correct: {q.answer}
              </p>
              <p className="rounded bg-muted/60 p-2 text-xs text-muted-foreground">{q.explanation}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (quiz) {
    return (
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/60">
          <div>
            <CardTitle className="text-lg">
              {category} Practice ({quiz.difficulty})
            </CardTitle>
            <CardDescription>{quiz.questions.length} questions</CardDescription>
          </div>
          {secondsLeft != null && (
            <Badge variant={secondsLeft < 60 ? "destructive" : "outline"} className="gap-1.5 font-mono">
              <Timer className="h-3.5 w-3.5" />
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-6 pt-5">
          {quiz.questions.map((q, idx) => (
            <div key={q.id} className="space-y-3 rounded-xl border border-border/80 p-4">
              {q.passage && (
                <div className="rounded-lg border border-border/60 bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                  <p className="mb-1 font-semibold text-foreground">Reading Passage</p>
                  {q.passage}
                </div>
              )}
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">
                  {idx + 1}. {q.question}
                </p>
                <Badge variant="outline" className="shrink-0 text-[11px]">
                  {q.topic}
                </Badge>
              </div>
              <RadioGroup
                value={answers[q.id] || ""}
                onValueChange={(val) => setAnswers((prev) => ({ ...prev, [q.id]: val }))}
                className="space-y-2"
              >
                {q.options.map((opt, oIdx) => (
                  <div key={oIdx} className="flex items-center space-x-2">
                    <RadioGroupItem value={opt} id={`${q.id}-${oIdx}`} />
                    <Label htmlFor={`${q.id}-${oIdx}`} className="font-normal">
                      {opt}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>
          ))}

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setQuiz(null)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={submitting} className="gap-2">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit {category} Assessment
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Start {category} Practice</CardTitle>
        <CardDescription>Select topics, difficulty, and timed or untimed mode.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORY_TOPICS[category].map((topic) => {
            const active = selectedTopics.includes(topic);
            return (
              <Button
                key={topic}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                onClick={() => toggleTopic(topic)}
              >
                {topic}
              </Button>
            );
          })}
        </div>

        {category === "Technical" && (
          <div className="space-y-1.5">
            <Label htmlFor="custom-tech-topic">Custom Technical Topic (optional)</Label>
            <Input
              id="custom-tech-topic"
              placeholder="e.g., Distributed Caching, GraphQL, Kubernetes"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
            />
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Difficulty</Label>
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["Easy", "Medium", "Hard"].map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Questions</Label>
            <Select value={questionCount} onValueChange={setQuestionCount}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["5", "10", "15"].map((n) => (
                  <SelectItem key={n} value={n}>
                    {n} questions
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Timing Mode</Label>
            <div className="flex h-10 items-center gap-3 rounded-md border border-input px-3">
              <input
                type="checkbox"
                id={`timed-${category}`}
                checked={timed}
                onChange={(e) => setTimed(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              <Label htmlFor={`timed-${category}`} className="text-xs font-normal">
                Timed ({timeLimitMinutes}m)
              </Label>
              {timed && (
                <Input
                  type="number"
                  min={3}
                  max={45}
                  value={timeLimitMinutes}
                  onChange={(e) => setTimeLimitMinutes(e.target.value)}
                  className="h-7 w-16 text-xs"
                />
              )}
            </div>
          </div>
        </div>

        <Button onClick={handleStart} disabled={loading} className="gap-2">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Generate {category} Assessment
        </Button>
      </CardContent>
    </Card>
  );
}

function CodingPractice({ availableLanguages, onCompleted }) {
  const [topic, setTopic] = useState(CATEGORY_TOPICS.Coding[0]);
  const [difficulty, setDifficulty] = useState("Medium");
  const [language, setLanguage] = useState("javascript");
  const [problemState, setProblemState] = useState(null);
  const [code, setCode] = useState("");
  const [generating, setGenerating] = useState(false);
  const [running, setRunning] = useState(false);
  const [execResult, setExecResult] = useState(null);

  const selectedLangInfo = availableLanguages.find((l) => l.id === language);

  const handleGenerate = async () => {
    setGenerating(true);
    setExecResult(null);
    try {
      const data = await generateCodingProblem({ topic, difficulty });
      setProblemState(data);
      setCode(data.problem.starterCode[language] || "");
    } catch (err) {
      toast.error(err.message || "Failed to generate coding problem");
    } finally {
      setGenerating(false);
    }
  };

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    if (problemState?.problem?.starterCode?.[nextLang]) {
      setCode(problemState.problem.starterCode[nextLang]);
    }
  };

  const handleExecute = async (mode) => {
    if (!problemState) return;
    if (!selectedLangInfo?.available) {
      toast.error(`${selectedLangInfo?.label || language} is unavailable: ${selectedLangInfo?.reason}`);
      return;
    }
    setRunning(true);
    try {
      const res = await runCodingSubmission({
        submissionId: problemState.submissionId,
        language,
        code,
        mode,
      });
      setExecResult(res);
      if (mode === "submit") {
        toast.success(`Submitted: ${res.status} (${res.passedCount}/${res.totalCount} passed)`);
        onCompleted?.();
      }
    } catch (err) {
      toast.error(err.message || "Execution failed");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Coding Problem Generator</CardTitle>
          <CardDescription>
            Deterministic test-case judging in an isolated local sandbox (Python, JavaScript, C++).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1 space-y-1.5">
            <Label>Topic</Label>
            <Select value={topic} onValueChange={setTopic}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_TOPICS.Coding.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-36 space-y-1.5">
            <Label>Difficulty</Label>
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["Easy", "Medium", "Hard"].map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleGenerate} disabled={generating} className="gap-2">
            {generating && <Loader2 className="h-4 w-4 animate-spin" />}
            New Coding Problem
          </Button>
        </CardContent>
      </Card>

      {problemState && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-4 p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xl font-bold">{problemState.title}</h3>
                <Badge variant="outline">{problemState.difficulty}</Badge>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                {problemState.problem.description}
              </p>
            </div>

            <div className="space-y-1 text-xs">
              <p className="font-semibold">Input Specification</p>
              <p className="text-muted-foreground">{problemState.problem.inputSpec}</p>
            </div>

            <div className="space-y-1 text-xs">
              <p className="font-semibold">Output Specification</p>
              <p className="text-muted-foreground">{problemState.problem.outputSpec}</p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold">Examples</p>
              {problemState.problem.examples.map((ex, i) => (
                <div key={i} className="rounded-lg bg-muted/50 p-2.5 font-mono text-xs">
                  <p>Input: {ex.input}</p>
                  <p>Output: {ex.output}</p>
                  {ex.explanation && <p className="mt-1 font-sans text-muted-foreground">{ex.explanation}</p>}
                </div>
              ))}
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Select value={language} onValueChange={handleLanguageChange}>
                  <SelectTrigger className="w-56">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableLanguages.map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.label} {!l.available ? "(Unavailable)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {!selectedLangInfo?.available && (
                  <Badge variant="destructive" className="text-[11px]">
                    {selectedLangInfo?.reason}
                  </Badge>
                )}
              </div>

              <Textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={14}
                spellCheck={false}
                className="font-mono text-xs leading-relaxed"
                aria-label="Code editor"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={running || !selectedLangInfo?.available}
                  onClick={() => handleExecute("run")}
                  className="gap-1.5"
                >
                  <Play className="h-4 w-4" />
                  Run Code
                </Button>
                <Button
                  type="button"
                  disabled={running || !selectedLangInfo?.available}
                  onClick={() => handleExecute("submit")}
                  className="gap-1.5"
                >
                  <Send className="h-4 w-4" />
                  Submit Code
                </Button>
              </div>
              {running && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
            </div>

            {execResult && (
              <div className="mt-4 space-y-2 rounded-xl border border-border bg-muted/30 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">
                    Status: {execResult.status} ({execResult.passedCount}/{execResult.totalCount} passed)
                  </span>
                  {execResult.score != null && <Badge variant="secondary">{execResult.score}%</Badge>}
                </div>
                {execResult.compileError && (
                  <pre className="overflow-x-auto rounded bg-destructive/10 p-2 text-destructive">
                    {execResult.compileError}
                  </pre>
                )}
                {execResult.results?.map((r) => (
                  <div key={r.index} className="rounded border border-border/60 p-2">
                    <p className="font-medium">
                      Test #{r.index}: {r.passed ? "PASS" : r.timedOut ? "TLE" : "FAIL"} ({r.durationMs}ms)
                    </p>
                    {!r.passed && (
                      <p className="text-muted-foreground">
                        Expected: <code>{r.expectedOutput}</code> · Got: <code>{r.actualOutput}</code>
                        {r.stderr ? ` · Error: ${r.stderr}` : ""}
                      </p>
                    )}
                  </div>
                ))}
                {execResult.explanation && (
                  <p className="rounded bg-primary/5 p-2 text-muted-foreground">{execResult.explanation}</p>
                )}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export default function PlacementHub({ data }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("Aptitude");

  const refresh = () => router.refresh();

  return (
    <Card className="border-border/80 bg-card/90">
      <CardHeader>
        <CardTitle className="gradient-title text-3xl">Placement Preparation Hub</CardTitle>
        <CardDescription>
          Independent practice, deterministic grading, and isolated analytics across Aptitude, Technical, Coding, and Verbal Ability.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4">
            <TabsTrigger value="Aptitude" className="gap-2 py-2.5">
              <Brain className="h-4 w-4" />
              Aptitude
            </TabsTrigger>
            <TabsTrigger value="Technical" className="gap-2 py-2.5">
              <Cpu className="h-4 w-4" />
              Technical
            </TabsTrigger>
            <TabsTrigger value="Coding" className="gap-2 py-2.5">
              <Code2 className="h-4 w-4" />
              Coding
            </TabsTrigger>
            <TabsTrigger value="Verbal" className="gap-2 py-2.5">
              <BookOpen className="h-4 w-4" />
              Verbal Ability
            </TabsTrigger>
          </TabsList>

          {["Aptitude", "Technical", "Verbal"].map((cat) => (
            <TabsContent key={cat} value={cat} className="space-y-6">
              <CategoryAnalytics category={cat} data={data.categories[cat]} />
              <QuizPractice category={cat} onCompleted={refresh} />
            </TabsContent>
          ))}

          <TabsContent value="Coding" className="space-y-6">
            <CategoryAnalytics category="Coding" data={data.categories.Coding} />
            <CodingPractice
              availableLanguages={data.availableLanguages}
              onCompleted={refresh}
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}


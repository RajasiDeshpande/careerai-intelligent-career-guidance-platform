"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, isValid, parse } from "date-fns";
import { Pencil, PlusCircle, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { improveWithAI } from "@/actions/resume";
import { entrySchema } from "@/app/lib/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const degrees = [
  "High School Diploma", "Associate Degree", "Bachelor of Arts (BA)",
  "Bachelor of Science (BSc)", "Bachelor of Engineering (BE)",
  "Bachelor of Technology (BTech)", "Bachelor of Commerce (BCom)",
  "Master of Arts (MA)", "Master of Science (MSc)", "Master of Technology (MTech)",
  "Master of Business Administration (MBA)", "Doctor of Philosophy (PhD)",
];

function convertMonth(value, from, to) {
  const month = value && parse(value, from, new Date());
  return month && isValid(month) ? format(month, to) : "";
}

function EntryEditor({ type, entry, onCommit, onCancel }) {
  const isEducation = type === "Education";
  const [custom, setCustom] = useState(Boolean(entry && !degrees.includes(entry.title)));
  const [isImproving, setIsImproving] = useState(false);
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      title: entry?.title ?? "",
      organization: entry?.organization ?? "",
      startDate: convertMonth(entry?.startDate, "MMM yyyy", "yyyy-MM"),
      endDate: convertMonth(entry?.endDate, "MMM yyyy", "yyyy-MM"),
      description: entry?.description ?? "",
      current: entry?.current ?? false,
    },
  });

  const current = watch("current");
  const description = watch("description");
  const commit = handleSubmit((data) => onCommit({
    ...data,
    startDate: convertMonth(data.startDate, "yyyy-MM", "MMM yyyy"),
    endDate: data.current ? "" : convertMonth(data.endDate, "yyyy-MM", "MMM yyyy"),
  }));

  async function improveDescription() {
    setIsImproving(true);
    try {
      const improved = await improveWithAI({ current: description, type: type.toLowerCase() });
      setValue("description", improved, { shouldValidate: true });
      toast.success("Description improved successfully!");
    } catch (error) {
      toast.error(error.message || "Failed to improve description");
    } finally {
      setIsImproving(false);
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle>{entry ? "Edit" : "Add"} {type}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            {isEducation && (
              <label className="block">
                <span className="text-sm font-medium">Degree</span>
                <select
                  className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={custom ? "custom" : watch("title")}
                  onChange={(event) => {
                    const useCustom = event.target.value === "custom";
                    setCustom(useCustom);
                    setValue("title", useCustom ? "" : event.target.value, { shouldValidate: true });
                  }}
                >
                  <option value="">Select a degree</option>
                  {degrees.map((degree) => <option key={degree}>{degree}</option>)}
                  <option value="custom">Custom</option>
                </select>
              </label>
            )}
            {(!isEducation || custom) && (
              <Input aria-label={isEducation ? "Custom degree" : "Title or position"}
                placeholder={isEducation ? "Enter your degree" : "Title/Position"} {...register("title")} />
            )}
          </div>
          <Input aria-label="Organization or school"
            placeholder={isEducation ? "School or university" : "Organization/Company"} {...register("organization")} />
          <Input type="month" aria-label="Start date" {...register("startDate")} />
          <Input type="month" aria-label="End date" disabled={current} {...register("endDate")} />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register("current")} />
          Current {type}
        </label>
        <Textarea aria-label="Description" className="min-h-32"
          placeholder={"Description of your " + type.toLowerCase()} {...register("description")} />
        {Object.values(errors).map(({ message }) => (
          <p key={message} className="text-sm text-red-400" role="alert">{message}</p>
        ))}
        <Button type="button" variant="ghost" size="sm" onClick={improveDescription}
          disabled={isImproving || !description?.trim()}>
          <Sparkles />
          {isImproving ? "Improving..." : "Improve with AI"}
        </Button>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="button" onClick={commit} disabled={isImproving}>
            {entry ? "Update Entry" : "Add Entry"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function EntryForm({ type, entries, onChange }) {
  const [editingIndex, setEditingIndex] = useState(null);

  function commit(entry) {
    onChange(editingIndex === -1
      ? [...entries, entry]
      : entries.map((item, index) => index === editingIndex ? entry : item));
    setEditingIndex(null);
  }

  return (
    <div className="space-y-4">
      {entries.map((item, index) => editingIndex === index ? (
        <EntryEditor key={index} type={type} entry={item} onCommit={commit} onCancel={() => setEditingIndex(null)} />
      ) : (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="break-words text-sm font-medium">{item.title} @ {item.organization}</CardTitle>
            <div className="flex shrink-0 gap-2">
              <Button type="button" size="icon" variant="outline" aria-label={"Edit " + item.title}
                disabled={editingIndex !== null} onClick={() => setEditingIndex(index)}><Pencil /></Button>
              <Button type="button" size="icon" variant="outline" aria-label={"Remove " + item.title}
                disabled={editingIndex !== null} onClick={() => onChange(entries.filter((_, i) => i !== index))}><X /></Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{item.startDate} - {item.current ? "Present" : item.endDate}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{item.description}</p>
          </CardContent>
        </Card>
      ))}
      {editingIndex === -1 && (
        <EntryEditor type={type} onCommit={commit} onCancel={() => setEditingIndex(null)} />
      )}
      {editingIndex === null && (
        <Button type="button" className="w-full" variant="outline" onClick={() => setEditingIndex(-1)}>
          <PlusCircle /> Add {type}
        </Button>
      )}
    </div>
  );
}

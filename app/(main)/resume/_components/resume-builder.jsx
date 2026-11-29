"use client";

import { useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Download, Loader2, Save } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { saveResume } from "@/actions/resume";
import { entriesToMarkdown } from "@/app/lib/helper";
import { contactSchema, resumeSchema } from "@/app/lib/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { EntryForm } from "./entry-form";
import { readContact, readEntries, readSection, resumePreviewMarkdown, resumeSections, writeContact, writeSection } from "./resume-content";
import styles from "./resume-document.module.css";

const contactInputs = [
  { key: "email", label: "Email", type: "email" },
  { key: "mobile", label: "Mobile Number", type: "tel" },
  { key: "linkedin", label: "LinkedIn URL", type: "url" },
  { key: "twitter", label: "Twitter/X Profile", type: "url" },
];

export default function ResumeBuilder({ initialContent }) {
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState(initialContent ? "preview" : "edit");
  const [markdown, setMarkdown] = useState(initialContent ?? "");
  const [sectionEdits, setSectionEdits] = useState({});
  const [hasSaved, setHasSaved] = useState(Boolean(initialContent));
  const [editedMarkdown, setEditedMarkdown] = useState(false);
  const [editedEmail, setEditedEmail] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [validation, setValidation] = useState([]);
  const documentRef = useRef(null);

  const content = Object.entries(sectionEdits).reduce(
    (document, [heading, body]) => writeSection(document, heading, body),
    markdown
  );
  const contact = readContact(markdown);
  const sections = resumeSections.map((section) => {
    const body = sectionEdits[section.heading] ?? readSection(markdown, section.heading);
    return { ...section, body, entries: section.entryType ? readEntries(body) : undefined };
  });

  function updateSection(heading, body) {
    setSectionEdits((previous) => ({ ...previous, [heading]: body }));
    setValidation([]);
  }

  function updateContact(key, value) {
    if (key === "email") setEditedEmail(true);
    setMarkdown((previous) => {
      const existing = readContact(previous);
      return writeContact(previous, existing.name || user?.fullName || "", { ...existing.values, [key]: value });
    });
    setValidation([]);
  }

  async function save() {
    if (!content.trim()) {
      toast.error("Add some resume content before saving.");
      return;
    }

    const sectionsForValidation = Object.fromEntries(sections.map(({ key, body, entries }) => [key, entries ?? body]));
    const result = !hasSaved && !editedMarkdown
      ? resumeSchema.safeParse({ ...sectionsForValidation, contactInfo: contact.values })
      : editedEmail && contact.values.email && contactSchema.safeParse(contact.values);
    if (result && !result.success) {
      setValidation(result.error.issues.map(({ message, path }) =>
        path.at(-1) === "email" && !contact.values.email ? "Email is required" : message
      ));
      setActiveTab("edit");
      return;
    }

    setIsSaving(true);
    try {
      await saveResume(content);
      setHasSaved(true);
      toast.success("Resume saved successfully!");
    } catch (error) {
      toast.error(error.message || "Failed to save resume");
    } finally {
      setIsSaving(false);
    }
  }

  async function generatePDF() {
    setIsGenerating(true);
    try {
      const { default: html2pdf } = await import("html2pdf.js/dist/html2pdf.min.js");
      await html2pdf().set({
        margin: [14, 15],
        filename: "resume.pdf",
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, backgroundColor: "#ffffff" },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        pagebreak: { mode: ["css"], avoid: ["h1", "h2", "h3", "p", "li", "tr"] },
      }).from(documentRef.current).save();
    } catch (error) {
      toast.error("Failed to download resume PDF.");
      console.error("PDF generation error:", error);
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="gradient-title text-4xl sm:text-6xl">Resume Builder</h1>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={save} disabled={isSaving}>
            {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
            {isSaving ? "Saving..." : "Save"}
          </Button>
          <Button type="button" onClick={generatePDF} disabled={isGenerating || !content.trim()}>
            {isGenerating ? <Loader2 className="animate-spin" /> : <Download />}
            {isGenerating ? "Generating PDF..." : "Download PDF"}
          </Button>
        </div>
      </div>
      {validation.length > 0 && (
        <ul className="space-y-1 text-sm text-red-400" role="alert">
          {[...new Set(validation)].map((message) => <li key={message}>{message}</li>)}
        </ul>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="edit">Form</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="markdown">Markdown</TabsTrigger>
        </TabsList>

        <TabsContent value="edit" className="space-y-8">
          <section className="space-y-3" aria-labelledby="resume-contact">
            <h2 id="resume-contact" className="text-lg font-semibold">Contact Information</h2>
            <div className="grid gap-4 rounded-lg border bg-muted/50 p-4 sm:grid-cols-2">
              {contactInputs.map(({ key, label, type }) => (
                <label key={key} className="space-y-2 text-sm">
                  <span>{label}</span>
                  <Input type={type} defaultValue={contact.values[key] ?? ""}
                    onChange={(event) => updateContact(key, event.target.value)} />
                </label>
              ))}
            </div>
          </section>
          {sections.map(({ key, heading, entryType, body, entries }) => (
            <section key={key} className="space-y-3" aria-labelledby={"resume-" + key}>
              <h2 id={"resume-" + key} className="text-lg font-semibold">{heading}</h2>
              {entries ? (
                <EntryForm type={entryType} entries={entries} onChange={(next) =>
                  updateSection(heading, entriesToMarkdown(next))
                } />
              ) : (
                <Textarea aria-labelledby={"resume-" + key} className="min-h-32"
                  defaultValue={body} onChange={(event) => updateSection(heading, event.target.value)} />
              )}
            </section>
          ))}
        </TabsContent>

        <TabsContent value="preview" forceMount hidden={activeTab !== "preview"}>
          {!content.trim() && <p className="text-sm text-muted-foreground">Add content in the Form tab to preview your resume.</p>}
          <article ref={documentRef} className={styles.document} aria-label="Resume preview">
            <ReactMarkdown>{resumePreviewMarkdown(content)}</ReactMarkdown>
          </article>
        </TabsContent>

        <TabsContent value="markdown">
          <Textarea
            aria-label="Resume Markdown"
            className="min-h-[28rem] font-mono"
            value={content}
            onChange={(event) => {
              setMarkdown(event.target.value);
              setEditedMarkdown(true);
              setEditedEmail(false);
              setSectionEdits({});
              setValidation([]);
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

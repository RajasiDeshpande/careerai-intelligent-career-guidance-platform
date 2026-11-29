"use client";

import { useRef, useState } from "react";
import MDEditor from "@uiw/react-md-editor";
import { Loader2, Pencil } from "lucide-react";
import { updateCoverLetter } from "@/actions/cover-letter";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

function renderHtmlAsText() {
  return function visit(node) {
    if (node.type === "html") node.type = "text";
    node.children?.forEach(visit);
  };
}

export default function CoverLetterPreview({ id, content }) {
  const [draft, setDraft] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const saving = useRef(false);

  async function save(event) {
    event.preventDefault();
    if (saving.current) return;
    if (!draft?.trim()) {
      setError("Enter cover letter text before saving.");
      return;
    }

    saving.current = true;
    setIsSaving(true);
    setError("");
    try {
      await updateCoverLetter(id, draft);
      setDraft(null);
    } catch {
      setError("Could not save your cover letter. Try again.");
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-4 py-4">
      {draft === null ? (
        <>
          <Button type="button" variant="outline" onClick={() => setDraft(content)}>
            <Pencil aria-hidden="true" /> Edit
          </Button>
          <MDEditor value={content} preview="preview" height={700}
            previewOptions={{ remarkPlugins: [renderHtmlAsText] }} />
        </>
      ) : (
        <form onSubmit={save} className="space-y-3" aria-busy={isSaving}>
          <label htmlFor="cover-letter-markdown" className="text-sm font-medium">
            Cover letter Markdown
          </label>
          <Textarea
            id="cover-letter-markdown"
            className="min-h-96 font-mono"
            value={draft}
            disabled={isSaving}
            onChange={(event) => {
              setDraft(event.target.value);
              setError("");
            }}
          />
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 aria-hidden="true" className="animate-spin" />}
              {isSaving ? "Saving..." : "Save"}
            </Button>
            <Button type="button" variant="outline" disabled={isSaving} onClick={() => {
              setDraft(null);
              setError("");
            }}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

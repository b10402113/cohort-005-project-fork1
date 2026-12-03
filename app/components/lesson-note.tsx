import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { cn, formatRelativeTime } from "~/lib/utils";
import { MAX_NOTE_LENGTH } from "~/modules/lesson-notes";
import type { LessonData } from "~/modules/lesson-viewer";
import { NotebookPen } from "lucide-react";

type Note = Extract<LessonData, { view: "full" }>["note"];

type SaveNoteResponse =
  | { ok: true; note: { body: string; updatedAt: string } }
  | { ok: false; error?: string };

export function LessonNote({ note }: { note: Note }) {
  const fetcher = useFetcher<SaveNoteResponse>();
  const [body, setBody] = useState(note?.body ?? "");
  const isSaving = fetcher.state !== "idle";
  const response = fetcher.state === "idle" ? fetcher.data : undefined;
  const error = response?.ok === false ? response.error : undefined;
  const updatedAt =
    response?.ok === true ? response.note.updatedAt : note?.updatedAt;
  // The server trims before counting, so count what will actually be saved.
  const length = body.trim().length;
  const isOverLimit = length > MAX_NOTE_LENGTH;
  const canSave = length > 0 && !isOverLimit && !isSaving;

  useEffect(() => {
    setBody(note?.body ?? "");
  }, [note?.body]);

  return (
    <Card className="mb-8 overflow-hidden">
      <NoteHeader />
      <CardContent className="pt-6">
        <fetcher.Form method="post" className="space-y-3">
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            rows={6}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            aria-label="Your notes"
            aria-invalid={!!error}
            placeholder="What do you want to remember from this lesson?"
            className="min-h-40 max-h-72 resize-y text-sm leading-6"
          />
          <NoteFooter
            length={length}
            isOverLimit={isOverLimit}
            error={error}
            updatedAt={updatedAt}
            isSaving={isSaving}
            canSave={canSave}
          />
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function NoteHeader() {
  return (
    <CardHeader className="border-b bg-muted/30">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <NotebookPen className="size-5" />
        </div>
        <div className="space-y-1">
          <CardTitle className="flex flex-wrap items-center gap-2">
            Your notes
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              Private
            </span>
          </CardTitle>
          <CardDescription>
            Jot down a takeaway or something to come back to. Only you can see
            this.
          </CardDescription>
        </div>
      </div>
    </CardHeader>
  );
}

function NoteFooter({
  length,
  isOverLimit,
  error,
  updatedAt,
  isSaving,
  canSave,
}: {
  length: number;
  isOverLimit: boolean;
  error: string | undefined;
  updatedAt: string | null | undefined;
  isSaving: boolean;
  canSave: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span
        className={cn(
          "text-xs tabular-nums text-muted-foreground",
          isOverLimit && "font-medium text-destructive"
        )}
      >
        {length.toLocaleString("en")} / {MAX_NOTE_LENGTH.toLocaleString("en")}
      </span>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {error && (
          <span className="text-sm text-destructive" role="alert">
            {error}
          </span>
        )}
        {!error && updatedAt && (
          <span
            suppressHydrationWarning
            className="text-xs text-muted-foreground"
          >
            Last edited {formatRelativeTime(updatedAt)}
          </span>
        )}
        <Button type="submit" size="sm" disabled={!canSave}>
          {isSaving ? "Saving..." : "Save note"}
        </Button>
      </div>
    </div>
  );
}

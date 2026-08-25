"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { emitWorkEvent } from "@/lib/trace/emit";

type NotesPanelProps = {
  sessionId: string;
};

export function NotesPanel({ sessionId }: NotesPanelProps) {
  const [note, setNote] = useState("");
  const [notes, setNotes] = useState<string[]>([]);

  async function addNote() {
    if (!note.trim()) return;

    const nextNote = note.trim();
    setNotes((current) => [...current, nextNote]);
    setNote("");

    await emitWorkEvent(sessionId, {
      type: "note.added",
      payload: { preview: nextNote.slice(0, 120) },
    });
  }

  return (
    <div className="border-t bg-background p-4">
      <div className="mb-3">
        <p className="text-sm font-medium">Working notes</p>
        <p className="text-xs text-muted-foreground">
          Capture hypotheses and evidence as you go
        </p>
      </div>

      <div className="space-y-3">
        <Textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Example: inv_8f2a marked paid on processing event, then payment_failed with no rollback."
          rows={3}
        />
        <Button type="button" variant="outline" onClick={() => void addNote()}>
          Save note
        </Button>

        {notes.length > 0 && (
          <div className="space-y-2 rounded-xl border bg-muted/20 p-3">
            {notes.map((entry, index) => (
              <p key={`${entry}-${index}`} className="text-sm leading-6">
                • {entry}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

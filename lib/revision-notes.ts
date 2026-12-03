/**
 * "My Revision Sheet": passages a student saved from AI answers, kept in this browser.
 * Free of React and Next.js imports so `node --test` runs it directly.
 */

/** localStorage key holding the saved notes. */
export const REVISION_NOTES_KEY = 'mba-copilot:revision-notes';

export interface RevisionNote {
  id: string;
  /** The selected passage, as it was displayed in the answer. */
  text: string;
  /** The question the answer responded to ('' if unknown). */
  question: string;
  /** Filenames from the answer's Sources Used: they belong to the whole answer, not this passage. */
  sources: string[];
  /** ISO timestamp. */
  savedAt: string;
}

export interface NoteDraft {
  text: string;
  question: string;
  sources: string[];
}

/** Whitespace-insensitive form of a passage, to spot the same passage saved twice. */
function normalized(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function isNote(value: unknown): value is RevisionNote {
  if (!value || typeof value !== 'object') return false;
  const note = value as Record<string, unknown>;
  return (
    typeof note.id === 'string' &&
    typeof note.text === 'string' &&
    note.text.trim().length > 0 &&
    typeof note.question === 'string' &&
    Array.isArray(note.sources) &&
    note.sources.every((source) => typeof source === 'string') &&
    typeof note.savedAt === 'string'
  );
}

/** The saved notes, newest first, from a stored string; [] when missing or invalid. */
export function readNotes(raw: string | null): RevisionNote[] {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isNote).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  } catch {
    return [];
  }
}

/** The distinct, non-empty filenames of an answer's sources, in the order given. */
export function sourceNames(sources: readonly { filename: string }[] | undefined): string[] {
  return [...new Set((sources ?? []).map((source) => source.filename).filter(Boolean))];
}

/**
 * Add a note at the top of the list. The passage is kept exactly as selected, apart from
 * leading and trailing whitespace. Saving the same passage for the same question again
 * (a repeated click) changes nothing: `added` says whether the list grew.
 */
export function addNote(
  notes: readonly RevisionNote[],
  draft: NoteDraft,
  id: string,
  now: Date,
): { notes: RevisionNote[]; added: boolean } {
  const text = draft.text.trim();
  if (!text) return { notes: [...notes], added: false };
  const duplicate = notes.some(
    (note) => normalized(note.text) === normalized(text) && note.question === draft.question,
  );
  if (duplicate) return { notes: [...notes], added: false };
  const note: RevisionNote = {
    id,
    text,
    question: draft.question,
    sources: draft.sources,
    savedAt: now.toISOString(),
  };
  return { notes: [note, ...notes], added: true };
}

export function removeNote(notes: readonly RevisionNote[], id: string): RevisionNote[] {
  return notes.filter((note) => note.id !== id);
}

/** All notes as one Markdown document, newest first, ready to paste into a notes app. */
export function notesToMarkdown(notes: readonly RevisionNote[]): string {
  const parts = notes.map((note) => {
    const lines: string[] = [];
    if (note.question) lines.push(`## ${note.question.replace(/\s+/g, ' ').trim()}`, '');
    lines.push(...note.text.split('\n').map((line) => (line.trim() ? `> ${line}` : '>')));
    if (note.sources.length > 0) {
      lines.push('', `Sources for this answer: ${note.sources.join(', ')}`);
    }
    return lines.join('\n');
  });
  return ['# My Revision Sheet', ...parts].join('\n\n') + '\n';
}

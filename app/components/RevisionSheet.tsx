'use client';

import { ArrowLeft, BookmarkPlus, Check, Copy, FileText, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { notesToMarkdown, type RevisionNote } from '@/lib/revision-notes';

interface RevisionSheetProps {
  notes: RevisionNote[];
  onDelete: (id: string) => void;
  onBackToChat: () => void;
}

export default function RevisionSheet({ notes, onDelete, onBackToChat }: RevisionSheetProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(notesToMarkdown(notes));
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
    setTimeout(() => setCopyState('idle'), 2500);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <button
            onClick={onBackToChat}
            className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to chat
          </button>
          <h2 className="flex-1 text-lg font-semibold text-slate-800">My Revision Sheet</h2>
          {notes.length > 0 && (
            <button
              onClick={copyAll}
              className="flex items-center gap-2 px-3 py-2 text-sm bg-columbia-600 text-white rounded-lg hover:bg-columbia-700 transition-colors"
            >
              {copyState === 'copied' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copyState === 'copied'
                ? 'Copied'
                : copyState === 'failed'
                  ? "Couldn't copy"
                  : 'Copy all as Markdown'}
            </button>
          )}
        </div>

        {notes.length === 0 ? (
          <div className="text-center py-12">
            <BookmarkPlus className="w-12 h-12 mx-auto mb-4 text-columbia-500" />
            <p className="text-slate-600">Highlight part of an answer to save your first revision note.</p>
          </div>
        ) : (
          <ul className="space-y-4">
            {notes.map((note) => (
              <li key={note.id} className="bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm">
                {note.question && (
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                    {note.question}
                  </p>
                )}
                <p className="text-slate-700 whitespace-pre-wrap border-l-2 border-columbia-300 pl-3">
                  {note.text}
                </p>
                {note.sources.length > 0 && (
                  <div className="mt-3 text-xs text-slate-500">
                    <p className="font-semibold text-slate-600 mb-1">Sources for this answer</p>
                    <ul className="flex flex-wrap gap-x-4 gap-y-1">
                      {note.sources.map((source) => (
                        <li key={source} className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-columbia-600 flex-shrink-0" />
                          {source}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                  <span>{new Date(note.savedAt).toLocaleString()}</span>
                  <button
                    onClick={() => onDelete(note.id)}
                    className="flex items-center gap-1 text-slate-500 hover:text-red-600 transition-colors"
                    title="Delete this note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

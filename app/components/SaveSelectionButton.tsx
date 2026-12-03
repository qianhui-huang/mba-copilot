'use client';

import { BookmarkPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/** Marks the text of an AI answer; its value is the message's index. */
export const ANSWER_ATTRIBUTE = 'data-answer-index';

interface PendingSelection {
  text: string;
  answerIndex: number;
  top: number;
  left: number;
}

interface SaveSelectionButtonProps {
  /** Called with the selected text and the index of the answer it came from. */
  onSave: (text: string, answerIndex: number) => void;
}

/** The answer element an end of the selection sits in, or null. */
function answerOf(node: Node | null): Element | null {
  const element = node instanceof Element ? node : (node?.parentElement ?? null);
  return element?.closest(`[${ANSWER_ATTRIBUTE}]`) ?? null;
}

/** The current selection, if it's non-empty and lies inside a single AI answer. */
function readSelection(): PendingSelection | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const answer = answerOf(selection.anchorNode);
  if (!answer || answer !== answerOf(selection.focusNode)) return null;
  const text = selection.toString();
  if (!text.trim()) return null;
  const index = Number(answer.getAttribute(ANSWER_ATTRIBUTE));
  if (!Number.isInteger(index)) return null;
  const rect = selection.getRangeAt(0).getBoundingClientRect();
  return { text, answerIndex: index, top: rect.top, left: rect.left + rect.width / 2 };
}

/**
 * A small "Save to Revision Sheet" button that floats above a selection inside an AI answer.
 * The selected text is copied into state as the selection is made, so it is still there when
 * a click on the button clears the browser's selection.
 */
export default function SaveSelectionButton({ onSave }: SaveSelectionButtonProps) {
  const [pending, setPending] = useState<PendingSelection | null>(null);
  const pendingRef = useRef<PendingSelection | null>(null);

  useEffect(() => {
    const update = () => {
      const next = readSelection();
      // A press on the button itself blurs the selection in some browsers: keep what we had.
      if (next === null && pendingRef.current && document.activeElement?.id === 'save-selection') return;
      pendingRef.current = next;
      setPending(next);
    };
    document.addEventListener('selectionchange', update);
    // Scrolling moves the selection on screen, so the button follows it.
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      document.removeEventListener('selectionchange', update);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, []);

  if (!pending) return null;

  const save = () => {
    const chosen = pendingRef.current;
    if (!chosen) return;
    // Hide at once: a second click on the same passage has nothing to press.
    pendingRef.current = null;
    setPending(null);
    window.getSelection()?.removeAllRanges();
    onSave(chosen.text, chosen.answerIndex);
  };

  return (
    <button
      id="save-selection"
      type="button"
      // Pressing a button normally clears the selection: stop that, so it can be saved.
      onMouseDown={(e) => e.preventDefault()}
      onClick={save}
      style={{
        position: 'fixed',
        top: Math.max(8, pending.top - 44),
        left: Math.min(Math.max(pending.left, 80), window.innerWidth - 80),
        transform: 'translateX(-50%)',
      }}
      className="z-40 flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-white shadow-lg hover:bg-columbia-600 transition-colors"
    >
      <BookmarkPlus className="w-3.5 h-3.5" />
      Save to Revision Sheet
    </button>
  );
}

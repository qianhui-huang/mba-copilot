import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addNote,
  notesToMarkdown,
  readNotes,
  removeNote,
  sourceNames,
  type NoteDraft,
  type RevisionNote,
} from './revision-notes.ts';

const draft: NoteDraft = { text: 'Porter says cost leadership.', question: 'What is Porter?', sources: ['a.pdf'] };
const t1 = new Date('2026-01-01T10:00:00Z');
const t2 = new Date('2026-01-01T11:00:00Z');

test('a new note goes first and keeps the passage, question and sources', () => {
  const first = addNote([], draft, 'n1', t1);
  const second = addNote(first.notes, { ...draft, text: 'Another passage.' }, 'n2', t2);
  assert.equal(second.added, true);
  assert.deepEqual(second.notes.map((n) => n.id), ['n2', 'n1']);
  assert.deepEqual(second.notes[1], {
    id: 'n1',
    text: 'Porter says cost leadership.',
    question: 'What is Porter?',
    sources: ['a.pdf'],
    savedAt: t1.toISOString(),
  });
});

test('the passage is stored exactly as selected, paragraph breaks included', () => {
  const text = 'First paragraph.\n\nSecond paragraph.';
  assert.equal(addNote([], { ...draft, text: `  ${text}\n`  }, 'n1', t1).notes[0].text, text);
});

test('saving the same passage again for the same question is ignored', () => {
  const once = addNote([], draft, 'n1', t1);
  const twice = addNote(once.notes, { ...draft, text: '  Porter says   cost leadership. ' }, 'n2', t2);
  assert.equal(twice.added, false);
  assert.equal(twice.notes.length, 1);
});

test('the same passage from a different question is a different note', () => {
  const once = addNote([], draft, 'n1', t1);
  assert.equal(addNote(once.notes, { ...draft, question: 'Another?' }, 'n2', t2).added, true);
});

test('an empty selection is never saved', () => {
  assert.equal(addNote([], { ...draft, text: ' \n ' }, 'n1', t1).added, false);
});

test('deleting removes only that note', () => {
  const notes = addNote(addNote([], draft, 'n1', t1).notes, { ...draft, text: 'B' }, 'n2', t2).notes;
  assert.deepEqual(removeNote(notes, 'n1').map((n) => n.id), ['n2']);
});

test('stored notes load newest first, and damaged storage gives an empty list', () => {
  const old: RevisionNote = { id: 'a', text: 'x', question: '', sources: [], savedAt: t1.toISOString() };
  const recent: RevisionNote = { ...old, id: 'b', savedAt: t2.toISOString() };
  assert.deepEqual(readNotes(JSON.stringify([old, recent])).map((n) => n.id), ['b', 'a']);
  assert.deepEqual(readNotes(JSON.stringify([old, { id: 1 }, null])).map((n) => n.id), ['a']);
  assert.deepEqual(readNotes('not json'), []);
  assert.deepEqual(readNotes('{"a":1}'), []);
  assert.deepEqual(readNotes(null), []);
});

test('source names are distinct and skip blanks', () => {
  assert.deepEqual(sourceNames([{ filename: 'a.pdf' }, { filename: 'a.pdf' }, { filename: '' }, { filename: 'b.pdf' }]), [
    'a.pdf',
    'b.pdf',
  ]);
  assert.deepEqual(sourceNames(undefined), []);
});

test('Markdown export lists each note with its question and sources', () => {
  const notes = addNote(
    addNote([], draft, 'n1', t1).notes,
    { text: 'One.\n\nTwo.', question: 'Q2?', sources: [] },
    'n2',
    t2,
  ).notes;
  assert.equal(
    notesToMarkdown(notes),
    [
      '# My Revision Sheet',
      '',
      '## Q2?',
      '',
      '> One.',
      '>',
      '> Two.',
      '',
      '## What is Porter?',
      '',
      '> Porter says cost leadership.',
      '',
      'Sources for this answer: a.pdf',
      '',
    ].join('\n'),
  );
});

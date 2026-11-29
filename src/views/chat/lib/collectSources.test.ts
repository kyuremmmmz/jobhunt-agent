import { describe, expect, it } from 'vitest';
import type { UIMessage } from 'ai';
import { collectSavedNotes, collectSources } from './collectSources';

type Part = UIMessage['parts'][number];

function toolPart(toolName: string, output: unknown, input: unknown = {}): Part {
  return { type: `tool-${toolName}`, toolCallId: `${toolName}-1`, state: 'output-available', input, output } as Part;
}

const applications = toolPart('listApplications', {
  applications: [
    { source: 'application:a1', id: 'a1', company: 'Acme', role: 'Engineer' },
    { source: 'application:a2', id: 'a2', company: 'Globex', role: 'Designer' },
  ],
});

describe('collectSources', () => {
  it('makes one chip per application, labelled company and role', () => {
    expect(collectSources([applications])).toEqual([
      { kind: 'application', label: 'Acme · Engineer' },
      { kind: 'application', label: 'Globex · Designer' },
    ]);
  });

  it('renders untrusted match text as plain strings', () => {
    const matches = toolPart('listJobMatches', {
      matches: [{ source: 'match:m1', title: { untrusted: 'Dev' }, company: { untrusted: 'Initech' } }],
    });
    expect(collectSources([matches])).toEqual([{ kind: 'match', label: 'Initech · Dev' }]);
  });

  it('adds a preferences chip, also when preferences are empty', () => {
    const prefs = toolPart('getPreferences', { source: 'preferences', empty: true });
    expect(collectSources([prefs])).toEqual([{ kind: 'preferences', label: 'Preferences' }]);
  });

  it('adds a note chip for a knowledge_read result, named after the page', () => {
    const read = toolPart('knowledge_read', { page: { name: 'Acme', ref: 'x#companies/acme' } });
    expect(collectSources([read])).toEqual([{ kind: 'note', label: 'Acme' }]);
  });

  it('dedupes repeated reads of the same source', () => {
    expect(collectSources([applications, applications])).toHaveLength(2);
  });

  it('ignores tools without source, failed reads, unfinished calls and text', () => {
    const parts = [
      toolPart('matchJob', { matchScore: 80 }),
      toolPart('listApplications', { error: 'UNAVAILABLE' }),
      toolPart('knowledge_read', { error: 'not found' }),
      { type: 'tool-listApplications', toolCallId: 'x', state: 'input-available', input: {} } as Part,
      { type: 'text', text: 'resume' } as Part,
    ];
    expect(collectSources(parts)).toEqual([]);
  });
});

describe('collectSavedNotes', () => {
  it('names the page for a knowledge_page write', () => {
    const write = toolPart('knowledge_page', { page: { name: 'Acme' } }, { op: 'write', name: 'Acme' });
    expect(collectSavedNotes([write])).toEqual(['Acme']);
  });

  it('names the page from the input for a knowledge_note add', () => {
    const note = toolPart('knowledge_note', { note: { id: 'n1' }, page: 'p-id' }, { op: 'add', page: 'user#companies/acme' });
    expect(collectSavedNotes([note])).toEqual(['companies/acme']);
  });

  it('ignores move, merge, delete, remove and failed writes, and dedupes', () => {
    const parts = [
      toolPart('knowledge_page', { page: { name: 'A' } }, { op: 'delete' }),
      toolPart('knowledge_page', { error: 'nope' }, { op: 'write' }),
      toolPart('knowledge_note', { ok: true }, { op: 'remove', note: 'n' }),
      toolPart('knowledge_page', { page: { name: 'B' } }, { op: 'write' }),
      toolPart('knowledge_page', { page: { name: 'B' } }, { op: 'write' }),
    ];
    expect(collectSavedNotes(parts)).toEqual(['B']);
  });
});

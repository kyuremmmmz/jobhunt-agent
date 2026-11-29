import { describe, expect, it } from 'vitest';
import type { ToolUIPart, UIMessage } from 'ai';
import { approvalRequestOf, hasPendingApproval } from './approvalRequest';

function part(type: string, state: string, input: unknown, approval?: { id: string; approved?: boolean }): ToolUIPart {
  return { type, toolCallId: 'call_1', state, input, approval } as unknown as ToolUIPart;
}

const LAST = { isLastMessage: true };

function message(role: 'user' | 'assistant', parts: unknown[]): UIMessage {
  return { id: `${role}-${parts.length}`, role, parts } as UIMessage;
}

describe('approvalRequestOf', () => {
  it('names the job from the first line of the posting for matchJob', () => {
    const request = approvalRequestOf(LAST, part('tool-matchJob', 'approval-requested', { candidateProfile: 'me', jobPosting: '\n  Senior Dev   at Acme \nRequirements…' }, { id: 'run::call_1' }),
    );
    expect(request).toEqual({
      approvalId: 'run::call_1',
      title: 'Score and save this match?',
      detail: 'Senior Dev at Acme',
      answer: null,
      expired: false,
    });
  });

  it('marks a card outside the last message expired, answered or not', () => {
    const earlier = { isLastMessage: false };
    const waiting = approvalRequestOf(earlier, part('tool-matchJob', 'approval-requested', { jobPosting: 'Dev' }, { id: 'a' }));
    expect(waiting?.expired).toBe(true);
    const answered = approvalRequestOf(earlier, part('tool-matchJob', 'approval-responded', { jobPosting: 'Dev' }, { id: 'a', approved: true }));
    expect(answered?.expired).toBe(true);
  });

  it('caps a long posting line and keeps model text as plain text', () => {
    const line = `<b>${'x'.repeat(200)}</b>`;
    const request = approvalRequestOf(LAST, part('tool-matchJob', 'approval-requested', { jobPosting: line }, { id: 'a' }));
    expect(request?.detail).toHaveLength(80);
    expect(request?.detail.startsWith('<b>xxx')).toBe(true);
    expect(request?.detail.endsWith('…')).toBe(true);
  });

  it('falls back when the posting is missing', () => {
    const request = approvalRequestOf(LAST, part('tool-matchJob', 'approval-requested', {}, { id: 'a' }));
    expect(request?.detail).toBe('This job posting');
  });

  it('names the page and the action for knowledge_page', () => {
    const del = approvalRequestOf(LAST, part('tool-knowledge_page', 'approval-requested', { op: 'delete', page: 'companies/acme' }, { id: 'a' }));
    expect(del).toMatchObject({ title: 'Delete this memory page?', detail: 'companies/acme' });
    const merge = approvalRequestOf(LAST, part('tool-knowledge_page', 'approval-requested', { op: 'merge', page: 'acme-inc', into: 'companies/acme' }, { id: 'a' }));
    expect(merge).toMatchObject({ title: 'Merge this memory page?', detail: 'acme-inc into companies/acme' });
    const move = approvalRequestOf(LAST, part('tool-knowledge_page', 'approval-requested', { op: 'move', page: 'acme', parent: 'companies' }, { id: 'a' }));
    expect(move).toMatchObject({ title: 'Move this memory page?', detail: 'acme to companies' });
  });

  it('asks to remove a note, showing the note', () => {
    const request = approvalRequestOf(LAST, part('tool-knowledge_note', 'approval-requested', { op: 'remove', note: 'note_123' }, { id: 'a' }));
    expect(request).toMatchObject({ title: 'Remove this note?', detail: 'note_123' });
    const unnamed = approvalRequestOf(LAST, part('tool-knowledge_note', 'approval-requested', { op: 'remove' }, { id: 'a' }));
    expect(unnamed).toMatchObject({ title: 'Remove this note?', detail: 'A saved note' });
  });

  it('asks to change the resume page, showing the page', () => {
    const request = approvalRequestOf(LAST, part('tool-knowledge_page', 'approval-requested', { op: 'write', page: 'resource:user_1#resume', body: 'x' }, { id: 'a' }));
    expect(request).toMatchObject({ title: 'Change your resume page?', detail: 'resource:user_1#resume' });
  });

  it('reports the answer once the user has responded', () => {
    const approved = approvalRequestOf(LAST, part('tool-matchJob', 'approval-responded', { jobPosting: 'Dev' }, { id: 'a', approved: true }));
    expect(approved?.answer).toBe('approved');
    const declined = approvalRequestOf(LAST, part('tool-matchJob', 'approval-responded', { jobPosting: 'Dev' }, { id: 'a', approved: false }));
    expect(declined?.answer).toBe('declined');
  });

  it('is null for parts that are not waiting on approval', () => {
    expect(approvalRequestOf(LAST, part('tool-matchJob', 'output-available', { jobPosting: 'Dev' }))).toBeNull();
    expect(approvalRequestOf(LAST, part('tool-matchJob', 'output-denied', { jobPosting: 'Dev' }, { id: 'a', approved: false }))).toBeNull();
  });
});

describe('hasPendingApproval', () => {
  const waiting = part('tool-matchJob', 'approval-requested', { jobPosting: 'Dev' }, { id: 'a' });
  const answered = part('tool-matchJob', 'approval-responded', { jobPosting: 'Dev' }, { id: 'a', approved: true });
  const done = part('tool-matchJob', 'output-available', { jobPosting: 'Dev' });

  it('is true while the last assistant message has an unanswered approval (composer locked)', () => {
    expect(hasPendingApproval([message('user', []), message('assistant', [{ type: 'text', text: 'ok' }, waiting])])).toBe(true);
  });

  it('is false once answered, finished, or when the approval is not in the last message', () => {
    expect(hasPendingApproval([message('assistant', [answered])])).toBe(false);
    expect(hasPendingApproval([message('assistant', [done])])).toBe(false);
    expect(hasPendingApproval([message('assistant', [waiting]), message('user', [])])).toBe(false);
    expect(hasPendingApproval([])).toBe(false);
  });
});

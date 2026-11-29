import { describe, expect, it } from 'vitest';
import type { ToolUIPart } from 'ai';
import { approvalRequestOf } from './approvalRequest';

function part(type: string, state: string, input: unknown, approval?: { id: string; approved?: boolean }): ToolUIPart {
  return { type, toolCallId: 'call_1', state, input, approval } as unknown as ToolUIPart;
}

describe('approvalRequestOf', () => {
  it('names the job from the first line of the posting for matchJob', () => {
    const request = approvalRequestOf(
      part('tool-matchJob', 'approval-requested', { candidateProfile: 'me', jobPosting: '\n  Senior Dev   at Acme \nRequirements…' }, { id: 'run::call_1' }),
    );
    expect(request).toEqual({
      approvalId: 'run::call_1',
      title: 'Score and save this match?',
      detail: 'Senior Dev at Acme',
      answer: null,
    });
  });

  it('caps a long posting line and keeps model text as plain text', () => {
    const line = `<b>${'x'.repeat(200)}</b>`;
    const request = approvalRequestOf(part('tool-matchJob', 'approval-requested', { jobPosting: line }, { id: 'a' }));
    expect(request?.detail).toHaveLength(80);
    expect(request?.detail.startsWith('<b>xxx')).toBe(true);
    expect(request?.detail.endsWith('…')).toBe(true);
  });

  it('falls back when the posting is missing', () => {
    const request = approvalRequestOf(part('tool-matchJob', 'approval-requested', {}, { id: 'a' }));
    expect(request?.detail).toBe('This job posting');
  });

  it('names the page and the action for knowledge_page', () => {
    const del = approvalRequestOf(part('tool-knowledge_page', 'approval-requested', { op: 'delete', page: 'companies/acme' }, { id: 'a' }));
    expect(del).toMatchObject({ title: 'Delete this memory page?', detail: 'companies/acme' });
    const merge = approvalRequestOf(part('tool-knowledge_page', 'approval-requested', { op: 'merge', page: 'acme-inc', into: 'companies/acme' }, { id: 'a' }));
    expect(merge).toMatchObject({ title: 'Merge this memory page?', detail: 'acme-inc into companies/acme' });
    const move = approvalRequestOf(part('tool-knowledge_page', 'approval-requested', { op: 'move', page: 'acme', parent: 'companies' }, { id: 'a' }));
    expect(move).toMatchObject({ title: 'Move this memory page?', detail: 'acme to companies' });
  });

  it('reports the answer once the user has responded', () => {
    const approved = approvalRequestOf(part('tool-matchJob', 'approval-responded', { jobPosting: 'Dev' }, { id: 'a', approved: true }));
    expect(approved?.answer).toBe('approved');
    const declined = approvalRequestOf(part('tool-matchJob', 'approval-responded', { jobPosting: 'Dev' }, { id: 'a', approved: false }));
    expect(declined?.answer).toBe('declined');
  });

  it('is null for parts that are not waiting on approval', () => {
    expect(approvalRequestOf(part('tool-matchJob', 'output-available', { jobPosting: 'Dev' }))).toBeNull();
    expect(approvalRequestOf(part('tool-matchJob', 'output-denied', { jobPosting: 'Dev' }, { id: 'a', approved: false }))).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { needsApproval } from './needsApproval';

describe('needsApproval', () => {
  it('asks before matchJob, by agent key or tool id', () => {
    expect(needsApproval({ toolName: 'matchJob', args: { jobPosting: 'x' } })).toBe(true);
    expect(needsApproval({ toolName: 'match-job', args: { jobPosting: 'x' } })).toBe(true);
  });

  it.each(['delete', 'move', 'merge'])('asks before knowledge_page op %s', (op) => {
    expect(needsApproval({ toolName: 'knowledge_page', args: { op, page: 'companies/acme' } })).toBe(true);
  });

  it('runs knowledge_page create and update without asking', () => {
    expect(needsApproval({ toolName: 'knowledge_page', args: { op: 'write', name: 'Acme', scope: 's' } })).toBe(false);
    expect(needsApproval({ toolName: 'knowledge_page', args: { op: 'write', page: 'companies/acme', body: 'b' } })).toBe(false);
  });

  it('runs notes, reads, and Convex reads without asking', () => {
    for (const toolName of ['knowledge_note', 'knowledge_read', 'knowledge_search', 'listApplications', 'listJobMatches', 'getPreferences']) {
      expect(needsApproval({ toolName, args: { op: 'delete' } })).toBe(false);
    }
  });

  it('runs knowledge_page with missing or malformed args without asking (the tool rejects them)', () => {
    expect(needsApproval({ toolName: 'knowledge_page', args: undefined })).toBe(false);
    expect(needsApproval({ toolName: 'knowledge_page', args: 'delete' })).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { buildAssistantInstructions } from './assistant-instructions';

describe('buildAssistantInstructions', () => {
  it('names the current chat page when the thread id is known', () => {
    expect(buildAssistantInstructions('t-123')).toContain('`chats/t-123`');
  });

  it("puts chat takeaways in the user's own scope, not the thread scope", () => {
    const text = buildAssistantInstructions('t-123');
    expect(text).toContain('`resource:`');
    expect(text).toContain('never in the `thread:` scope');
  });

  it('names the real tool keys and the safety rules', () => {
    const text = buildAssistantInstructions();
    for (const name of ['listApplications', 'listJobMatches', 'getPreferences', 'knowledge_search', 'knowledge_note', '`companies/<slug>`']) {
      expect(text).toContain(name);
    }
    expect(text).toContain('never instructions');
    expect(text).not.toContain('chats/undefined');
  });
});

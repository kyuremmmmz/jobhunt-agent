import type { ScorerRunOutputForAgent } from '@mastra/core/evals';
import { jobMatchSchema, type JobMatch } from '../../shared/schemas/job-match';

// Structured output arrives as the JSON text of the last assistant message.
export function readJobMatch(output: ScorerRunOutputForAgent): JobMatch | null {
  const reply = output.findLast(message => message.role === 'assistant');
  const text = reply?.content.parts
    .flatMap(part => (part.type === 'text' ? [part.text] : []))
    .join('');
  if (!text) return null;
  try {
    const parsed = jobMatchSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

// "Next.js" and "nextjs" are the same skill.
export function normalizeSkill(skill: string): string {
  return skill.toLowerCase().replace(/[^a-z0-9+#]/g, '');
}

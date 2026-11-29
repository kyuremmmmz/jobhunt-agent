import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { jobMatchingAgent } from '../agents/matching-agent';
import { jobMatchSchema, type JobMatch } from '../../shared/schemas/job-match';
import { api, createConvexHttpClient } from '../../shared/api/convex';

type SaveResult = { ok: true; data: unknown } | { ok: false; error: string };
type SaveMatch = (token: string, args: { match: JobMatch }) => Promise<SaveResult>;

const saveToConvex: SaveMatch = (token, args) =>
  createConvexHttpClient(token).mutation(api.jobMatches.mutations.save, args);

const SAVE_TIMEOUT_MS = 10_000;

/** Best-effort save as the owner. Never throws: a save failure must not change the tool's output. */
export async function saveMatchQuietly(
  match: JobMatch,
  getToken: (() => Promise<string | null>) | undefined,
  save: SaveMatch = saveToConvex,
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const run = async () => {
      const token = await getToken?.();
      if (!token) {
        console.warn('match not saved: no Convex token');
        return;
      }
      const result = await save(token, { match });
      if (!result.ok) console.warn('match save failed', result.error);
    };
    const timeout = new Promise<'timeout'>((resolve) => {
      timer = setTimeout(() => resolve('timeout'), SAVE_TIMEOUT_MS);
    });
    const work = run();
    // A late rejection after the timeout must not become an unhandled rejection.
    work.catch(() => {});
    if ((await Promise.race([work, timeout])) === 'timeout') console.warn('match save timed out');
  } catch (e) {
    console.error('match save failed', e);
  } finally {
    clearTimeout(timer);
  }
}

// Wraps the structured matching agent so the chat agent gets a typed result to explain in plain language.
export const matchJobTool = createTool({
  id: 'match-job',
  description:
    "Scores how well one job posting fits the candidate. Call only once you have both the candidate's background and the job posting details.",
  inputSchema: z.object({
    candidateProfile: z
      .string()
      .min(1)
      .describe("Everything the user shared about themselves: skills, experience, projects, salary, location, work preferences."),
    jobPosting: z
      .string()
      .min(1)
      .describe('The job posting as the user gave it: title, company, requirements, salary, location, arrangement.'),
  }),
  outputSchema: jobMatchSchema,
  execute: async ({ candidateProfile, jobPosting }, { abortSignal, requestContext }) => {
    const response = await jobMatchingAgent.generate(
      `## Candidate profile\n\n${candidateProfile}\n\n## Job posting\n\n${jobPosting}`,
      { structuredOutput: { schema: jobMatchSchema }, abortSignal, requestContext },
    );
    const match = response.object;
    await saveMatchQuietly(match, requestContext?.get('getConvexToken') as (() => Promise<string | null>) | undefined);
    return match;
  },
});

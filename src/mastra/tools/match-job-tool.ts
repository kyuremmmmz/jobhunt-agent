import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { jobMatchingAgent } from '../agents/matching-agent';
import { jobMatchSchema } from '../../shared/schemas/job-match';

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
  execute: async ({ candidateProfile, jobPosting }, { abortSignal }) => {
    const response = await jobMatchingAgent.generate(
      `## Candidate profile\n\n${candidateProfile}\n\n## Job posting\n\n${jobPosting}`,
      { structuredOutput: { schema: jobMatchSchema }, abortSignal },
    );
    return response.object;
  },
});

import { paginationOptsValidator, paginationResultValidator } from 'convex/server';
import { query } from '../_generated/server';
import { getOwner } from '../lib/auth';
import { toJobPostingCard } from './mappers';
import { jobPostingCard, type JobPostingCardPage } from './model';

// Paginated, so it returns the raw page shape usePaginatedQuery needs (AGENTS.md rule 8 exception).
const EMPTY_PAGE: JobPostingCardPage = {
  page: [],
  isDone: true,
  continueCursor: '',
};

export const list = query({
  args: { paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(jobPostingCard),
  handler: async (ctx, { paginationOpts }): Promise<JobPostingCardPage> => {
    const owner = await getOwner(ctx);
    if (!owner) return EMPTY_PAGE;

    const result = await ctx.db
      .query('jobPostings')
      .withIndex('by_postedAt')
      .order('desc')
      .paginate(paginationOpts);

    return {
      ...result,
      page: result.page.map(toJobPostingCard),
    };
  },
});

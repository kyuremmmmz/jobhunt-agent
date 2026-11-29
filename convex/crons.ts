import { cronJobs } from 'convex/server';
import { internal } from './_generated/api';

const crons = cronJobs();

crons.interval(
  'fetch freehire job postings',
  { hours: 6 },
  internal.jobPostings.actions.fetchFromFreehire,
  {},
);

crons.interval(
  'delete expired job postings',
  { hours: 24 },
  internal.jobPostings.mutations.deleteExpired,
  {},
);

export default crons;

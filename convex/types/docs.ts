import type { Doc, Id } from '../_generated/dataModel';

export type JobMatchDoc = Doc<'jobMatches'>;
export type ApplicationDoc = Doc<'applications'>;
export type ApplicationInterview = NonNullable<ApplicationDoc['interview']>;
export type JobMatchId = Id<'jobMatches'>;

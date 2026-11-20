import type { JobMatchResult } from '../model/types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** Tool output arrives as unknown on the client; check the fields the card reads before rendering it. */
export function isJobMatchResult(value: unknown): value is JobMatchResult {
  if (!isRecord(value) || !isRecord(value.criteria) || !isRecord(value.applicationReadiness)) return false;
  return (
    typeof value.jobId === 'string' &&
    typeof value.matchScore === 'number' &&
    ['ELIGIBLE', 'POTENTIALLY_ELIGIBLE', 'NOT_ELIGIBLE'].includes(value.eligibility as string) &&
    ['HIGH', 'MEDIUM', 'LOW'].includes(value.confidence as string) &&
    isStringList(value.matchedSkills) &&
    isStringList(value.missingRequiredSkills) &&
    isStringList(value.missingPreferredSkills) &&
    isStringList(value.applicationReadiness.clarificationsNeeded)
  );
}

import { ConvexHttpClient } from 'convex/browser';

import type { Id } from '../../../../convex/_generated/dataModel';

export { api } from '../../../../convex/_generated/api';

// Document ids as the app passes them back to Convex. The app keeps ids as plain
// strings; these mark the one place a string becomes an id again.
export type JobMatchId = Id<'jobMatches'>;
export type ApplicationId = Id<'applications'>;
export type StorageId = Id<'_storage'>;

/** New client per call so one request's auth token never leaks into another. */
export function createConvexHttpClient(token: string): ConvexHttpClient {
  const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  client.setAuth(token);
  return client;
}

import { ConvexHttpClient } from 'convex/browser';

export { api } from '../../../../convex/_generated/api';

/** New client per call so one request's auth token never leaks into another. */
export function createConvexHttpClient(token: string): ConvexHttpClient {
  const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  client.setAuth(token);
  return client;
}

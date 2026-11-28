import { v } from 'convex/values';

export const nullableString = v.union(v.string(), v.null());

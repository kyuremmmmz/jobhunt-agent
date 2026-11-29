/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as applications_mappers from "../applications/mappers.js";
import type * as applications_model from "../applications/model.js";
import type * as applications_mutations from "../applications/mutations.js";
import type * as applications_queries from "../applications/queries.js";
import type * as crons from "../crons.js";
import type * as dashboard_mappers from "../dashboard/mappers.js";
import type * as dashboard_model from "../dashboard/model.js";
import type * as dashboard_queries from "../dashboard/queries.js";
import type * as http from "../http.js";
import type * as integrations_freehire_freehire from "../integrations/freehire/freehire.js";
import type * as integrations_freehire_mappers from "../integrations/freehire/mappers.js";
import type * as integrations_freehire_model from "../integrations/freehire/model.js";
import type * as jobMatches_mappers from "../jobMatches/mappers.js";
import type * as jobMatches_model from "../jobMatches/model.js";
import type * as jobMatches_mutations from "../jobMatches/mutations.js";
import type * as jobMatches_queries from "../jobMatches/queries.js";
import type * as jobPostings_actions from "../jobPostings/actions.js";
import type * as jobPostings_mappers from "../jobPostings/mappers.js";
import type * as jobPostings_model from "../jobPostings/model.js";
import type * as jobPostings_mutations from "../jobPostings/mutations.js";
import type * as jobPostings_queries from "../jobPostings/queries.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_result from "../lib/result.js";
import type * as lib_validators from "../lib/validators.js";
import type * as settings_mappers from "../settings/mappers.js";
import type * as settings_model from "../settings/model.js";
import type * as settings_mutations from "../settings/mutations.js";
import type * as settings_queries from "../settings/queries.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "applications/mappers": typeof applications_mappers;
  "applications/model": typeof applications_model;
  "applications/mutations": typeof applications_mutations;
  "applications/queries": typeof applications_queries;
  crons: typeof crons;
  "dashboard/mappers": typeof dashboard_mappers;
  "dashboard/model": typeof dashboard_model;
  "dashboard/queries": typeof dashboard_queries;
  http: typeof http;
  "integrations/freehire/freehire": typeof integrations_freehire_freehire;
  "integrations/freehire/mappers": typeof integrations_freehire_mappers;
  "integrations/freehire/model": typeof integrations_freehire_model;
  "jobMatches/mappers": typeof jobMatches_mappers;
  "jobMatches/model": typeof jobMatches_model;
  "jobMatches/mutations": typeof jobMatches_mutations;
  "jobMatches/queries": typeof jobMatches_queries;
  "jobPostings/actions": typeof jobPostings_actions;
  "jobPostings/mappers": typeof jobPostings_mappers;
  "jobPostings/model": typeof jobPostings_model;
  "jobPostings/mutations": typeof jobPostings_mutations;
  "jobPostings/queries": typeof jobPostings_queries;
  "lib/auth": typeof lib_auth;
  "lib/result": typeof lib_result;
  "lib/validators": typeof lib_validators;
  "settings/mappers": typeof settings_mappers;
  "settings/model": typeof settings_model;
  "settings/mutations": typeof settings_mutations;
  "settings/queries": typeof settings_queries;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};

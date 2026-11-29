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
import type * as crons from "../crons.js";
import type * as dashboard_mappers from "../dashboard/mappers.js";
import type * as dashboard_model from "../dashboard/model.js";
import type * as dashboard_queries from "../dashboard/queries.js";
import type * as http from "../http.js";
import type * as integrations_contract from "../integrations/contract.js";
import type * as integrations_freehire_freehire from "../integrations/freehire/freehire.js";
import type * as integrations_freehire_mappers from "../integrations/freehire/mappers.js";
import type * as integrations_freehire_model from "../integrations/freehire/model.js";
import type * as integrations_mappers from "../integrations/mappers.js";
import type * as jobMatches_mappers from "../jobMatches/mappers.js";
import type * as jobMatches_model from "../jobMatches/model.js";
import type * as jobMatches_mutations from "../jobMatches/mutations.js";
import type * as jobPostings_actions from "../jobPostings/actions.js";
import type * as jobPostings_model from "../jobPostings/model.js";
import type * as jobPostings_mutations from "../jobPostings/mutations.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_result from "../lib/result.js";
import type * as lib_validators from "../lib/validators.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "applications/mappers": typeof applications_mappers;
  "applications/model": typeof applications_model;
  crons: typeof crons;
  "dashboard/mappers": typeof dashboard_mappers;
  "dashboard/model": typeof dashboard_model;
  "dashboard/queries": typeof dashboard_queries;
  http: typeof http;
  "integrations/contract": typeof integrations_contract;
  "integrations/freehire/freehire": typeof integrations_freehire_freehire;
  "integrations/freehire/mappers": typeof integrations_freehire_mappers;
  "integrations/freehire/model": typeof integrations_freehire_model;
  "integrations/mappers": typeof integrations_mappers;
  "jobMatches/mappers": typeof jobMatches_mappers;
  "jobMatches/model": typeof jobMatches_model;
  "jobMatches/mutations": typeof jobMatches_mutations;
  "jobPostings/actions": typeof jobPostings_actions;
  "jobPostings/model": typeof jobPostings_model;
  "jobPostings/mutations": typeof jobPostings_mutations;
  "lib/auth": typeof lib_auth;
  "lib/result": typeof lib_result;
  "lib/validators": typeof lib_validators;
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

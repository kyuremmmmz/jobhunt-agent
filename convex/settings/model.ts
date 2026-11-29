import { v, type Infer } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';

export type SettingsDoc = Doc<'settings'>;
export type StorageId = Id<'_storage'>;

export const workArrangement = v.union(
  v.literal('REMOTE'),
  v.literal('HYBRID'),
  v.literal('ONSITE'),
);

export const notificationPrefs = v.object({
  newMatches: v.boolean(),
  interviewReminders: v.boolean(),
  weeklySummary: v.boolean(),
});

// Everything the Save button sends. The resume is uploaded separately.
export const settingsInput = v.object({
  fullName: v.string(),
  headline: v.string(),
  location: v.string(),
  targetRoles: v.string(),
  preferredLocations: v.string(),
  arrangements: v.array(workArrangement),
  // Raw text; empty means salary is left out of match scoring.
  minSalary: v.string(),
  notifications: notificationPrefs,
});

export const storedResume = v.object({
  storageId: v.id('_storage'),
  fileName: v.string(),
  updatedAt: v.string(),
});

// What the client sees: never the storage id.
export const resumeFile = v.object({
  fileName: v.string(),
  updatedAt: v.string(),
});

// Server-only: a short-lived download link for the signed-in user's own resume.
export const resumeDownload = v.object({
  url: v.string(),
  fileName: v.string(),
  contentType: v.string(),
  // When this file was set; tells the server which upload a copy of the text came from.
  updatedAt: v.string(),
});

export const settingsView = settingsInput.extend({
  resume: v.union(resumeFile, v.null()),
});

export const setResumeArgs = v.object({
  storageId: v.id('_storage'),
  fileName: v.string(),
});

export type SettingsInput = Infer<typeof settingsInput>;
export type SettingsView = Infer<typeof settingsView>;
export type StoredResume = Infer<typeof storedResume>;
export type ResumeDownload = Infer<typeof resumeDownload>;

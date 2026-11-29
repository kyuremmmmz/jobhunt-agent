import type { ResumeDownload, SettingsDoc, SettingsView, StoredResume } from './model';

export function toSettingsView(doc: SettingsDoc): SettingsView {
  return {
    fullName: doc.fullName,
    headline: doc.headline,
    location: doc.location,
    targetRoles: doc.targetRoles,
    preferredLocations: doc.preferredLocations,
    arrangements: doc.arrangements,
    minSalary: doc.minSalary,
    notifications: doc.notifications,
    resume: doc.resume
      ? {
          fileName: doc.resume.fileName,
          updatedAt: doc.resume.updatedAt,
        }
      : null,
  };
}

export function toResumeDownload(
  url: string,
  resume: StoredResume,
  contentType: string,
): ResumeDownload {
  return {
    url,
    fileName: resume.fileName,
    contentType,
    updatedAt: resume.updatedAt,
  };
}

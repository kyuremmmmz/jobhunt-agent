// Mirrors settingsView in convex/settings/model.ts.
export type WorkArrangement = 'REMOTE' | 'HYBRID' | 'ONSITE';

export type NotificationKey = 'newMatches' | 'interviewReminders' | 'weeklySummary';

export type ResumeFile = {
  fileName: string;
  updatedAt: string;
};

export type Settings = {
  fullName: string;
  headline: string;
  location: string;
  resume: ResumeFile | null;
  targetRoles: string;
  preferredLocations: string;
  arrangements: WorkArrangement[];
  // Raw input; empty means salary is left out of match scoring.
  minSalary: string;
  notifications: Record<NotificationKey, boolean>;
};

/** What the Save button sends; the resume is uploaded on its own. */
export type SettingsInput = Omit<Settings, 'resume'>;

export type ResumeUploadOutcome = 'saved' | 'invalid' | 'failed';

/** Whether the assistant has the resume text: ready, no resume, or a file it cannot read. */
export type BrainResumeStatus = 'ready' | 'missing' | 'unreadable';

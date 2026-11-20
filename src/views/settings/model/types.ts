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

export type SettingsErrors = Partial<Record<'fullName' | 'minSalary' | 'arrangements', string>>;

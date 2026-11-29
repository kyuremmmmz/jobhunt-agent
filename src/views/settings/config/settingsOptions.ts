import type { NotificationKey, Settings, WorkArrangement } from '@/entities/settings';

// Blank profile until settings are stored in Convex.
export const EMPTY_SETTINGS: Settings = {
  fullName: '',
  headline: '',
  location: '',
  resume: null,
  targetRoles: '',
  preferredLocations: '',
  arrangements: [],
  minSalary: '',
  notifications: {
    newMatches: true,
    interviewReminders: true,
    weeklySummary: false,
  },
};

export const WORK_ARRANGEMENTS: { value: WorkArrangement; label: string }[] = [
  { value: 'REMOTE', label: 'Remote' },
  { value: 'HYBRID', label: 'Hybrid' },
  { value: 'ONSITE', label: 'On-site' },
];

export const NOTIFICATION_OPTIONS: { key: NotificationKey; label: string; description: string }[] = [
  { key: 'newMatches', label: 'New matches', description: 'When a role scores 80% or higher against your resume.' },
  { key: 'interviewReminders', label: 'Interview reminders', description: 'The day before and one hour before each interview.' },
  { key: 'weeklySummary', label: 'Weekly summary', description: 'Monday recap of applications and next steps.' },
];

export const RESUME_ACCEPT = '.pdf,.doc,.docx';

// Matches the server limit in convex/settings/mutations.ts.
export const RESUME_MAX_BYTES = 5 * 1024 * 1024;

import type { NotificationKey, Settings, WorkArrangement } from '../model/types';

// Fictional sample profile shown until the backend is connected.
export const DEMO_SETTINGS: Settings = {
  fullName: 'Alex Rivera',
  headline: 'Frontend engineer · 6 years with React and TypeScript',
  location: 'Manila, Philippines',
  resume: { fileName: 'alex-rivera-resume.pdf', updatedAt: '2026-11-12T09:15:00+08:00' },
  targetRoles: 'Senior frontend engineer, Full-stack engineer',
  preferredLocations: 'Remote (Philippines), Metro Manila',
  arrangements: ['REMOTE', 'HYBRID'],
  minSalary: '',
  notifications: { newMatches: true, interviewReminders: true, weeklySummary: false },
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

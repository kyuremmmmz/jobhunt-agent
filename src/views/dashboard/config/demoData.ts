import type { DashboardData } from '../model/types';

// Fictional sample content shown until the backend is connected.
export const DEMO_DASHBOARD: DashboardData = {
  isDemo: true,
  stats: {
    matchesToReview: 24,
    newMatchesToday: 4,
    applications: 12,
    activeApplications: 3,
    interviews: 2,
    savedJobs: 8,
    savedJobsExpiring: 4,
  },
  topMatches: [
    { id: 'm1', title: 'Senior Product Designer', company: 'Nebula Systems', workArrangement: 'Remote', salary: '$140k – $180k', matchScore: 94, eligibility: 'ELIGIBLE' },
    { id: 'm2', title: 'Frontend Engineer (React)', company: 'CloudScale', workArrangement: 'Hybrid (SF)', salary: '$155k+', matchScore: 88, eligibility: 'POTENTIALLY_ELIGIBLE' },
    { id: 'm3', title: 'UX Lead', company: 'Vertex Labs', workArrangement: 'Remote', salary: null, matchScore: 82, eligibility: 'ELIGIBLE' },
  ],
  interviews: [
    { id: 'i1', title: 'Technical round', company: 'Nebula Systems', startsAt: '2026-11-24T10:30:00+08:00', endsAt: '2026-11-24T11:30:00+08:00', timeZone: 'Asia/Manila' },
    { id: 'i2', title: 'Design critique', company: 'Vertex Labs', startsAt: '2026-11-27T14:00:00+08:00', endsAt: '2026-11-27T15:00:00+08:00', timeZone: 'Asia/Manila' },
  ],
  applications: [
    { id: 'a1', role: 'Frontend Engineer', company: 'CloudScale', stage: 'INTERVIEWING' },
    { id: 'a2', role: 'Senior Product Designer', company: 'Nebula Systems', stage: 'SCREENING' },
    { id: 'a3', role: 'Design Lead', company: 'Echo Labs', stage: 'APPLIED' },
  ],
  companion: {
    tip: 'Your experience with design systems fits the Senior Product Designer role at Nebula Systems. Consider highlighting your Figma plugin work before you apply.',
    quickActions: ['Draft a cover letter for Nebula Systems', 'Review common interview questions'],
  },
};

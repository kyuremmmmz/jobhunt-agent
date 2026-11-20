import type { ApplicationDetail } from '@/entities/application';

// Fictional sample content shown until the backend is connected.
export const DEMO_APPLICATIONS: ApplicationDetail[] = [
  {
    id: 'a1',
    role: 'Senior Product Designer',
    company: 'Nebula Systems',
    stage: 'INTERVIEWING',
    appliedAt: '2026-11-02T09:00:00+08:00',
    nextAction: { label: 'Prep technical round', dueAt: '2026-11-23T18:00:00+08:00' },
    interview: {
      id: 'i1',
      title: 'Technical round (video)',
      company: 'Nebula Systems',
      startsAt: '2026-11-24T10:30:00+08:00',
      endsAt: '2026-11-24T11:30:00+08:00',
      timeZone: 'Asia/Manila',
      meetingUrl: 'https://example.com/meet/nebula',
    },
    checklist: [
      { id: 'c1', label: 'Review their current design system', done: false },
      { id: 'c2', label: 'Prepare two case studies for the presentation', done: true },
      { id: 'c3', label: 'Draft questions for the hiring manager', done: false },
    ],
    timeline: [
      { id: 't3', label: 'Interview scheduled', at: '2026-11-07T15:00:00+08:00' },
      { id: 't2', label: 'Passed screening', at: '2026-11-05T11:00:00+08:00' },
      { id: 't1', label: 'Applied', at: '2026-11-02T09:00:00+08:00' },
    ],
  },
  {
    id: 'a2',
    role: 'Frontend Engineer',
    company: 'CloudScale',
    stage: 'APPLIED',
    appliedAt: '2026-11-05T14:00:00+08:00',
    nextAction: { label: 'Follow up with recruiter', dueAt: '2026-11-25T10:00:00+08:00' },
    interview: null,
    checklist: [],
    timeline: [{ id: 't1', label: 'Applied', at: '2026-11-05T14:00:00+08:00' }],
  },
  {
    id: 'a3',
    role: 'UX Lead',
    company: 'Vertex Labs',
    stage: 'PREPARING',
    appliedAt: null,
    nextAction: { label: 'Draft cover letter', dueAt: '2026-11-22T18:00:00+08:00' },
    interview: null,
    checklist: [
      { id: 'c1', label: 'Tailor resume to the leadership requirements', done: false },
      { id: 'c2', label: 'Draft cover letter', done: false },
    ],
    timeline: [{ id: 't1', label: 'Added to tracker', at: '2026-11-09T08:00:00+08:00' }],
  },
  {
    id: 'a4',
    role: 'Full Stack Developer',
    company: 'Echo Tech',
    stage: 'SAVED',
    appliedAt: null,
    nextAction: { label: 'Review match', dueAt: null },
    interview: null,
    checklist: [],
    timeline: [{ id: 't1', label: 'Saved from matches', at: '2026-11-09T19:00:00+08:00' }],
  },
];

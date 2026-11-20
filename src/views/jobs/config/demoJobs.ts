import type { JobMatchDetail } from '@/entities/job';

// Fictional sample content shown until the backend is connected.
export const DEMO_JOBS: JobMatchDetail[] = [
  {
    id: 'm1',
    title: 'Senior Frontend Engineer',
    company: 'Northstar Labs',
    workArrangement: 'Remote (Philippines)',
    salary: null,
    employmentType: 'Full-time',
    matchScore: 92,
    eligibility: 'ELIGIBLE',
    confidence: 'HIGH',
    summary: 'Strong match based on your senior-level React experience and preference for remote roles.',
    reasoning:
      'Your background lines up with the Northstar Labs stack. Five years of React and TypeScript cover the core requirements. The one gap is their preference for GraphQL, and your REST API design work makes that a short learning curve.',
    criteria: { skills: 90, experience: 100, salary: null, workArrangement: 100, careerAlignment: 85 },
    matchedSkills: ['React', 'TypeScript', 'Next.js', 'State management'],
    missingRequiredSkills: [],
    missingPreferredSkills: ['GraphQL'],
  },
  {
    id: 'm2',
    title: 'Frontend Developer (React)',
    company: 'CloudScale',
    workArrangement: 'Hybrid (SF)',
    salary: '$155k+',
    employmentType: 'Full-time',
    matchScore: 88,
    eligibility: 'ELIGIBLE',
    confidence: 'MEDIUM',
    summary: 'Good match on skills; the hybrid schedule needs a check against your location.',
    reasoning:
      'CloudScale wants production React with design-system experience, which your component library work covers. They list two office days a week in San Francisco, so confirm relocation or remote flexibility before applying.',
    criteria: { skills: 92, experience: 85, salary: 80, workArrangement: 55, careerAlignment: 80 },
    matchedSkills: ['React', 'TypeScript', 'Design systems'],
    missingRequiredSkills: [],
    missingPreferredSkills: ['Storybook'],
  },
  {
    id: 'm3',
    title: 'UI Engineer',
    company: 'Quantum Tech',
    workArrangement: 'Remote',
    salary: 'Competitive',
    employmentType: 'Contract',
    matchScore: 81,
    eligibility: 'POTENTIALLY_ELIGIBLE',
    confidence: 'MEDIUM',
    summary: 'Solid skills fit, but the posting asks for a work authorization the profile does not confirm.',
    reasoning:
      'Your UI and accessibility work fits the role well. The posting requires US work authorization, and your profile does not say whether you have it. Clarify that before spending time on an application.',
    criteria: { skills: 85, experience: 80, salary: null, workArrangement: 100, careerAlignment: 70 },
    matchedSkills: ['React', 'Accessibility', 'CSS'],
    missingRequiredSkills: [],
    missingPreferredSkills: ['Vue'],
  },
  {
    id: 'm4',
    title: 'Full Stack Developer',
    company: 'Echo Tech',
    workArrangement: 'On-site (Manila)',
    salary: '₱180k / month',
    employmentType: 'Full-time',
    matchScore: 64,
    eligibility: 'ELIGIBLE',
    confidence: 'LOW',
    summary: 'Partial match: the backend requirements go beyond your recent experience.',
    reasoning:
      'The frontend half of this role is a close fit. The backend half asks for Go and PostgreSQL in production, which your resume does not show. Treat this as a stretch role.',
    criteria: { skills: 60, experience: 70, salary: 75, workArrangement: 40, careerAlignment: null },
    matchedSkills: ['React', 'Node.js'],
    missingRequiredSkills: ['Go', 'PostgreSQL'],
    missingPreferredSkills: [],
  },
];

export const DEMO_SAVED_JOB_IDS = ['m1', 'm3'];

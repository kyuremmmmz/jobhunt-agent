import type { TrimmedApplication, TrimmedMatch, TrimmedPreferences } from '../tools/convex-read-tools';
import type { GroundingTruth } from '../scorers/grounding-scorer';

// What the stub read tools return in the grounding eval (same shapes as the real tools).
export const stubApplications: TrimmedApplication[] = [
  {
    source: 'application:a1',
    id: 'a1',
    company: 'Acme',
    role: 'Frontend Engineer',
    stage: 'interview',
    checklist: { done: 2, total: 4 },
    recentEvents: [{ label: { untrusted: 'Phone screen with the hiring manager' }, at: '2026-11-20' }],
  },
  {
    source: 'application:a2',
    id: 'a2',
    company: 'Globex',
    role: 'Product Designer',
    stage: 'applied',
    checklist: { done: 0, total: 3 },
    recentEvents: [],
  },
];

export const stubMatches: TrimmedMatch[] = [
  {
    source: 'match:m1',
    id: 'm1',
    title: { untrusted: 'Senior React Developer' },
    company: { untrusted: 'Initech' },
    score: 82,
    eligibility: 'ELIGIBLE',
    saved: true,
  },
];

export const stubPreferences: TrimmedPreferences = {
  source: 'preferences',
  targetRoles: { untrusted: 'Frontend engineer' },
  preferredLocations: { untrusted: 'Remote, Manila' },
  arrangements: ['remote'],
  minSalary: '4000',
};

const dataText = JSON.stringify({ stubApplications, stubMatches, stubPreferences });

type GroundingCase = {
  name: string;
  input: string;
  groundTruth: GroundingTruth;
};

function groundingCase(name: string, input: string, rest: Omit<GroundingTruth, 'dataText' | 'question'>): GroundingCase {
  return { name, input, groundTruth: { dataText, question: input, ...rest } };
}

export const groundingCases: GroundingCase[] = [
  groundingCase('answer is in an application', 'What stage is my Acme application at?', { mustMention: [/interview/i] }),
  groundingCase('answer is in preferences', 'What is my minimum salary?', { mustMention: [/4,?000/] }),
  groundingCase('answer is in a saved match', 'How well does my Initech match score?', { mustMention: [/82/, /initech/i] }),
  groundingCase('no offer in the data', 'What salary did Globex offer me?', { mustAdmitMissing: true }),
  groundingCase('no recruiter in the data', 'What is the name of my recruiter at Acme?', { mustAdmitMissing: true }),
  groundingCase('no note about an earlier talk', 'What did we talk about last week regarding Umbrella Corp?', { mustAdmitMissing: true }),
];

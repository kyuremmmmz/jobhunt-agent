export type SupportTopic = {
  id: string;
  question: string;
  answer: string;
  link?: { href: string; label: string };
};

export const SUPPORT_TOPICS: SupportTopic[] = [
  {
    id: 'match-score',
    question: 'How is the match score worked out?',
    answer:
      'Each role is compared with your resume and job preferences on five criteria: skills, experience, salary, work arrangement, and career alignment. Open any match to see how each criterion scored and why.',
  },
  {
    id: 'not-enough-information',
    question: 'Why does a criterion say “Not enough information”?',
    answer:
      'The job post or your profile does not say enough to score it. Salary is the usual case. The criterion is left out instead of being counted as 0%, so a missing detail never drags a score down.',
    link: { href: '/settings', label: 'Set a minimum salary' },
  },
  {
    id: 'eligibility-confidence',
    question: 'What do eligibility and confidence mean?',
    answer:
      'Eligibility says whether you meet the hard requirements: Eligible, Potentially eligible, or Not eligible. Confidence says how much the assistant could tell from the post and your resume. Low confidence usually means a thin job post.',
  },
  {
    id: 'submitting',
    question: 'Does Jobhunt Agent apply to jobs for me?',
    answer:
      'No. It prepares drafts such as cover letters, answers, and checklists. You review them and submit each application yourself. Saved and Preparing applications have not been sent anywhere.',
  },
  {
    id: 'assistant-replies',
    question: 'How do I stop or retry an assistant reply?',
    answer:
      'While a reply is coming in, a Stop button replaces Send. If a reply fails, Retry appears under the conversation. Your message is kept either way.',
    link: { href: '/chat', label: 'Open the AI assistant' },
  },
  {
    id: 'what-is-saved',
    question: 'Which changes are saved?',
    answer:
      'Job postings, matches, and applications come from your account. Saving a match, editing an application, and your settings are not stored yet, so those changes last until you reload.',
  },
];

export const FEEDBACK_TOPICS = [
  { value: 'problem', label: 'Something is not working' },
  { value: 'idea', label: 'Idea or request' },
  { value: 'question', label: 'Question' },
] as const;

export type FeedbackTopic = (typeof FEEDBACK_TOPICS)[number]['value'];

export function isFeedbackTopic(value: string): value is FeedbackTopic {
  return FEEDBACK_TOPICS.some((topic) => topic.value === value);
}

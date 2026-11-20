import { AssistantAvatar } from '@/shared/ui';

const SUGGESTIONS = [
  'How well does my resume match my top job?',
  'Draft a cover letter for my best match',
  'What should I prepare for my next interview?',
];

export function ChatEmptyState({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="flex flex-col items-start gap-4 py-10">
      <AssistantAvatar className="size-10" />
      <div>
        <h2 className="text-lg/[26px] font-semibold">How can I help with your search?</h2>
        <p className="text-sm text-ink-secondary">Ask about a role, your resume, or interview prep. Suggestions are drafts for you to review.</p>
      </div>
      <ul className="flex flex-col gap-2 self-stretch sm:flex-row sm:flex-wrap">
        {SUGGESTIONS.map((suggestion) => (
          <li key={suggestion}>
            <button
              type="button"
              onClick={() => onPick(suggestion)}
              className="min-h-10 w-full rounded-lg border bg-card px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-surface-subtle"
            >
              {suggestion}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

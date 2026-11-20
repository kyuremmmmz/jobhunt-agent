import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AssistantAvatar } from '@/shared/ui';

export function AskAssistantCard() {
  return (
    <section className="flex flex-col gap-4 rounded-panel bg-accent p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <AssistantAvatar />
        <h2 className="text-lg/[26px] font-semibold">Ask the AI assistant</h2>
      </div>
      <p className="text-sm text-ink-secondary">
        Questions about a specific role, your resume, or interview prep get a faster answer in the assistant.
      </p>
      <Button asChild variant="outline" size="lg" className="self-start">
        <Link href="/chat">
          Open AI assistant
          <ArrowRight data-icon="inline-end" aria-hidden />
        </Link>
      </Button>
    </section>
  );
}

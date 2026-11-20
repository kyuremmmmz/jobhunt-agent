import { PageHeader } from '@/shared/ui';
import { AskAssistantCard } from './AskAssistantCard';
import { FeedbackForm } from './FeedbackForm';
import { SupportTopics } from './SupportTopics';

export function SupportPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Support" description="Answers to common questions, and a way to tell us what's missing." />
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <SupportTopics />
        <div className="flex flex-col gap-5">
          <AskAssistantCard />
          <FeedbackForm />
        </div>
      </div>
    </div>
  );
}

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ApplicationDetail } from '@/entities/application';
import { formatDate } from '@/shared/lib/date';
import { Timeline } from '@/shared/ui';
import type { ApplicationsPageState } from '../hooks/useApplicationsPage';
import { PrepChecklist } from './PrepChecklist';
import { UpNextCard } from './UpNextCard';

type ApplicationDetailBodyProps = {
  application: ApplicationDetail;
  page: Pick<ApplicationsPageState, 'timeZone' | 'toggleChecklistItem'>;
  idPrefix: string;
};

export function ApplicationDetailBody({ application, page, idPrefix }: ApplicationDetailBodyProps) {
  const draft = `Help me prepare for the next step of my ${application.role} application at ${application.company}.`;
  const timeline = application.timeline.map((event) => ({
    id: event.id,
    title: event.label,
    caption: formatDate(event.at, page.timeZone),
  }));

  return (
    <>
      <section className="flex flex-col gap-3">
        <h3 className="type-overline">Up next</h3>
        <UpNextCard interview={application.interview} nextAction={application.nextAction} timeZone={page.timeZone} />
        <Button asChild variant="outline" size="lg">
          <Link href={{ pathname: '/chat', query: { draft } }}>
            <Sparkles data-icon="inline-start" aria-hidden />
            Prepare with AI
          </Link>
        </Button>
      </section>
      {application.checklist.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="type-overline">Prep checklist</h3>
          <PrepChecklist idPrefix={idPrefix} items={application.checklist} onToggle={(itemId) => page.toggleChecklistItem(application.id, itemId)} />
        </section>
      )}
      <section className="flex flex-col gap-3">
        <h3 className="type-overline">Timeline</h3>
        <Timeline items={timeline} />
      </section>
    </>
  );
}

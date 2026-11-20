import Link from 'next/link';
import { FilePen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { JobMatchDetail } from '@/entities/job';

/** Hands the role to the AI assistant as a pre-filled draft; nothing is sent until the user does. */
export function PrepareApplicationLink({ job }: { job: Pick<JobMatchDetail, 'title' | 'company'> }) {
  const draft = `Help me prepare an application for the ${job.title} role at ${job.company}.`;
  return (
    <Button asChild size="lg" className="flex-1">
      <Link href={{ pathname: '/chat', query: { draft } }}>
        <FilePen data-icon="inline-start" aria-hidden />
        Prepare application
      </Link>
    </Button>
  );
}

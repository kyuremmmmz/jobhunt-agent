'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/shared/ui';

type WorkspaceErrorProps = {
  error: unknown;
  retry: () => void;
};

export default function WorkspaceError({ error, retry }: WorkspaceErrorProps) {
  const detail = error instanceof Error ? error.message : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Something went wrong" description="This page couldn't load. Your data is safe." />
      <div role="alert" className="flex flex-col gap-4 rounded-panel border bg-card p-6 text-sm shadow-card">
        {detail && <p className="text-ink-secondary">{detail}</p>}
        <div className="flex flex-wrap gap-3">
          <Button size="lg" onClick={retry}>
            Try again
          </Button>
          <Button render={<Link href="/dashboard" />} variant="outline" size="lg">
            Go to dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}

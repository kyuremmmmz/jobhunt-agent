import type { JobMatchDetail } from '@/entities/job';
import { ConfirmDeleteDialog } from '@/shared/ui';

type RemoveMatchButtonProps = {
  job: JobMatchDetail;
  onRemove: () => void;
};

export function RemoveMatchButton({ job, onRemove }: RemoveMatchButtonProps) {
  return (
    <ConfirmDeleteDialog
      actionLabel="Remove"
      itemName={`${job.title} at ${job.company}`}
      title="Remove this match?"
      description={`${job.title} at ${job.company} will be removed. It comes back only if the assistant scores this job again.`}
      onConfirm={onRemove}
    />
  );
}

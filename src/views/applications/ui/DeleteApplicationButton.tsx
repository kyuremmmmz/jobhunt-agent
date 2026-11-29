import type { ApplicationDetail } from '@/entities/application';
import { ConfirmDeleteDialog } from '@/shared/ui';

type DeleteApplicationButtonProps = {
  application: ApplicationDetail;
  onDelete: (id: string) => Promise<boolean>;
};

export function DeleteApplicationButton({ application, onDelete }: DeleteApplicationButtonProps) {
  return (
    <ConfirmDeleteDialog
      actionLabel="Delete"
      pendingLabel="Deleting…"
      itemName={`${application.role} at ${application.company}`}
      title="Delete this application?"
      description={`${application.role} at ${application.company} and its timeline will be removed. This can't be undone.`}
      onConfirm={() => onDelete(application.id)}
    />
  );
}

import { useState } from 'react';
import { stageLabel, type ApplicationDetail, type ApplicationStage } from '@/entities/application';
import { ConfirmDialog } from '@/shared/ui';
import { UpdateStatusMenu } from './UpdateStatusMenu';

type ChangeStatusControlProps = {
  application: ApplicationDetail;
  onChangeStage: (id: string, stage: ApplicationStage) => Promise<boolean>;
};

/** The status menu, with a confirm step: a stage change also adds a timeline entry. */
export function ChangeStatusControl({ application, onChangeStage }: ChangeStatusControlProps) {
  const [nextStage, setNextStage] = useState<ApplicationStage | null>(null);
  const nextLabel = nextStage ? stageLabel(nextStage).toLowerCase() : '';

  function choose(stage: ApplicationStage) {
    if (stage !== application.stage) setNextStage(stage);
  }

  function changeOpen(open: boolean) {
    if (!open) setNextStage(null);
  }

  function confirm(): Promise<boolean> {
    if (!nextStage) return Promise.resolve(false);
    return onChangeStage(application.id, nextStage);
  }

  return (
    <>
      <UpdateStatusMenu stage={application.stage} onChange={choose} />
      <ConfirmDialog
        open={nextStage !== null}
        onOpenChange={changeOpen}
        title={`Change status to ${nextLabel}?`}
        description={`${application.role} at ${application.company} moves to ${nextLabel}, and the change is added to its timeline.`}
        confirmLabel="Change status"
        pendingLabel="Updating…"
        errorText="Couldn't change the status. Check your connection and try again."
        onConfirm={confirm}
      />
    </>
  );
}

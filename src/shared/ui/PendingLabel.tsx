import { Spinner } from '@/components/ui/spinner';

type PendingLabelProps = {
  isPending: boolean;
  /** e.g. "Save changes". */
  label: string;
  /** e.g. "Saving…". */
  pendingLabel: string;
};

/** Button content that swaps to a spinner and "Saving…"-style text while a change runs. */
export function PendingLabel({ isPending, label, pendingLabel }: PendingLabelProps) {
  if (!isPending) return <>{label}</>;
  return (
    <>
      <Spinner data-icon="inline-start" aria-hidden />
      {pendingLabel}
    </>
  );
}

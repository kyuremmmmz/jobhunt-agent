'use client';

import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { APPLICATION_STAGES, isApplicationStage, stageLabel } from '@/entities/application';
import { useAddApplicationForm, type AddApplication } from '../hooks/useAddApplicationForm';
import { FormField, PendingLabel } from '@/shared/ui';

const STAGE_ITEMS = APPLICATION_STAGES.map((stage) => ({ value: stage, label: stageLabel(stage) }));

type AddApplicationDialogProps = {
  onAdd: AddApplication;
};

export function AddApplicationDialog({ onAdd }: AddApplicationDialogProps) {
  const form = useAddApplicationForm(onAdd);

  return (
    <Dialog open={form.isOpen} onOpenChange={form.openChange}>
      <DialogTrigger render={<Button size="lg" />}>
        <Plus data-icon="inline-start" aria-hidden />
        Add application
      </DialogTrigger>
      <DialogContent className="p-6 sm:max-w-md">
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            void form.submit();
          }}
        >
          <DialogHeader>
            <DialogTitle className="text-lg/[26px] font-semibold">Add application</DialogTitle>
            <DialogDescription>Track a role you found outside your matches.</DialogDescription>
          </DialogHeader>
          <FormField id="new-role" label="Role" value={form.values.role} error={form.errors.role} onChange={(value) => form.setField('role', value)} />
          <FormField id="new-company" label="Company" value={form.values.company} error={form.errors.company} onChange={(value) => form.setField('company', value)} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-stage" className="text-sm font-medium">
              Status
            </label>
            <Select
              items={STAGE_ITEMS}
              value={form.values.stage}
              onValueChange={(value) => typeof value === 'string' && isApplicationStage(value) && form.setField('stage', value)}
            >
              <SelectTrigger id="new-stage" className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {APPLICATION_STAGES.map((stage) => (
                  <SelectItem key={stage} value={stage}>
                    {stageLabel(stage)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {form.hasFailed && (
            <p role="alert" className="text-sm text-destructive">
              Couldn&apos;t add the application. Check your connection and try again.
            </p>
          )}
          <DialogFooter className="-mx-6 -mb-6 px-6">
            <Button type="button" variant="outline" size="lg" disabled={form.isPending} onClick={() => form.openChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={form.isPending} aria-busy={form.isPending}>
              <PendingLabel isPending={form.isPending} label="Add application" pendingLabel="Adding…" />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

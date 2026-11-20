'use client';

import { CircleCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Panel } from '@/shared/ui';
import { FEEDBACK_TOPICS, isFeedbackTopic } from '../config/supportTopics';
import { useFeedbackForm } from '../hooks/useFeedbackForm';

export function FeedbackForm() {
  const form = useFeedbackForm();

  if (form.isSent) {
    return (
      <Panel title="Send feedback">
        <div role="status" className="flex flex-col items-start gap-3 p-5 sm:p-6">
          <CircleCheck className="size-6 text-success" aria-hidden />
          <p className="text-sm text-ink-secondary">Thanks. This is a demo, so your note stayed in this browser and was not sent.</p>
          <Button type="button" variant="outline" size="lg" onClick={form.reset}>
            Write another
          </Button>
        </div>
      </Panel>
    );
  }

  return (
    <Panel title="Send feedback">
      <form
        noValidate
        className="flex flex-col gap-5 p-5 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          form.submit();
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="feedback-topic" className="text-sm font-medium">
            Topic
          </label>
          <Select items={[...FEEDBACK_TOPICS]} value={form.topic} onValueChange={(value) => value !== null && isFeedbackTopic(value) && form.setTopic(value)}>
            <SelectTrigger id="feedback-topic" className="h-10 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FEEDBACK_TOPICS.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="feedback-message" className="text-sm font-medium">
            What happened?
          </label>
          <Textarea
            id="feedback-message"
            value={form.message}
            onChange={(event) => form.setMessage(event.target.value)}
            aria-invalid={Boolean(form.error)}
            aria-describedby={form.error ? 'feedback-message-error' : undefined}
            className="min-h-28 px-3"
          />
          {form.error && (
            <p id="feedback-message-error" className="text-xs text-destructive">
              {form.error}
            </p>
          )}
        </div>
        <Button type="submit" size="lg" className="self-start">
          Send feedback
        </Button>
      </form>
    </Panel>
  );
}

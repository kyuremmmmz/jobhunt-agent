import { useState } from 'react';
import type { FeedbackTopic } from '../config/supportTopics';

const MIN_MESSAGE_LENGTH = 10;

// Demo only: nothing is sent; the form just confirms locally.
export function useFeedbackForm() {
  const [topic, setTopic] = useState<FeedbackTopic>('problem');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);

  function submit() {
    if (message.trim().length < MIN_MESSAGE_LENGTH) {
      setError('Add a few more words so we know what happened.');
      return;
    }
    setError(null);
    setIsSent(true);
  }

  function reset() {
    setMessage('');
    setError(null);
    setIsSent(false);
  }

  return { topic, setTopic, message, setMessage, error, isSent, submit, reset };
}

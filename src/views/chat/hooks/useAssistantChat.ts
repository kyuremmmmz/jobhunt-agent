import { useEffect, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, safeValidateUIMessages } from 'ai';

const CHAT_API = '/api/chat';

// Restores the saved thread; a failed or malformed load leaves an empty conversation.
async function loadHistory(signal: AbortSignal) {
  const response = await fetch(CHAT_API, { signal });
  if (!response.ok) throw new Error(`History request failed (${response.status})`);
  const data: unknown = await response.json();
  // The validator rejects an empty list, but an empty list is just a new conversation.
  if (Array.isArray(data) && data.length === 0) return [];
  const result = await safeValidateUIMessages({ messages: data });
  if (!result.success) throw result.error;
  return result.data;
}

export function useAssistantChat(initialDraft: string) {
  const [draft, setDraft] = useState(initialDraft);
  const [historyFailed, setHistoryFailed] = useState(false);
  const [wasStopped, setWasStopped] = useState(false);
  const { messages, setMessages, sendMessage, status, stop, regenerate, error } = useChat({
    transport: new DefaultChatTransport({ api: CHAT_API }),
  });

  useEffect(() => {
    const controller = new AbortController();
    loadHistory(controller.signal)
      .then((history) => setMessages(history))
      .catch(() => {
        if (!controller.signal.aborted) setHistoryFailed(true);
      });
    return () => controller.abort();
  }, [setMessages]);

  const isBusy = status === 'submitted' || status === 'streaming';

  function submit() {
    const text = draft.trim();
    if (!text || isBusy) return;
    setWasStopped(false);
    void sendMessage({ text });
    setDraft('');
  }

  function stopResponse() {
    setWasStopped(true);
    void stop();
  }

  function retry() {
    setWasStopped(false);
    void regenerate();
  }

  return {
    messages,
    draft,
    setDraft,
    submit,
    status,
    isBusy,
    stop: stopResponse,
    wasStopped,
    retry,
    error,
    historyFailed,
  };
}

export type AssistantChatState = ReturnType<typeof useAssistantChat>;

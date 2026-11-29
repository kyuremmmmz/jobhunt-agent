import { useEffect, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, safeValidateUIMessages } from 'ai';
import { useModelKeys, type ModelKeysState } from '@/entities/model-key';
import { NO_MODEL_KEY } from '@/shared/config/chatErrorCodes';
import { MODEL_PROVIDERS } from '@/shared/config/modelProviders';
import { chatErrorText, type ChatErrorView } from '../lib/chatErrorText';
import { readChatErrorCode } from '../lib/readChatErrorCode';
import { tripwireReasonOf } from '../lib/streamParts';

const CHAT_API = '/api/chat';

// Used in error copy when the saved keys haven't loaded.
const FALLBACK_PROVIDER_LABEL = 'Your AI provider';

/** Error copy names the primary (first) key's provider: it's tried first, so its failure is what the user hit. */
function primaryProviderLabel(keys: ModelKeysState): string {
  const primary = keys.status === 'ready' ? keys.data[0] : undefined;
  return primary ? MODEL_PROVIDERS[primary.provider].label : FALLBACK_PROVIDER_LABEL;
}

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

function toErrorView(needsKey: boolean, errorCode: string | null, keys: ModelKeysState): ChatErrorView | null {
  if (needsKey) return chatErrorText(NO_MODEL_KEY, '');
  if (errorCode === null) return null;
  return chatErrorText(errorCode, primaryProviderLabel(keys));
}

export function useAssistantChat(initialDraft: string) {
  const [draft, setDraft] = useState(initialDraft);
  const [historyFailed, setHistoryFailed] = useState(false);
  const [wasStopped, setWasStopped] = useState(false);
  // A guard stop arrives as a data part, not an error: a chat error code, or the injection block reason.
  const [tripwireReason, setTripwireReason] = useState<string | null>(null);
  const { keys } = useModelKeys();
  const { messages, setMessages, sendMessage, status, stop, regenerate, error } = useChat({
    transport: new DefaultChatTransport({ api: CHAT_API }),
    onData: (part) => {
      const reason = tripwireReasonOf(part);
      if (reason !== null) setTripwireReason(reason);
    },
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
  const errorCode = error ? readChatErrorCode(error) : tripwireReason;
  // Known up front from Settings, or learned from a 409 on send. While keys load, sending stays open.
  const needsKey = (keys.status === 'ready' && keys.data.length === 0) || errorCode === NO_MODEL_KEY;
  const errorView = toErrorView(needsKey, errorCode, keys);

  function submit() {
    const text = draft.trim();
    if (!text || isBusy || needsKey) return;
    setWasStopped(false);
    setTripwireReason(null);
    void sendMessage({ text });
    setDraft('');
  }

  function stopResponse() {
    setWasStopped(true);
    void stop();
  }

  function retry() {
    setWasStopped(false);
    setTripwireReason(null);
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
    errorView,
    needsKey,
    historyFailed,
  };
}

export type AssistantChatState = ReturnType<typeof useAssistantChat>;

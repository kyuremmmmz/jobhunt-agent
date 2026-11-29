import { useEffect, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, safeValidateUIMessages, type UIMessage } from 'ai';
import { useModelKeys, type ModelKeysState } from '@/entities/model-key';
import { NO_MODEL_KEY } from '@/shared/config/chatErrorCodes';
import { MODEL_PROVIDERS } from '@/shared/config/modelProviders';
import { chatErrorText, type ChatErrorView } from '../lib/chatErrorText';
import { isThreadGoneError } from '../lib/isThreadGoneError';
import { readChatErrorCode } from '../lib/readChatErrorCode';
import { tripwireReasonOf } from '../lib/streamParts';

const CHAT_API = '/api/chat';

// Used in error copy when the saved keys haven't loaded.
const FALLBACK_PROVIDER_LABEL = 'Your AI provider';

export const START_CHAT_FAILED_TEXT = 'Couldn’t start a new chat. Try again.';

/** How a new chat gets its thread on the first send, and what to do when the open thread is gone. */
export type ThreadHandoff = {
  /** Resolves to the new thread's id, or null when it couldn't be created. */
  create: () => Promise<string | null>;
  /** The new thread exists: point the URL at it. */
  onStarted: (threadId: string) => void;
  /** The server says the open thread doesn't exist. */
  onMissing: () => void;
};

type HistoryResult = 'missing' | UIMessage[];

/** Error copy names the primary (first) key's provider: it's tried first, so its failure is what the user hit. */
function primaryProviderLabel(keys: ModelKeysState): string {
  const primary = keys.status === 'ready' ? keys.data[0] : undefined;
  return primary ? MODEL_PROVIDERS[primary.provider].label : FALLBACK_PROVIDER_LABEL;
}

// Restores one saved thread; a failed or malformed load leaves an empty conversation.
async function loadHistory(threadId: string, signal: AbortSignal): Promise<HistoryResult> {
  const response = await fetch(`${CHAT_API}?threadId=${encodeURIComponent(threadId)}`, { signal });
  if (response.status === 404) return 'missing';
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

/** Mastra memory holds the thread, so each send carries only the newest message plus the thread id. */
const transport = new DefaultChatTransport({
  api: CHAT_API,
  prepareSendMessagesRequest: ({ id, trigger, messages, body }) => ({
    body: { ...body, id, trigger, messages: messages.slice(-1) },
  }),
});

/**
 * One conversation. The parent remounts it (key) when another thread opens, so the message list and
 * errors never carry over; a null threadId is an empty new chat that gets its thread on the first send.
 */
export function useAssistantChat(threadId: string | null, initialDraft: string, handoff: ThreadHandoff) {
  const [draft, setDraft] = useState(initialDraft);
  const [isStarting, setIsStarting] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  // The thread this chat opened with: a thread created by the first send must not trigger a history load.
  const [openedThreadId] = useState(threadId);
  const onMissing = useRef(handoff.onMissing);
  useEffect(() => {
    onMissing.current = handoff.onMissing;
  });
  const [historyFailed, setHistoryFailed] = useState(false);
  const [wasStopped, setWasStopped] = useState(false);
  // A guard stop arrives as a data part, not an error: a chat error code, or the injection block reason.
  const [tripwireReason, setTripwireReason] = useState<string | null>(null);
  const { keys } = useModelKeys();
  const { messages, setMessages, sendMessage, status, stop, regenerate, error } = useChat({
    transport,
    onData: (part) => {
      const reason = tripwireReasonOf(part);
      if (reason !== null) setTripwireReason(reason);
    },
  });

  useEffect(() => {
    if (openedThreadId === null) return;
    const controller = new AbortController();
    loadHistory(openedThreadId, controller.signal)
      .then((history) => {
        if (history === 'missing') onMissing.current();
        else setMessages(history);
      })
      .catch(() => {
        if (!controller.signal.aborted) setHistoryFailed(true);
      });
    return () => controller.abort();
  }, [openedThreadId, setMessages]);

  useEffect(() => {
    if (error && isThreadGoneError(error)) onMissing.current();
  }, [error]);

  const isBusy = status === 'submitted' || status === 'streaming';
  const errorCode = error ? readChatErrorCode(error) : tripwireReason;
  // Known up front from Settings, or learned from a 409 on send. While keys load, sending stays open.
  const needsKey = (keys.status === 'ready' && keys.data.length === 0) || errorCode === NO_MODEL_KEY;
  const errorView = toErrorView(needsKey, errorCode, keys);

  async function submit() {
    const text = draft.trim();
    if (!text || isBusy || isStarting || needsKey) return;
    setWasStopped(false);
    setTripwireReason(null);
    setStartFailed(false);
    let targetThreadId = threadId;
    if (targetThreadId === null) {
      setIsStarting(true);
      targetThreadId = await handoff.create();
      setIsStarting(false);
      // The draft stays in the composer so a retry is one press.
      if (targetThreadId === null) {
        setStartFailed(true);
        return;
      }
      handoff.onStarted(targetThreadId);
    }
    setDraft('');
    void sendMessage({ text }, { body: { threadId: targetThreadId } });
  }

  function stopResponse() {
    setWasStopped(true);
    void stop();
  }

  function retry() {
    setWasStopped(false);
    setTripwireReason(null);
    void regenerate({ body: { threadId } });
  }

  return {
    messages,
    draft,
    setDraft,
    submit,
    status,
    isBusy,
    startFailed,
    stop: stopResponse,
    wasStopped,
    retry,
    errorView,
    needsKey,
    historyFailed,
  };
}

export type AssistantChatState = ReturnType<typeof useAssistantChat>;

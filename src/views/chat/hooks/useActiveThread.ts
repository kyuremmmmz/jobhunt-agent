'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ThreadListState } from '@/entities/chat-thread';
import { pickThread } from '../lib/pickThread';

const CHAT_PATH = '/chat';
// ?thread=new is an empty chat that has no thread yet; it is created on the first send.
const NEW_CHAT_PARAM = 'new';

export const THREAD_GONE_NOTICE = 'That conversation no longer exists.';

type AdoptedChat = {
  threadId: string;
  /** The chat's key before it got a thread; keeping it stops the open chat from remounting mid-stream. */
  chatKey: string;
};

export type ActiveThread = {
  /** The open thread; null for an empty new chat (and while the list decides which to open). */
  threadId: string | null;
  /** True while `/chat` waits for the list to know which thread to open. */
  isResolving: boolean;
  /** Changes when a different conversation opens, so per-chat state resets. */
  chatKey: string;
  initialDraft: string;
  notice: string | null;
  startNewChat: () => void;
  /** A new chat got its thread: point the URL at it without resetting the open chat. */
  adopt: (threadId: string) => void;
  /** The open thread turned out not to exist; refresh the list so the newest opens instead. */
  handleMissing: () => void;
  /** Call before deleting a thread so deleting the open one doesn't read as "no longer exists". */
  expectRemoval: (threadId: string) => void;
  dismissNotice: () => void;
};

function threadHref(threadId: string): string {
  return `${CHAT_PATH}?thread=${encodeURIComponent(threadId)}`;
}

/** Which thread `/chat?thread=` means, reconciled with the user's list, and the URL changes that go with it. */
export function useActiveThread(threads: ThreadListState, reloadThreads: () => void): ActiveThread {
  const router = useRouter();
  const params = useSearchParams();
  const requested = params.get('thread');
  const initialDraft = params.get('draft') ?? '';
  const [newChatCount, setNewChatCount] = useState(0);
  const [adopted, setAdopted] = useState<AdoptedChat | null>(null);
  const [goneThreadId, setGoneThreadId] = useState<string | null>(null);
  const removingId = useRef<string | null>(null);

  // A "Prepare application" link (?draft=) always lands in a new chat.
  const wantsNewChat = requested === NEW_CHAT_PARAM || (requested === null && initialDraft !== '');
  const isResolving = !wantsNewChat && requested === null && threads.status === 'loading';

  let threadId: string | null = requested;
  if (wantsNewChat || isResolving) threadId = null;
  else if (threads.status === 'ready') threadId = pickThread(requested, threads.data);
  else if (requested === NEW_CHAT_PARAM) threadId = null;

  const newChatKey = `new-${newChatCount}-${initialDraft}`;
  const adoptedHere = adopted !== null && adopted.threadId === threadId;
  const chatKey = adoptedHere ? adopted.chatKey : (threadId ?? newChatKey);

  // Make the URL say what is open: unknown/missing thread → newest, bare /chat → newest.
  useEffect(() => {
    if (threads.status !== 'ready' || wantsNewChat || threadId === requested) return;
    if (requested !== null && requested !== removingId.current) setGoneThreadId(requested);
    router.replace(threadId === null ? CHAT_PATH : threadHref(threadId));
  }, [threads.status, wantsNewChat, threadId, requested, router]);

  function startNewChat() {
    setNewChatCount((count) => count + 1);
    setGoneThreadId(null);
    router.push(`${CHAT_PATH}?thread=${NEW_CHAT_PARAM}`);
  }

  function adopt(newThreadId: string) {
    setAdopted({ threadId: newThreadId, chatKey });
    router.replace(threadHref(newThreadId));
  }

  function handleMissing() {
    if (threadId !== null) setGoneThreadId(threadId);
    reloadThreads();
  }

  const notice = goneThreadId !== null && goneThreadId !== threadId ? THREAD_GONE_NOTICE : null;

  return {
    threadId,
    isResolving,
    chatKey,
    initialDraft,
    notice,
    startNewChat,
    adopt,
    handleMissing,
    expectRemoval: (id) => {
      removingId.current = id;
    },
    dismissNotice: () => setGoneThreadId(null),
  };
}

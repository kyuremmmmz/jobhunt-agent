import { getToolName, isToolUIPart, type DynamicToolUIPart, type ToolUIPart, type UIMessage } from 'ai';
import { isResumePageRef } from '../../../shared/lib/resumePageRef';

type ApprovalPart = ToolUIPart | DynamicToolUIPart;

export type ApprovalAnswer = 'approved' | 'declined';

/** What the Approve / Decline card shows. Title and detail are plain text: detail comes from model args. */
export type ApprovalRequest = {
  approvalId: string;
  title: string;
  detail: string;
  /** Null while the card waits for the user; set once they answered and the reply is on its way. */
  answer: ApprovalAnswer | null;
  /**
   * Not in the last message: useChat only resends answers from the last message, so an answer here
   * would never reach the server. The card says so instead of offering buttons.
   */
  expired: boolean;
};

/** Where the part's message sits in the conversation. */
export type MessagePosition = {
  isLastMessage: boolean;
};

type MatchJobArgs = {
  jobPosting?: unknown;
};

type KnowledgePageArgs = {
  op?: unknown;
  page?: unknown;
  into?: unknown;
  parent?: unknown;
  scope?: unknown;
};

type KnowledgeNoteArgs = {
  note?: unknown;
};

// Agent tool keys (src/mastra/agents/assistant-agent.ts) and the Knowledge tool names.
const MATCH_TOOL = 'matchJob';
const KNOWLEDGE_PAGE_TOOL = 'knowledge_page';
const KNOWLEDGE_NOTE_TOOL = 'knowledge_note';

const DETAIL_MAX_LENGTH = 80;
const UNNAMED_POSTING = 'This job posting';
const UNNAMED_PAGE = 'A memory page';
const UNNAMED_NOTE = 'A saved note';
const RESUME_EDIT_TITLE = 'Change your resume page?';

const PAGE_OP_TITLES: Record<string, string> = {
  delete: 'Delete this memory page?',
  move: 'Move this memory page?',
  merge: 'Merge this memory page?',
};

function asRecord<T>(input: unknown): T {
  return (typeof input === 'object' && input !== null ? input : {}) as T;
}

function textOf(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function capped(text: string): string {
  return text.length <= DETAIL_MAX_LENGTH ? text : `${text.slice(0, DETAIL_MAX_LENGTH - 1)}…`;
}

// The posting's first line is usually "Title at Company"; the tool has no separate title/company args.
function postingHeadline(input: unknown): string {
  const posting = asRecord<MatchJobArgs>(input).jobPosting;
  const lines = typeof posting === 'string' ? posting.split('\n') : [];
  const firstLine = lines.map(textOf).find((line) => line !== '');
  return firstLine ? capped(firstLine) : UNNAMED_POSTING;
}

function pageDetail(args: KnowledgePageArgs): string {
  const page = textOf(args.page) || UNNAMED_PAGE;
  const into = textOf(args.into);
  const destination = textOf(args.parent) || textOf(args.scope);
  if (args.op === 'merge' && into) return capped(`${page} into ${into}`);
  if (args.op === 'move' && destination) return capped(`${page} to ${destination}`);
  return capped(page);
}

function pageTitle(args: KnowledgePageArgs): string {
  const opTitle = PAGE_OP_TITLES[textOf(args.op)];
  if (opTitle) return opTitle;
  return isResumePageRef(args.page) ? RESUME_EDIT_TITLE : 'Change this memory page?';
}

// Only `remove` asks (src/mastra/tools/needsApproval.ts); its args name the note by id.
function noteDetail(input: unknown): string {
  return capped(textOf(asRecord<KnowledgeNoteArgs>(input).note) || UNNAMED_NOTE);
}

function titleAndDetail(part: ApprovalPart): Pick<ApprovalRequest, 'title' | 'detail'> {
  const toolName = getToolName(part);
  if (toolName === MATCH_TOOL) return { title: 'Score and save this match?', detail: postingHeadline(part.input) };
  if (toolName === KNOWLEDGE_PAGE_TOOL) {
    const args = asRecord<KnowledgePageArgs>(part.input);
    return { title: pageTitle(args), detail: pageDetail(args) };
  }
  if (toolName === KNOWLEDGE_NOTE_TOOL) return { title: 'Remove this note?', detail: noteDetail(part.input) };
  return { title: 'Allow this action?', detail: toolName };
}

/** The card for a tool call waiting on the user (or on the reply to their answer); null otherwise. */
export function approvalRequestOf({ isLastMessage }: MessagePosition, part: ApprovalPart): ApprovalRequest | null {
  const expired = !isLastMessage;
  if (part.state === 'approval-requested') {
    return { approvalId: part.approval.id, ...titleAndDetail(part), answer: null, expired };
  }
  if (part.state === 'approval-responded') {
    const answer: ApprovalAnswer = part.approval.approved ? 'approved' : 'declined';
    return { approvalId: part.approval.id, ...titleAndDetail(part), answer, expired };
  }
  return null;
}

/**
 * True while the last message is the assistant's and still waits on an Approve / Decline. The
 * composer stays locked meanwhile, so a new message can't strand the paused tool call.
 */
export function hasPendingApproval(messages: UIMessage[]): boolean {
  const last = messages.at(-1);
  if (last?.role !== 'assistant') return false;
  return last.parts.some((part) => isToolUIPart(part) && part.state === 'approval-requested');
}

/** The user's answer to one card. */
export type ApprovalResponse = {
  approvalId: string;
  approved: boolean;
};

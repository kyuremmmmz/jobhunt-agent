// Which tool calls pause for the user's Approve / Decline before they run.
// Passed as `requireToolApproval` on each chat turn (src/app/api/chat/route.ts).
import { isResumePageRef } from '../../shared/lib/resumePageRef';

export type ToolCallInfo = {
  toolName: string;
  args: unknown;
};

type KnowledgeToolArgs = {
  op?: unknown;
  page?: unknown;
};

// Mastra passes the agent's tool key (`matchJob`); it also resolves a call made by tool id, so accept both.
const MATCH_TOOL_NAMES: ReadonlySet<string> = new Set(['matchJob', 'match-job']);

const KNOWLEDGE_PAGE_TOOL = 'knowledge_page';
const KNOWLEDGE_NOTE_TOOL = 'knowledge_note';

// knowledge_page `op` values that lose or relocate memory. `write` (create or edit) runs freely,
// except on the resume page.
const RISKY_PAGE_OPS: ReadonlySet<unknown> = new Set(['delete', 'move', 'merge']);

function knowledgeArgs(args: unknown): KnowledgeToolArgs {
  return typeof args === 'object' && args !== null ? (args as KnowledgeToolArgs) : {};
}

function pageCallNeedsApproval(args: KnowledgeToolArgs): boolean {
  return RISKY_PAGE_OPS.has(args.op) || isResumePageRef(args.page);
}

/**
 * True for matchJob (it saves a match), knowledge_page delete / move / merge, any knowledge_page
 * call on the resume page, and knowledge_note remove. Nothing else asks.
 */
export function needsApproval({ toolName, args }: ToolCallInfo): boolean {
  if (MATCH_TOOL_NAMES.has(toolName)) return true;
  if (toolName === KNOWLEDGE_PAGE_TOOL) return pageCallNeedsApproval(knowledgeArgs(args));
  if (toolName === KNOWLEDGE_NOTE_TOOL) return knowledgeArgs(args).op === 'remove';
  return false;
}

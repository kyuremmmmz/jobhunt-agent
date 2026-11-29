// Which tool calls pause for the user's Approve / Decline before they run.
// Passed as `requireToolApproval` on each chat turn (src/app/api/chat/route.ts).

export type ToolCallInfo = {
  toolName: string;
  args: unknown;
};

type KnowledgePageArgs = {
  op?: unknown;
};

// Mastra passes the agent's tool key (`matchJob`); it also resolves a call made by tool id, so accept both.
const MATCH_TOOL_NAMES: ReadonlySet<string> = new Set(['matchJob', 'match-job']);

const KNOWLEDGE_PAGE_TOOL = 'knowledge_page';

// knowledge_page `op` values that lose or relocate memory. `write` (create or edit) runs freely.
const RISKY_PAGE_OPS: ReadonlySet<unknown> = new Set(['delete', 'move', 'merge']);

function knowledgePageOp(args: unknown): unknown {
  if (typeof args !== 'object' || args === null) return undefined;
  return (args as KnowledgePageArgs).op;
}

/** True for matchJob (it saves a match) and for knowledge_page delete / move / merge. Nothing else asks. */
export function needsApproval({ toolName, args }: ToolCallInfo): boolean {
  if (MATCH_TOOL_NAMES.has(toolName)) return true;
  if (toolName === KNOWLEDGE_PAGE_TOOL) return RISKY_PAGE_OPS.has(knowledgePageOp(args));
  return false;
}

import { getToolName, isTextUIPart, isToolUIPart, type DynamicToolUIPart, type ToolUIPart, type UIMessage } from 'ai';
import { isJobMatchResult, type JobMatchResult } from '@/entities/job';
import { approvalRequestOf, type ApprovalRequest, type MessagePosition } from './approvalRequest';
import { modelSwitchOf, modelSwitchText } from './streamParts';

export type ToolPart = ToolUIPart | DynamicToolUIPart;

export type MessageBlock =
  | { kind: 'text'; key: string; text: string }
  | { kind: 'tools'; key: string; parts: ToolPart[] }
  | { kind: 'match'; key: string; result: JobMatchResult }
  | { kind: 'approval'; key: string; request: ApprovalRequest }
  | { kind: 'note'; key: string; text: string };

// Key under which the assistant agent registers the match tool (src/mastra/agents/assistant-agent.ts).
const MATCH_TOOL = 'matchJob';

function matchResultOf(part: ToolPart): JobMatchResult | null {
  if (getToolName(part) !== MATCH_TOOL || part.state !== 'output-available') return null;
  return isJobMatchResult(part.output) ? part.output : null;
}

/**
 * Collapses consecutive tool calls into one "steps" block, turns a call waiting on the user into an
 * Approve / Decline card, turns finished job matches into a card, turns a backup-key switch into a
 * note, and drops parts the UI doesn't render.
 */
export function groupMessageParts(message: UIMessage, position: MessagePosition): MessageBlock[] {
  return message.parts.reduce<MessageBlock[]>((blocks, part, index) => {
    const key = `${message.id}-${index}`;
    if (isTextUIPart(part)) {
      return part.text.trim() ? [...blocks, { kind: 'text', key, text: part.text }] : blocks;
    }
    const modelSwitch = modelSwitchOf(part);
    if (modelSwitch) return [...blocks, { kind: 'note', key, text: modelSwitchText(modelSwitch) }];
    if (!isToolUIPart(part)) return blocks;
    const request = approvalRequestOf(position, part);
    if (request) return [...blocks, { kind: 'approval', key, request }];
    const result = matchResultOf(part);
    if (result) return [...blocks, { kind: 'match', key, result }];
    const last = blocks.at(-1);
    if (last?.kind !== 'tools') return [...blocks, { kind: 'tools', key, parts: [part] }];
    return [...blocks.slice(0, -1), { ...last, parts: [...last.parts, part] }];
  }, []);
}

import { isTextUIPart, isToolUIPart, type DynamicToolUIPart, type ToolUIPart, type UIMessage } from 'ai';

export type ToolPart = ToolUIPart | DynamicToolUIPart;

export type MessageBlock =
  | { kind: 'text'; key: string; text: string }
  | { kind: 'tools'; key: string; parts: ToolPart[] };

/** Collapses consecutive tool calls into one "steps" block; drops parts the UI doesn't render. */
export function groupMessageParts(message: UIMessage): MessageBlock[] {
  return message.parts.reduce<MessageBlock[]>((blocks, part, index) => {
    const key = `${message.id}-${index}`;
    if (isTextUIPart(part)) {
      return part.text.trim() ? [...blocks, { kind: 'text', key, text: part.text }] : blocks;
    }
    if (!isToolUIPart(part)) return blocks;
    const last = blocks.at(-1);
    if (last?.kind !== 'tools') return [...blocks, { kind: 'tools', key, parts: [part] }];
    return [...blocks.slice(0, -1), { ...last, parts: [...last.parts, part] }];
  }, []);
}

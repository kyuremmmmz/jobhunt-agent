import { getToolName, isToolUIPart, type UIMessage } from 'ai';

type UIMessagePart = UIMessage['parts'][number];

export type SourceKind = 'application' | 'match' | 'preferences' | 'resume' | 'note';

export type SourceChip = {
  kind: SourceKind;
  label: string;
};

type UnknownRecord = Record<string, unknown>;

// Tool keys on the assistant agent (src/mastra/agents/assistant-agent.ts) and Knowledge's own tools.
const LIST_APPLICATIONS = 'listApplications';
const LIST_MATCHES = 'listJobMatches';
const GET_PREFERENCES = 'getPreferences';
const KNOWLEDGE_READ = 'knowledge_read';
const KNOWLEDGE_PAGE = 'knowledge_page';
const KNOWLEDGE_NOTE = 'knowledge_note';

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null;
}

function textOf(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim();
  // Match title / company arrive as { untrusted: string }; shown as plain text.
  if (isRecord(value) && typeof value.untrusted === 'string' && value.untrusted.trim()) return value.untrusted.trim();
  return null;
}

function itemsOf(output: unknown, key: string): UnknownRecord[] {
  if (!isRecord(output) || !Array.isArray(output[key])) return [];
  return output[key].filter(isRecord);
}

function labelOf(item: UnknownRecord, fallback: string): string {
  const labelParts = [textOf(item.company), textOf(item.role) ?? textOf(item.title)];
  const label = labelParts.filter(Boolean).join(' · ');
  return label || fallback;
}

function finishedTools(parts: UIMessagePart[]) {
  return parts.filter(isToolUIPart).filter((part) => part.state === 'output-available');
}

function chipsOf(toolName: string, output: unknown): SourceChip[] {
  if (toolName === LIST_APPLICATIONS) {
    return itemsOf(output, 'applications')
      .filter((item) => typeof item.source === 'string')
      .map((item) => ({ kind: 'application', label: labelOf(item, 'Application') }));
  }
  if (toolName === LIST_MATCHES) {
    return itemsOf(output, 'matches')
      .filter((item) => typeof item.source === 'string')
      .map((item) => ({ kind: 'match', label: labelOf(item, 'Job match') }));
  }
  if (toolName === GET_PREFERENCES) {
    return isRecord(output) && output.source === 'preferences' ? [{ kind: 'preferences', label: 'Preferences' }] : [];
  }
  if (toolName === KNOWLEDGE_READ && isRecord(output) && isRecord(output.page)) {
    const name = textOf(output.page.name);
    return name ? [{ kind: 'note', label: name }] : [];
  }
  return [];
}

/**
 * Chips for what the reply was read from: one per item a read tool returned in this message, and one
 * per Knowledge page read. Only tool parts count; the pinned resume is not a tool call, so there is
 * no 'resume' chip.
 */
export function collectSources(parts: UIMessagePart[]): SourceChip[] {
  const seen = new Set<string>();
  const chips: SourceChip[] = [];
  for (const part of finishedTools(parts)) {
    for (const chip of chipsOf(getToolName(part), part.output)) {
      const id = `${chip.kind}:${chip.label}`;
      if (seen.has(id)) continue;
      seen.add(id);
      chips.push(chip);
    }
  }
  return chips;
}

// "<scope>#companies/acme" -> "companies/acme"
function pageNameFromRef(ref: unknown): string | null {
  const text = textOf(ref);
  return text ? (text.split('#').at(-1) ?? text) : null;
}

function savedPageName(toolName: string, input: unknown, output: unknown): string | null {
  if (!isRecord(input)) return null;
  if (toolName === KNOWLEDGE_PAGE && input.op === 'write' && isRecord(output) && isRecord(output.page)) {
    return textOf(output.page.name);
  }
  // A note result carries the page id only, so the name comes from the call's page reference.
  if (toolName === KNOWLEDGE_NOTE && input.op === 'add' && isRecord(output) && isRecord(output.note)) {
    return pageNameFromRef(input.page);
  }
  return null;
}

/** Page names for "Saved note → <name>": successful knowledge_page writes and knowledge_note adds. */
export function collectSavedNotes(parts: UIMessagePart[]): string[] {
  const names = finishedTools(parts)
    .map((part) => savedPageName(getToolName(part), part.input, part.output))
    .filter((name): name is string => name !== null);
  return [...new Set(names)];
}

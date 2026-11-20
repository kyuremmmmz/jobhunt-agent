import { getToolName } from 'ai';
import { ChevronRight } from 'lucide-react';
import { ToolInput, ToolOutput } from '@/components/ai-elements/tool';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import type { ToolPart } from '../lib/groupMessageParts';

const RUNNING_STATES: ReadonlySet<ToolPart['state']> = new Set(['input-streaming', 'input-available']);

function stepsLabel(parts: ToolPart[]) {
  const count = `${parts.length} ${parts.length === 1 ? 'step' : 'steps'}`;
  return parts.some((part) => RUNNING_STATES.has(part.state)) ? `Working through ${count}…` : `Worked through ${count}`;
}

// Collapsed label stays generic; tool names and payloads only appear when the user expands it.
export function ToolActivity({ parts }: { parts: ToolPart[] }) {
  return (
    <Collapsible className="group">
      <CollapsibleTrigger className="flex min-h-8 items-center gap-1.5 rounded-md text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground">
        <ChevronRight className="size-3.5 transition-transform duration-150 group-data-open:rotate-90 motion-reduce:transition-none" aria-hidden />
        {stepsLabel(parts)}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ol className="mt-2 flex flex-col gap-3 border-l pl-4">
          {parts.map((part) => (
            <li key={part.toolCallId} className="flex flex-col gap-2">
              <p className="font-mono text-xs text-ink-secondary">{getToolName(part)}</p>
              <ToolInput input={part.input} />
              <ToolOutput output={part.output} errorText={part.errorText} />
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  );
}

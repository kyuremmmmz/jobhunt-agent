import Link from 'next/link';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Panel } from '@/shared/ui';
import { SUPPORT_TOPICS } from '../config/supportTopics';

export function SupportTopics() {
  return (
    <Panel title="Common questions">
      <Accordion type="single" collapsible defaultValue={SUPPORT_TOPICS[0].id} className="px-5 sm:px-6">
        {SUPPORT_TOPICS.map(({ id, question, answer, link }) => (
          <AccordionItem key={id} value={id}>
            <AccordionTrigger className="min-h-14 items-center py-3 text-[15px] hover:no-underline">{question}</AccordionTrigger>
            <AccordionContent className="flex max-w-[70ch] flex-col items-start gap-2 pb-4 text-ink-secondary">
              <p>{answer}</p>
              {link && (
                <Link href={link.href} className="font-medium text-primary no-underline! hover:underline!">
                  {link.label}
                </Link>
              )}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Panel>
  );
}

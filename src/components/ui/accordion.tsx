"use client"

import * as React from "react"
import { cn } from "cn"
import {
  Accordion as AccordionPrimitive,
  AccordionHeader,
  AccordionItem as AccordionItemPrimitive,
  AccordionPanel,
  AccordionTrigger as AccordionTriggerPrimitive,
} from "@ui-sdk/react/accordion"
import { ChevronDownIcon } from "lucide-react"

type Styled<T extends React.ElementType> = Omit<React.ComponentProps<T>, "className"> & { className?: string }

function Accordion({ className, ...props }: Styled<typeof AccordionPrimitive>) {
  return <AccordionPrimitive className={cn("flex w-full flex-col", className)} {...props} />
}

function AccordionItem({ className, ...props }: Styled<typeof AccordionItemPrimitive>) {
  return <AccordionItemPrimitive className={cn("not-last:border-b", className)} {...props} />
}

function AccordionTrigger({
  className,
  children,
  ...props
}: Omit<Styled<typeof AccordionTriggerPrimitive>, "children"> & { children?: React.ReactNode }) {
  return (
    <AccordionHeader className="flex">
      <AccordionTriggerPrimitive
        className={cn(
          "group/accordion-trigger relative flex flex-1 items-start justify-between rounded-lg border border-transparent py-2.5 text-left text-sm font-medium transition-all outline-none hover:underline focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
          className
        )}
        {...props}
      >
        {children}
        <ChevronDownIcon
          aria-hidden="true"
          className="pointer-events-none ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-open/accordion-trigger:rotate-180 motion-reduce:transition-none"
        />
      </AccordionTriggerPrimitive>
    </AccordionHeader>
  )
}

function AccordionContent({
  className,
  children,
  ...props
}: Omit<Styled<typeof AccordionPanel>, "children"> & { children?: React.ReactNode }) {
  return (
    <AccordionPanel
      className="h-(--accordion-panel-height) overflow-hidden text-sm transition-[height] duration-150 data-starting-style:h-0 data-ending-style:h-0 motion-reduce:transition-none"
      {...props}
    >
      <div
        className={cn(
          "pt-0 pb-2.5 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
          className
        )}
      >
        {children}
      </div>
    </AccordionPanel>
  )
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }

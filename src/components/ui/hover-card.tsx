"use client"

import * as React from "react"
import { cn } from "cn"
import {
  HoverCard,
  HoverCardContent as HoverCardContentPrimitive,
  HoverCardTrigger,
} from "@ui-sdk/react/hover-card"

function HoverCardContent({
  className,
  align = "center",
  sideOffset = 4,
  ...props
}: Omit<React.ComponentProps<typeof HoverCardContentPrimitive>, "className"> & { className?: string }) {
  return (
    <HoverCardContentPrimitive
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "z-50 w-64 origin-(--transform-origin) rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden transition-[opacity,scale] duration-100 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 motion-reduce:transition-none",
        className
      )}
      {...props}
    />
  )
}

export { HoverCard, HoverCardTrigger, HoverCardContent }

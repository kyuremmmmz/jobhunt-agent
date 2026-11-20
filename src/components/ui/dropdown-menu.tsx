"use client"

import * as React from "react"
import { cn } from "cn"
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ui-sdk/react/menu"
import { CheckIcon, ChevronRightIcon } from "lucide-react"

type Styled<T extends React.ElementType> = Omit<React.ComponentProps<T>, "className"> & { className?: string }
type WithChildren<T> = Omit<T, "children"> & { children?: React.ReactNode }

const POPUP =
  "z-50 max-h-(--available-height) min-w-32 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg border-0 bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 transition-[opacity,scale] duration-100 outline-none data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 motion-reduce:transition-none"

const ITEM =
  "relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"

function DropdownMenuContent({ className, sideOffset = 4, ...props }: Styled<typeof MenuContent>) {
  return <MenuContent sideOffset={sideOffset} className={cn(POPUP, className)} {...props} />
}

function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}: Styled<typeof MenuItem> & { inset?: boolean; variant?: "default" | "destructive" }) {
  return (
    <MenuItem
      data-inset={inset || undefined}
      data-variant={variant}
      className={cn(
        ITEM,
        "data-[variant=destructive]:text-destructive data-[variant=destructive]:data-highlighted:bg-destructive/10 data-[variant=destructive]:data-highlighted:text-destructive dark:data-[variant=destructive]:data-highlighted:bg-destructive/20 data-[variant=destructive]:*:[svg]:text-destructive",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuCheckboxItem({
  className,
  children,
  inset,
  ...props
}: WithChildren<Styled<typeof MenuCheckboxItem>> & { inset?: boolean }) {
  return (
    <MenuCheckboxItem data-inset={inset || undefined} className={cn(ITEM, "pr-8", className)} {...props}>
      <MenuItemIndicator className="pointer-events-none absolute right-2 flex items-center justify-center">
        <CheckIcon aria-hidden="true" />
      </MenuItemIndicator>
      {children}
    </MenuCheckboxItem>
  )
}

function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: WithChildren<Styled<typeof MenuRadioItem>> & { inset?: boolean }) {
  return (
    <MenuRadioItem data-inset={inset || undefined} className={cn(ITEM, "pr-8", className)} {...props}>
      <MenuItemIndicator className="pointer-events-none absolute right-2 flex items-center justify-center">
        <CheckIcon aria-hidden="true" />
      </MenuItemIndicator>
      {children}
    </MenuRadioItem>
  )
}

function DropdownMenuLabel({ className, inset, ...props }: Styled<typeof MenuGroupLabel> & { inset?: boolean }) {
  return (
    <MenuGroupLabel
      data-inset={inset || undefined}
      className={cn("px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:pl-7", className)}
      {...props}
    />
  )
}

function DropdownMenuSeparator({ className, ...props }: Styled<typeof MenuSeparator>) {
  return <MenuSeparator className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />
}

function DropdownMenuShortcut({ className, ...props }: Styled<typeof MenuShortcut>) {
  return (
    <MenuShortcut
      className={cn("ml-auto text-xs tracking-widest text-muted-foreground", className)}
      {...props}
    />
  )
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: WithChildren<Styled<typeof MenuSubTrigger>> & { inset?: boolean }) {
  return (
    <MenuSubTrigger
      data-inset={inset || undefined}
      className={cn(ITEM, "data-open:bg-accent data-open:text-accent-foreground", className)}
      {...props}
    >
      {children}
      <ChevronRightIcon aria-hidden="true" className="ml-auto rtl:rotate-180" />
    </MenuSubTrigger>
  )
}

function DropdownMenuSubContent({ className, ...props }: Styled<typeof MenuSubContent>) {
  return <MenuSubContent className={cn(POPUP, "min-w-24 shadow-lg", className)} {...props} />
}

export {
  Menu as DropdownMenu,
  MenuTrigger as DropdownMenuTrigger,
  DropdownMenuContent,
  MenuGroup as DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  MenuRadioGroup as DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  MenuSub as DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}

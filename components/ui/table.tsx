"use client"

import * as React from "react"
import { cn } from "cn"

function Table({
  className,
  containerProps,
  ...props
}: React.ComponentProps<"table"> & {
  containerProps?: React.ComponentProps<"div">
}) {
  return (
    <div
      data-slot="table-container"
      {...containerProps}
      className={cn(
        "relative w-full overflow-x-auto",
        containerProps?.className
      )}
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({
  className,
  divided = false,
  ...props
}: React.ComponentProps<"tbody"> & { divided?: boolean }) {
  return (
    <tbody
      data-slot="table-body"
      className={cn(
        "[&_tr:last-child]:border-0",
        divided && "divide-y divide-border/50",
        className
      )}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({
  className,
  selected = false,
  clickable = false,
  ...props
}: React.ComponentProps<"tr"> & {
  selected?: boolean
  clickable?: boolean
}) {
  return (
    <tr
      data-slot="table-row"
      data-selected={selected || undefined}
      className={cn(
        "group/row border-b border-border/50 transition-colors duration-100 ease-(--ease-ledger) has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        clickable && "cursor-pointer active:bg-muted/70",
        selected
          ? "border-l-2 border-l-primary bg-primary/12 hover:bg-primary/15"
          : "hover:bg-muted/40",
        className
      )}
      {...props}
    />
  )
}

function TableHead({
  className,
  align = "left",
  size = "default",
  mono = false,
  tone = "default",
  sticky = false,
  ...props
}: React.ComponentProps<"th"> & {
  align?: "left" | "center" | "right"
  size?: "default" | "xs"
  mono?: boolean
  tone?: "default" | "muted"
  sticky?: boolean
}) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-2 align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        align === "right" && "text-right",
        align === "center" && "text-center",
        align === "left" && "text-left",
        size === "xs" && "h-9 text-xs",
        mono && "font-mono tabular-nums",
        tone === "muted" ? "text-muted-foreground" : "text-foreground",
        sticky && "sticky left-0 z-10 border-r border-border/60 bg-card",
        className
      )}
      {...props}
    />
  )
}

function TableCell({
  className,
  align = "left",
  size = "default",
  mono = false,
  tone = "default",
  weight = "normal",
  sticky = false,
  selected = false,
  ...props
}: React.ComponentProps<"td"> & {
  align?: "left" | "center" | "right"
  size?: "default" | "xs"
  mono?: boolean
  tone?: "default" | "muted" | "primary"
  weight?: "normal" | "medium" | "semibold" | "bold"
  sticky?: boolean
  selected?: boolean
}) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        align === "right" && "text-right",
        align === "center" && "text-center",
        align === "left" && "text-left",
        size === "xs" && "text-xs",
        mono && "font-mono tabular-nums",
        tone === "muted" && "text-muted-foreground",
        tone === "primary" && "text-primary",
        weight === "medium" && "font-medium",
        weight === "semibold" && "font-semibold",
        weight === "bold" && "font-bold",
        sticky &&
          (selected
            ? "sticky left-0 z-10 border-r border-border/60 bg-card bg-linear-to-r from-primary/12 to-primary/12 group-hover/row:from-primary/15 group-hover/row:to-primary/15"
            : "sticky left-0 z-10 border-r border-border/60 bg-card group-hover/row:bg-muted"),
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}

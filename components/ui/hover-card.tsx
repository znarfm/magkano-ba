"use client"

import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card"
import { cn } from "cn"

function HoverCard({ ...props }: PreviewCardPrimitive.Root.Props) {
  return <PreviewCardPrimitive.Root data-slot="hover-card" {...props} />
}

function HoverCardTrigger({ ...props }: PreviewCardPrimitive.Trigger.Props) {
  return (
    <PreviewCardPrimitive.Trigger data-slot="hover-card-trigger" {...props} />
  )
}

function HoverCardContent({
  className,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 4,
  ...props
}: PreviewCardPrimitive.Popup.Props &
  Pick<
    PreviewCardPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <PreviewCardPrimitive.Portal data-slot="hover-card-portal">
      <PreviewCardPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <PreviewCardPrimitive.Popup
          data-slot="hover-card-content"
          className={cn(
            "z-50 w-64 origin-(--transform-origin) rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 ease-(--ease-ledger) outline-hidden data-open:animate-in data-open:duration-220 data-open:fade-in-0 data-open:zoom-in-95 data-open:data-[side=bottom]:slide-in-from-top-2 data-open:data-[side=inline-end]:slide-in-from-left-2 data-open:data-[side=inline-start]:slide-in-from-right-2 data-open:data-[side=left]:slide-in-from-right-2 data-open:data-[side=right]:slide-in-from-left-2 data-open:data-[side=top]:slide-in-from-bottom-2 data-closed:animate-out data-closed:duration-150 data-closed:ease-(--ease-ledger-exit) data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:data-[side=bottom]:slide-out-to-top-2 data-closed:data-[side=left]:slide-out-to-right-2 data-closed:data-[side=right]:slide-out-to-left-2 data-closed:data-[side=top]:slide-out-to-bottom-2",
            className
          )}
          {...props}
        />
      </PreviewCardPrimitive.Positioner>
    </PreviewCardPrimitive.Portal>
  )
}

export { HoverCard, HoverCardTrigger, HoverCardContent }

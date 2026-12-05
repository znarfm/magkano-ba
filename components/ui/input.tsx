import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

function Input({
  className,
  type,
  size = "default",
  mono = false,
  surface = "default",
  hasLeadingIcon = false,
  hasTrailingAction = false,
  ...props
}: Omit<React.ComponentProps<"input">, "size"> & {
  size?: "default" | "sm"
  mono?: boolean
  surface?: "default" | "background" | "card"
  hasLeadingIcon?: boolean
  hasTrailingAction?: boolean
}) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        size === "sm" && "text-xs md:text-xs",
        mono && "font-mono tabular-nums",
        surface === "background" && "bg-background",
        surface === "card" && "bg-card",
        hasLeadingIcon && "pl-8",
        hasTrailingAction && "pr-8",
        className
      )}
      {...props}
    />
  )
}

export { Input }

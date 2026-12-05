import { cn } from "cn"

function Skeleton({
  className,
  rounded = "md",
  ...props
}: React.ComponentProps<"div"> & { rounded?: "md" | "xl" }) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "animate-pulse bg-muted",
        rounded === "xl" ? "rounded-xl" : "rounded-md",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }

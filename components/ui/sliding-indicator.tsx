"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { cn } from "cn"

/**
 * Positions a sliding highlight pill behind the active child matching
 * `[aria-current="page"]` or `[aria-pressed="true"]` inside a `relative`
 * flex container.
 */
export function SlidingIndicator({
  activeKey,
  variant = "bordered",
  className,
}: {
  activeKey: string
  variant?: "elevated" | "bordered"
  className?: string
}) {
  const pillRef = useRef<HTMLSpanElement>(null)
  const [state, setState] = useState<{
    left: number
    width: number
    animate: boolean
  } | null>(null)

  useLayoutEffect(() => {
    const pill = pillRef.current
    const container = pill?.parentElement
    if (!container) return

    const measure = () => {
      const active = container.querySelector<HTMLElement>(
        '[aria-current="page"], [aria-pressed="true"]'
      )
      if (!active) {
        setState(null)
        return
      }
      setState((prev) => ({
        left: active.offsetLeft,
        width: active.offsetWidth,
        animate: prev !== null,
      }))
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
  }, [activeKey])

  if (!state) {
    return (
      <span
        ref={pillRef}
        aria-hidden="true"
        className="pointer-events-none hidden"
      />
    )
  }

  return (
    <span
      ref={pillRef}
      aria-hidden="true"
      style={{
        transform: `translateX(${state.left}px)`,
        width: `${state.width}px`,
      }}
      className={cn(
        "pointer-events-none absolute top-0.5 bottom-0.5 left-0 rounded-md bg-background",
        variant === "elevated" ? "shadow-xs" : "border border-border",
        state.animate &&
          "transition-[transform,width] duration-200 ease-(--ease-ledger)",
        className
      )}
    />
  )
}

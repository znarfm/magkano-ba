"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { cn } from "cn"

const LEAD_EASE = "cubic-bezier(0.22, 1.08, 0.36, 1)"
const TRAIL_EASE = "cubic-bezier(0.32, 0.72, 0, 1)"

interface IndicatorState {
  left: number
  right: number
  direction: "left" | "right" | null
  animate: boolean
  moving: boolean
}

/**
 * Positions a liquid-style sliding highlight pill behind the active child
 * matching `[aria-current="page"]` or `[aria-pressed="true"]` inside a
 * `relative` flex container. Leading and trailing edges travel on staggered
 * curves so the pill stretches smoothly across tabs and settles like a droplet.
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
  const settleTimerRef = useRef<number | null>(null)
  const [state, setState] = useState<IndicatorState | null>(null)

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
      const nextLeft = active.offsetLeft
      const nextRight =
        container.scrollWidth - (active.offsetLeft + active.offsetWidth)

      setState((prev) => {
        if (!prev) {
          return {
            left: nextLeft,
            right: nextRight,
            direction: null,
            animate: false,
            moving: false,
          }
        }
        const changed =
          Math.abs(prev.left - nextLeft) > 1 ||
          Math.abs(prev.right - nextRight) > 1
        if (!changed) return prev

        const direction = nextLeft > prev.left ? "right" : "left"
        if (settleTimerRef.current !== null) {
          window.clearTimeout(settleTimerRef.current)
        }
        settleTimerRef.current = window.setTimeout(() => {
          setState((curr) => (curr ? { ...curr, moving: false } : null))
        }, 440)

        return {
          left: nextLeft,
          right: nextRight,
          direction,
          animate: true,
          moving: true,
        }
      })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => {
      observer.disconnect()
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current)
      }
    }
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

  const movingRight = state.direction === "right"
  const leftTransition = movingRight
    ? `left 460ms ${TRAIL_EASE}`
    : `left 320ms ${LEAD_EASE}`
  const rightTransition = movingRight
    ? `right 320ms ${LEAD_EASE}`
    : `right 460ms ${TRAIL_EASE}`

  return (
    <span
      ref={pillRef}
      aria-hidden="true"
      style={{
        left: `${state.left}px`,
        right: `${state.right}px`,
        transition: state.animate
          ? `${leftTransition}, ${rightTransition}, transform 220ms ${TRAIL_EASE}, box-shadow 260ms ${TRAIL_EASE}`
          : undefined,
      }}
      className={cn(
        "pointer-events-none absolute top-0.5 bottom-0.5 rounded-md bg-background/95",
        variant === "elevated" ? "shadow-xs" : "border border-border",
        state.moving && "scale-y-95 shadow-sm",
        className
      )}
    />
  )
}

"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { cn } from "cn"

const LIQUID_EASE = "cubic-bezier(0.32, 0.72, 0, 1)"
const LIQUID_DURATION_MS = 420

interface IndicatorRect {
  left: number
  width: number
}

/**
 * Positions a liquid-style sliding highlight pill behind the active child
 * matching `[aria-current="page"]` or `[aria-pressed="true"]` inside a
 * `relative` flex container. Uses the Web Animations API with a symmetric
 * mid-flight stretch keyframe so left and right travel feel identical.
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
  const animRef = useRef<Animation | null>(null)
  const prevRectRef = useRef<IndicatorRect | null>(null)
  const [rect, setRect] = useState<IndicatorRect | null>(null)

  useLayoutEffect(() => {
    const pill = pillRef.current
    const container = pill?.parentElement
    if (!container) return

    const measure = (allowAnimate: boolean) => {
      const active = container.querySelector<HTMLElement>(
        '[aria-current="page"], [aria-pressed="true"]'
      )
      if (!active) {
        prevRectRef.current = null
        setRect(null)
        return
      }
      const next: IndicatorRect = {
        left: active.offsetLeft,
        width: active.offsetWidth,
      }
      const prev = prevRectRef.current
      prevRectRef.current = next
      setRect(next)

      if (!allowAnimate || !prev || !pill) return
      const delta = next.left - prev.left
      if (Math.abs(delta) <= 1 && Math.abs(next.width - prev.width) <= 1) return

      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
      animRef.current?.cancel()
      if (reduced) return

      const stretch = Math.min(Math.abs(delta) * 0.28, 72)
      const peakWidth = Math.max(prev.width, next.width) + stretch
      const midLeft =
        delta > 0
          ? prev.left + delta * 0.35
          : next.left + Math.abs(delta) * 0.65 - stretch

      animRef.current = pill.animate(
        [
          {
            left: `${prev.left}px`,
            width: `${prev.width}px`,
            transform: "scaleY(1)",
          },
          {
            left: `${midLeft}px`,
            width: `${peakWidth}px`,
            transform: "scaleY(0.93)",
            offset: 0.38,
          },
          {
            left: `${next.left}px`,
            width: `${next.width}px`,
            transform: "scaleY(1)",
          },
        ],
        {
          duration: LIQUID_DURATION_MS,
          easing: LIQUID_EASE,
        }
      )
    }

    measure(true)
    const observer = new ResizeObserver(() => measure(false))
    observer.observe(container)
    return () => observer.disconnect()
  }, [activeKey])

  if (!rect) {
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
        left: `${rect.left}px`,
        width: `${rect.width}px`,
      }}
      className={cn(
        "pointer-events-none absolute top-0.5 bottom-0.5 rounded-md bg-background/95",
        variant === "elevated" ? "shadow-xs" : "border border-border",
        className
      )}
    />
  )
}

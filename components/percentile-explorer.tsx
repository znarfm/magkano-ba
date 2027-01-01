"use client"

import React, { useId } from "react"
import type { PercentileStats, SeniorityBand } from "@/lib/types"
import {
  prepareSeniorityCurveData,
  SeniorityCurvePoint,
} from "@/lib/chart-adapters"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatPhp, formatPhpK } from "@/lib/utils"
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion"
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts"
import { IconAlertCircle } from "@tabler/icons-react"

interface PercentileExplorerProps {
  bySeniority: Record<SeniorityBand, PercentileStats>
  cpiAdjusted: boolean
  takeHomeParity: boolean
}

const chartConfig = {
  p75: {
    label: "P75 Upper",
    color: "var(--chart-2)",
  },
  p50: {
    label: "Median (P50)",
    color: "var(--chart-1)",
  },
  p25: {
    label: "P25 Floor",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig

export function PercentileExplorer({
  bySeniority,
  cpiAdjusted,
  takeHomeParity,
}: PercentileExplorerProps) {
  const prefersReducedMotion = usePrefersReducedMotion()
  const chartData = prepareSeniorityCurveData(bySeniority).map((d) => ({
    ...d,
    iqrRange: [d.p25, d.p75] as [number, number],
  }))
  const gradientId = `iqr-gradient-${useId().replace(/:/g, "")}`
  const lowSampleBands = chartData.filter((d) => d.isLowSample)
  const isEmpty = chartData.every((d) => d.count === 0)
  const activeBands = chartData.filter((d) => d.count > 0).length

  return (
    <Card variant="flat">
      <CardHeader bordered>
        <div className="flex flex-row flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <CardTitle size="compact">
              Career Compensation Progression
            </CardTitle>
            <Badge variant="secondary" mono tone="muted">
              {cpiAdjusted ? "2026 CPI" : "Nominal"} ·{" "}
              {takeHomeParity ? "Net" : "Gross"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 border-t border-dashed border-(--chart-3)" />
              P25 Floor
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <span className="h-0.5 w-3 bg-(--chart-1)" />
              Median P50
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 border-t border-dashed border-(--chart-2)" />
              P75 Top
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent spacing="top">
        {isEmpty ? (
          <div className="flex h-[290px] flex-col items-center justify-center space-y-2 rounded-xl border border-dashed border-border p-6 text-center">
            <IconAlertCircle className="size-6 text-muted-foreground" />
            <div className="text-sm font-medium text-foreground">
              No compensation records in this filter slice
            </div>
          </div>
        ) : (
          <>
            {lowSampleBands.length > 0 && (
              <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
                <IconAlertCircle className="size-3.5 shrink-0 text-primary" />
                <span>Low sample size (&lt;5 records):</span>
                {lowSampleBands.map((b) => (
                  <Badge
                    key={b.bandKey}
                    variant="secondary"
                    size="compact"
                    mono
                  >
                    {b.label} (n={b.count})
                  </Badge>
                ))}
              </div>
            )}

            <ChartContainer
              config={chartConfig}
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- composite SVG chart container
              role="img"
              aria-label={`Career compensation progression curve (${cpiAdjusted ? "2026 CPI" : "Nominal"}, ${takeHomeParity ? "Net" : "Gross"}) showing P25, median P50, and P75 across ${activeBands} seniority bands`}
              className="h-[290px] w-full"
            >
              <ComposedChart
                data={chartData}
                margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--color-p50)"
                      stopOpacity={0.18}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-p50)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                  strokeOpacity={0.6}
                />
                <XAxis
                  dataKey="label"
                  stroke="var(--muted-foreground)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val: string) => val.replace(/ \(.+\)$/, "")}
                />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={formatPhpK}
                />
                <ChartTooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const pt = payload[0].payload as SeniorityCurvePoint
                    return (
                      <div className="space-y-2 rounded-xl border border-border bg-popover p-3 text-xs shadow-lg">
                        <div className="flex items-center justify-between gap-3 font-semibold text-foreground">
                          <span>{pt.label}</span>
                          <Badge variant="secondary" mono>
                            n = {pt.count}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-3 gap-3 pt-1 font-mono text-xs tabular-nums">
                          <div>
                            <span className="text-xs text-muted-foreground">
                              P25 Floor
                            </span>
                            <div className="font-medium text-foreground">
                              {formatPhp(pt.p25)}
                            </div>
                          </div>
                          <div>
                            <span className="text-xs font-semibold text-primary">
                              Median P50
                            </span>
                            <div className="font-bold text-foreground">
                              {formatPhp(pt.p50)}
                            </div>
                          </div>
                          <div>
                            <span className="text-xs text-muted-foreground">
                              P75 Top
                            </span>
                            <div className="font-medium text-foreground">
                              {formatPhp(pt.p75)}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between border-t border-border pt-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                          <span>Interquartile Spread</span>
                          <span className="font-semibold text-foreground">
                            {formatPhp(pt.iqrSpread)}
                          </span>
                        </div>
                      </div>
                    )
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="iqrRange"
                  stroke="none"
                  fill={`url(#${gradientId})`}
                  activeDot={false}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={300}
                  animationEasing="ease-out"
                />
                <Line
                  type="monotone"
                  dataKey="p25"
                  stroke="var(--color-p25)"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={{ r: 2.5, fill: "var(--color-p25)" }}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={300}
                  animationEasing="ease-out"
                />
                <Line
                  type="monotone"
                  dataKey="p50"
                  stroke="var(--color-p50)"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "var(--color-p50)" }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={300}
                  animationEasing="ease-out"
                />
                <Line
                  type="monotone"
                  dataKey="p75"
                  stroke="var(--color-p75)"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={{ r: 2.5, fill: "var(--color-p75)" }}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={300}
                  animationEasing="ease-out"
                />
              </ComposedChart>
            </ChartContainer>
          </>
        )}
      </CardContent>
    </Card>
  )
}

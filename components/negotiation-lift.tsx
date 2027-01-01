"use client"

import React from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { prepareNegotiationChartData } from "@/lib/chart-adapters"
import { formatPhp, formatPhpK } from "@/lib/utils"
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Cell } from "recharts"
import { IconAlertCircle } from "@tabler/icons-react"

interface NegotiationLiftProps {
  lift: {
    negotiatedMedian: number
    nonNegotiatedMedian: number
    liftPhp: number
    liftPercent: number
    negotiatedCount: number
    nonNegotiatedCount: number
    negotiatedStats?: { p25: number; p50: number; p75: number }
    nonNegotiatedStats?: { p25: number; p50: number; p75: number }
  }
}

const chartConfig = {
  median: {
    label: "Median Monthly Pay",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

export function NegotiationLift({ lift }: NegotiationLiftProps) {
  const prefersReducedMotion = usePrefersReducedMotion()
  const chartData = prepareNegotiationChartData(lift)
  const hasData = lift.negotiatedCount > 0 && lift.nonNegotiatedCount > 0
  const isLowSample =
    hasData && (lift.negotiatedCount < 5 || lift.nonNegotiatedCount < 5)

  return (
    <Card variant="flat" className="flex h-full flex-col justify-between">
      <CardHeader bordered>
        <div className="flex items-center justify-between gap-2">
          <CardTitle size="compact">Negotiation Lift</CardTitle>
          {hasData && (
            <Badge variant="secondary" mono>
              {lift.liftPercent > 0 ? "+" : ""}
              {lift.liftPercent}% Median
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent
        spacing="top"
        className="flex flex-1 flex-col justify-between"
      >
        <div className="flex flex-1 flex-col justify-between space-y-4">
          {!hasData ? (
            <div className="flex h-[195px] flex-col items-center justify-center space-y-2 rounded-xl border border-dashed border-border p-6 text-center">
              <IconAlertCircle className="size-6 text-muted-foreground" />
              <div className="text-xs font-medium text-foreground">
                Insufficient negotiation records in current filter slice
              </div>
            </div>
          ) : (
            <>
              {isLowSample && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
                  <IconAlertCircle className="size-3.5 shrink-0 text-primary" />
                  <span>Low sample size (&lt;5 records):</span>
                  {lift.negotiatedCount < 5 && (
                    <Badge variant="secondary" size="compact" mono>
                      Negotiated (n={lift.negotiatedCount})
                    </Badge>
                  )}
                  {lift.nonNegotiatedCount < 5 && (
                    <Badge variant="secondary" size="compact" mono>
                      Initial (n={lift.nonNegotiatedCount})
                    </Badge>
                  )}
                </div>
              )}

              <ChartContainer
                config={chartConfig}
                // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- composite SVG chart container
                role="img"
                aria-label={`Negotiation lift bar chart: negotiated median ${formatPhp(lift.negotiatedMedian)} per month (n=${lift.negotiatedCount}) vs accepted initial offer ${formatPhp(lift.nonNegotiatedMedian)} per month (n=${lift.nonNegotiatedCount})`}
                className="h-[195px] w-full"
              >
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                    strokeOpacity={0.6}
                  />
                  <XAxis
                    dataKey="category"
                    stroke="var(--muted-foreground)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="var(--muted-foreground)"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={formatPhpK}
                  />
                  <ChartTooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null
                      const pt = payload[0].payload as (typeof chartData)[0]
                      return (
                        <div className="space-y-1.5 rounded-xl border border-border bg-popover p-3 text-xs shadow-lg">
                          <div className="font-semibold text-foreground">
                            {pt.category}
                          </div>
                          <div className="font-mono text-sm font-bold text-primary tabular-nums">
                            Median: {formatPhp(pt.median)}/mo
                          </div>
                          <div className="font-mono text-xs text-muted-foreground tabular-nums">
                            P25-P75: {formatPhp(pt.p25)} - {formatPhp(pt.p75)}
                          </div>
                          <div className="border-t border-border pt-1 font-mono text-xs text-muted-foreground tabular-nums">
                            Sample: n = {pt.count.toLocaleString()} offers
                          </div>
                        </div>
                      )
                    }}
                  />
                  <Bar
                    dataKey="median"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={300}
                    animationEasing="ease-out"
                  >
                    <Cell fill="var(--chart-1)" />
                    <Cell fill="var(--chart-4)" />
                  </Bar>
                </BarChart>
              </ChartContainer>

              <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                <div>
                  <div className="font-medium text-foreground">
                    Observed Median Gap
                  </div>
                  <div className="font-mono text-xs text-muted-foreground tabular-nums">
                    {lift.liftPhp > 0 ? "+" : lift.liftPhp < 0 ? "-" : ""}
                    {formatPhp(Math.abs(lift.liftPhp) * 13)}/yr (13 mos)
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-base font-bold text-primary tabular-nums">
                    {lift.liftPhp > 0 ? "+" : lift.liftPhp < 0 ? "-" : ""}
                    {formatPhp(Math.abs(lift.liftPhp))}/mo
                  </div>
                  <div className="font-mono text-xs text-muted-foreground tabular-nums">
                    n={lift.negotiatedCount + lift.nonNegotiatedCount}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

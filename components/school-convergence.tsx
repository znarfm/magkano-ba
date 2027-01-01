"use client"

import React, { useState } from "react"
import type { PercentileStats, SchoolTierGroup } from "@/lib/types"
import {
  prepareSchoolConvergenceData,
  GranularSchoolPoint,
} from "@/lib/chart-adapters"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatPhp, formatPhpK } from "@/lib/utils"
import { SlidingIndicator } from "@/components/ui/sliding-indicator"
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts"
import { IconSearch } from "@tabler/icons-react"

interface SchoolConvergenceProps {
  bySchoolTier: Record<SchoolTierGroup, PercentileStats>
  granularSchools?: GranularSchoolPoint[]
  cpiAdjusted: boolean
  takeHomeParity: boolean
  maxDisplay?: number
}

const chartConfig = {
  median: {
    label: "Median Monthly Pay",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

export function SchoolConvergence({
  bySchoolTier,
  granularSchools = [],
  cpiAdjusted,
  takeHomeParity,
  maxDisplay = 15,
}: SchoolConvergenceProps) {
  const prefersReducedMotion = usePrefersReducedMotion()
  const [viewMode, setViewMode] = useState<"granular" | "tiers">(
    granularSchools.length > 0 ? "granular" : "tiers"
  )
  const [searchQuery, setSearchQuery] = useState("")

  const tierChartData = prepareSchoolConvergenceData(bySchoolTier)

  const filteredGranularData = granularSchools.filter((s) => {
    if (!searchQuery.trim()) return true
    return (
      s.school.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.tierLabel.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })

  interface ChartItem {
    label: string
    median: number
    p25: number
    p75: number
    count: number
    tierLabel?: string
  }

  const activeData: ChartItem[] =
    viewMode === "granular"
      ? (maxDisplay > 0
          ? filteredGranularData.slice(0, maxDisplay)
          : filteredGranularData
        ).map((s) => ({
          label: s.school,
          median: s.median,
          p25: s.p25,
          p75: s.p75,
          count: s.count,
          tierLabel: s.tierLabel,
        }))
      : tierChartData.map((t) => ({
          label: t.label,
          median: t.median,
          p25: t.p25,
          p75: t.p75,
          count: t.count,
          tierLabel: t.label,
        }))

  return (
    <Card variant="flat">
      <CardHeader bordered>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle size="compact">
              Alma Mater Compensation Benchmarks
            </CardTitle>
            <Badge variant="secondary" mono tone="muted">
              {cpiAdjusted ? "2026 CPI" : "Nominal"} ·{" "}
              {takeHomeParity ? "Net" : "Gross"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewMode === "granular" && (
              <div className="relative w-44">
                <IconSearch className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  size="sm"
                  surface="background"
                  hasLeadingIcon
                  aria-label="Filter universities"
                  placeholder="Filter school..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            )}

            <fieldset
              aria-label="Alma mater benchmark view mode"
              className="relative m-0 flex min-w-0 items-center rounded-lg border border-border bg-muted/40 p-0.5"
            >
              <SlidingIndicator activeKey={viewMode} variant="bordered" />
              <button
                type="button"
                aria-pressed={viewMode === "granular"}
                onClick={() => setViewMode("granular")}
                className={`transition-press relative z-10 min-h-10 rounded-md px-2.5 py-1.5 text-xs font-medium active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-7 md:py-1 ${
                  viewMode === "granular"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Universities ({granularSchools.length})
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "tiers"}
                onClick={() => setViewMode("tiers")}
                className={`transition-press relative z-10 min-h-10 rounded-md px-2.5 py-1.5 text-xs font-medium active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-7 md:py-1 ${
                  viewMode === "tiers"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Tiers
              </button>
            </fieldset>
          </div>
        </div>
      </CardHeader>

      <CardContent spacing="top">
        {activeData.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-xs text-muted-foreground">
            {viewMode === "granular"
              ? "No university matches found."
              : "No school tier data matches the current filter selection."}
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- composite SVG chart container
            role="img"
            aria-label={`Alma mater compensation benchmark bar chart showing ${activeData.length} ${viewMode === "granular" ? "universities" : "school tiers"} (${cpiAdjusted ? "2026 CPI" : "Nominal"}, ${takeHomeParity ? "Net" : "Gross"})`}
            className="h-[var(--chart-height)] w-full"
            style={
              {
                "--chart-height": `${Math.max(220, activeData.length * 30 + 32)}px`,
              } as React.CSSProperties
            }
          >
            <BarChart
              data={activeData}
              layout="vertical"
              margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="var(--border)"
                strokeOpacity={0.6}
              />
              <XAxis
                type="number"
                stroke="var(--muted-foreground)"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatPhpK}
              />
              <YAxis
                dataKey="label"
                type="category"
                stroke="var(--muted-foreground)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                width={116}
                tickFormatter={(val: string) =>
                  val.length > 18 ? `${val.slice(0, 17)}…` : val
                }
              />
              <ChartTooltip
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null
                  const pt = payload[0].payload as (typeof activeData)[0]
                  return (
                    <div className="space-y-1.5 rounded-xl border border-border bg-popover p-3 text-xs shadow-lg">
                      <div className="font-semibold text-foreground">
                        {pt.label}
                      </div>
                      {pt.tierLabel && (
                        <div className="text-xs text-muted-foreground">
                          {pt.tierLabel}
                        </div>
                      )}
                      <div className="font-mono font-bold text-primary tabular-nums">
                        Median: {formatPhp(pt.median)}/mo
                      </div>
                      <div className="grid grid-cols-2 gap-2 font-mono text-xs text-muted-foreground tabular-nums">
                        <span>P25: {formatPhp(pt.p25)}</span>
                        <span>P75: {formatPhp(pt.p75)}</span>
                      </div>
                      <div className="border-t border-border pt-1 font-mono text-xs text-muted-foreground tabular-nums">
                        Sample: n = {pt.count} graduates
                      </div>
                    </div>
                  )
                }}
              />
              <Bar
                dataKey="median"
                name="Median Monthly Pay"
                fill="var(--color-median)"
                radius={[0, 4, 4, 0]}
                maxBarSize={18}
                isAnimationActive={!prefersReducedMotion}
                animationDuration={300}
                animationEasing="ease-out"
              />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}

"use client"

import React, { useState } from "react"
import type { MacroIndustry } from "@/lib/types"
import {
  prepareBenefitsMatrixData,
  IndustryBenefitsPoint,
} from "@/lib/chart-adapters"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatPhp, formatPhpK } from "@/lib/utils"
import { SlidingIndicator } from "@/components/ui/sliding-indicator"
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts"
import { IconAlertCircle } from "@tabler/icons-react"

interface BenefitsMatrixProps {
  matrix: Record<
    MacroIndustry,
    {
      sampleCount: number
      medianGuaranteedMonths: number
      medianAllowancePhp: number
      avgLeaveDays: number
    }
  >
}

const chartConfig = {
  guaranteedMonths: {
    label: "Guaranteed Months",
    color: "var(--chart-1)",
  },
  allowancePhp: {
    label: "Monthly Allowance (PHP)",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig

export function BenefitsMatrix({ matrix }: BenefitsMatrixProps) {
  const prefersReducedMotion = usePrefersReducedMotion()
  const chartData = prepareBenefitsMatrixData(matrix)
  const plotData = chartData.map((d) => ({
    ...d,
    guaranteedMonthsPlot: d.guaranteedMonths >= 12 ? d.guaranteedMonths : null,
  }))
  const maxGuaranteedMonths = Math.max(
    16,
    ...chartData.map((d) => d.guaranteedMonths)
  )
  const [viewMode, setViewMode] = useState<"chart" | "table">("table")

  return (
    <Card variant="flat">
      <CardHeader bordered>
        <div className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle size="compact">
            Total Compensation & Perks by Industry
          </CardTitle>
            <fieldset
              aria-label="Industry benefits view mode"
              className="relative m-0 flex min-w-0 items-center rounded-lg border border-border bg-muted/40 p-0.5"
            >
            <SlidingIndicator activeKey={viewMode} variant="bordered" />
            <button
              type="button"
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={`transition-press relative z-10 min-h-10 rounded-md px-2.5 py-1.5 text-xs font-medium active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-7 md:py-1 ${
                viewMode === "table"
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Ledger Table
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "chart"}
              onClick={() => setViewMode("chart")}
              className={`transition-press relative z-10 min-h-10 rounded-md px-2.5 py-1.5 text-xs font-medium active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-7 md:py-1 ${
                viewMode === "chart"
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Visual Chart
            </button>
          </fieldset>
        </div>
      </CardHeader>

      <CardContent spacing="top">
        {viewMode === "chart" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-xs bg-(--chart-1)" />
                Guaranteed Months (left axis)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-xs bg-(--chart-3)" />
                Monthly Allowance (right axis)
              </span>
            </div>

            <ChartContainer
              config={chartConfig}
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- composite SVG chart container
              role="img"
              aria-label={`Total compensation and perks chart across ${chartData.length} industries comparing guaranteed months and median monthly allowance`}
              className="h-[320px] w-full"
            >
              <BarChart
                data={plotData}
                margin={{ top: 10, right: 12, left: 0, bottom: 52 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                  strokeOpacity={0.6}
                />
                <XAxis
                  dataKey="industry"
                  stroke="var(--muted-foreground)"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                  tickFormatter={(val: string) =>
                    val.length > 14 ? `${val.slice(0, 13)}…` : val
                  }
                />
                <YAxis
                  yAxisId="left"
                  domain={[12, maxGuaranteedMonths]}
                  stroke="var(--muted-foreground)"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val: number) => `${val} mos`}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="var(--muted-foreground)"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={formatPhpK}
                />
                <ChartTooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const pt = payload[0].payload as IndustryBenefitsPoint
                    return (
                      <div className="space-y-1.5 rounded-xl border border-border bg-popover p-3 text-xs shadow-lg">
                        <div className="font-semibold text-foreground">
                          {pt.industry}
                        </div>
                        <div className="font-mono font-bold text-primary tabular-nums">
                          Guaranteed:{" "}
                          {pt.guaranteedMonths > 0
                            ? `${pt.guaranteedMonths} Months Pay`
                            : "N/A"}
                        </div>
                        <div className="font-mono font-medium text-foreground tabular-nums">
                          Allowance:{" "}
                          {pt.allowancePhp > 0
                            ? `${formatPhp(pt.allowancePhp)}/mo`
                            : "None"}
                        </div>
                        <div className="font-mono text-xs text-muted-foreground tabular-nums">
                          Vacation Leaves:{" "}
                          {pt.leaveDays > 0 ? `${pt.leaveDays} days` : "N/A"} /
                          Sample: n={pt.sampleCount}
                          {pt.sampleCount < 5 ? " (low sample)" : ""}
                        </div>
                      </div>
                    )
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="guaranteedMonthsPlot"
                  name="Guaranteed Months"
                  fill="var(--color-guaranteedMonths)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={300}
                  animationEasing="ease-out"
                />
                <Bar
                  yAxisId="right"
                  dataKey="allowancePhp"
                  name="Monthly Allowance"
                  fill="var(--color-allowancePhp)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={300}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ChartContainer>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead size="xs" tone="muted">
                  Industry
                </TableHead>
                <TableHead align="center" size="xs" tone="muted">
                  Guaranteed Months
                </TableHead>
                <TableHead align="right" size="xs" tone="muted">
                  Median Allowance
                </TableHead>
                <TableHead align="center" size="xs" tone="muted">
                  Avg Leaves
                </TableHead>
                <TableHead align="right" size="xs" tone="muted">
                  Sample (n)
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {chartData.map((row) => (
                <TableRow key={row.industryKey}>
                  <TableCell size="xs" weight="medium">
                    {row.industry}
                  </TableCell>
                  <TableCell align="center" size="xs">
                    <Badge
                      variant={
                        row.guaranteedMonths >= 14 ? "default" : "secondary"
                      }
                      mono
                    >
                      {row.guaranteedMonths > 0
                        ? `${row.guaranteedMonths} mos`
                        : "N/A"}
                    </Badge>
                  </TableCell>
                  <TableCell align="right" size="xs" mono weight="medium">
                    {row.allowancePhp > 0
                      ? formatPhp(row.allowancePhp)
                      : "None"}
                  </TableCell>
                  <TableCell align="center" size="xs" mono>
                    {row.leaveDays > 0 ? `${row.leaveDays} days` : "N/A"}
                  </TableCell>
                  <TableCell align="right" size="xs" mono tone="muted">
                    <span className="inline-flex items-center justify-end gap-1">
                      {row.sampleCount < 5 && (
                        <IconAlertCircle
                          className="size-3 text-primary"
                          aria-label="Low sample size (fewer than 5 records)"
                        />
                      )}
                      {row.sampleCount}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

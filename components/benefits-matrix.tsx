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
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts"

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
  const chartData = prepareBenefitsMatrixData(matrix)
  const [viewMode, setViewMode] = useState<"chart" | "table">("table")

  return (
    <Card variant="flat">
      <CardHeader bordered>
        <div className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle size="compact">
            Total Compensation & Perks by Industry
          </CardTitle>
          <div className="flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
            <button
              type="button"
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={`min-h-8 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-7 md:py-1 ${
                viewMode === "table"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Ledger Table
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "chart"}
              onClick={() => setViewMode("chart")}
              className={`min-h-8 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-7 md:py-1 ${
                viewMode === "chart"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Visual Chart
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent spacing="top">
        {viewMode === "chart" ? (
          <ChartContainer config={chartConfig} className="h-[290px] w-full">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 16, left: 0, bottom: 28 }}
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
                angle={-25}
                textAnchor="end"
                interval={0}
              />
              <YAxis
                yAxisId="left"
                domain={[
                  12,
                  Math.max(16, ...chartData.map((d) => d.guaranteedMonths)),
                ]}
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
                      <div className="font-mono text-xs text-muted-foreground">
                        Vacation Leaves:{" "}
                        {pt.leaveDays > 0 ? `${pt.leaveDays} days` : "N/A"} /
                        Sample: n={pt.sampleCount}
                      </div>
                    </div>
                  )
                }}
              />
              <Bar
                yAxisId="left"
                dataKey="guaranteedMonths"
                name="Guaranteed Months"
                fill="var(--color-guaranteedMonths)"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
              <Bar
                yAxisId="right"
                dataKey="allowancePhp"
                name="Monthly Allowance"
                fill="var(--color-allowancePhp)"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
            </BarChart>
          </ChartContainer>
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
                    {row.sampleCount}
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

"use client"

import React, { useState } from "react"
import type { MacroIndustry } from "@/lib/types"
import {
  prepareBenefitsMatrixData,
  IndustryBenefitsPoint,
} from "@/lib/chart-adapters"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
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
          <div>
            <CardTitle size="compact">
              Total Compensation & Perks by Industry
            </CardTitle>
            <CardDescription size="compact">
              Guaranteed bonus months (13th-16th month), monthly de minimis
              allowances, and annual vacation leaves.
            </CardDescription>
          </div>
          <div className="flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
            <button
              type="button"
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={`rounded-md px-2.5 py-0.5 text-xs font-medium transition-colors ${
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
              className={`rounded-md px-2.5 py-0.5 text-xs font-medium transition-colors ${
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
                domain={[12, 16]}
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
                        Guaranteed: {pt.guaranteedMonths} Months Pay
                      </div>
                      <div className="font-mono font-medium text-foreground tabular-nums">
                        Allowance:{" "}
                        {pt.allowancePhp > 0
                          ? `${formatPhp(pt.allowancePhp)}/mo`
                          : "None"}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        Vacation Leaves: {pt.leaveDays} days / Sample: n=
                        {pt.sampleCount}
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
                      {row.guaranteedMonths} mos
                    </Badge>
                  </TableCell>
                  <TableCell align="right" size="xs" mono weight="medium">
                    {row.allowancePhp > 0
                      ? formatPhp(row.allowancePhp)
                      : "None"}
                  </TableCell>
                  <TableCell align="center" size="xs" mono>
                    {row.leaveDays} days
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

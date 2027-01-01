"use client"

import React, { useState } from "react"
import { DEFAULT_LOCAL_BENEFITS, calculateNetArbitrage } from "@/lib/economics"
import { prepareStackedArbitrageData } from "@/lib/chart-adapters"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatPhp, formatPhpK } from "@/lib/utils"
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts"

const GUARANTEED_MONTHS_OPTIONS = [
  { value: "12", label: "12 Mos (No 13th Month)" },
  { value: "13", label: "13 Mos (PH Legal Standard)" },
  { value: "14", label: "14 Mos" },
  { value: "15", label: "15 Mos" },
  { value: "16", label: "16 Mos (Top Tier Bank/FMCG)" },
]

const chartConfig = {
  netTakeHome: {
    label: "Net Take-Home",
    color: "var(--chart-1)",
  },
  benefits: {
    label: "Amortized Benefits",
    color: "var(--chart-3)",
  },
  statutory: {
    label: "Statutory (SSS/PHIC/HDMF)",
    color: "var(--chart-2)",
  },
  tax: {
    label: "Income Tax",
    color: "var(--chart-4)",
  },
} satisfies ChartConfig

const SWATCH_CLASSES: Record<string, string> = {
  netTakeHome: "bg-(--chart-1)",
  benefits: "bg-(--chart-3)",
  statutory: "bg-(--chart-2)",
  tax: "bg-(--chart-4)",
}

const LEGEND_ITEMS = Object.entries(chartConfig).map(([key, item]) => ({
  key,
  label: item.label,
  swatchClass: SWATCH_CLASSES[key] ?? "bg-(--chart-1)",
}))

export function NetArbitrageSimulator() {
  const prefersReducedMotion = usePrefersReducedMotion()
  const [localGross, setLocalGross] = useState<number>(60000)
  const [guaranteedMonths, setGuaranteedMonths] = useState<number>(
    DEFAULT_LOCAL_BENEFITS.guaranteedMonths
  )
  const [allowance, setAllowance] = useState<number>(
    DEFAULT_LOCAL_BENEFITS.monthlyAllowancePhp
  )
  const [hmoAnnual, setHmoAnnual] = useState<number>(
    DEFAULT_LOCAL_BENEFITS.hmoValueAnnualPhp
  )

  const result = calculateNetArbitrage(
    localGross || 0,
    guaranteedMonths,
    allowance || 0,
    hmoAnnual || 0
  )

  const stackedData = prepareStackedArbitrageData(result)

  return (
    <Card variant="flat" className="overflow-hidden">
      <CardHeader bordered>
        <div className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle size="compact">
            PH Local vs. Foreign Remote Net Arbitrage
          </CardTitle>
          <Badge variant="secondary" mono tone="muted">
            2026 TRAIN vs. 8% Flat Tax
          </Badge>
        </div>
      </CardHeader>

      <CardContent spacing="flush">
        <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left Column: Package Inputs */}
          <div className="space-y-5 p-5 lg:col-span-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="local-gross-input"
                  className="text-xs font-medium text-foreground"
                >
                  PH Local Monthly Base (Gross)
                </label>
                <span className="font-mono text-sm font-bold text-primary tabular-nums">
                  {formatPhp(localGross)}/mo
                </span>
              </div>
              <div className="py-1">
                <Slider
                  aria-label="PH Local Monthly Base (Gross)"
                  value={[localGross]}
                  onValueChange={(val) => {
                    if (Array.isArray(val) && val.length > 0) {
                      setLocalGross(val[0])
                    }
                  }}
                  min={15000}
                  max={300000}
                  step={5000}
                />
              </div>
              <div className="flex justify-between font-mono text-xs text-muted-foreground tabular-nums">
                <span>₱15k</span>
                <span>₱100k</span>
                <span>₱200k</span>
                <span>₱300k</span>
              </div>
              <Input
                id="local-gross-input"
                type="number"
                size="sm"
                mono
                min={15000}
                max={1000000}
                step={1000}
                value={localGross}
                onChange={(e) =>
                  setLocalGross(Math.max(0, parseFloat(e.target.value) || 0))
                }
              />
              {localGross < 15000 && (
                <p className="text-xs text-muted-foreground">
                  Enter at least ₱15,000/mo to match the slider baseline.
                </p>
              )}
              {localGross > 300000 && (
                <p className="text-xs text-muted-foreground">
                  Above slider range (₱300k); calculation uses exact input.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="arbitrage-guaranteed-months"
                className="block text-xs font-medium text-foreground"
              >
                Guaranteed Bonus Months
              </label>
              <Select
                items={GUARANTEED_MONTHS_OPTIONS}
                value={String(guaranteedMonths)}
                onValueChange={(v) => v && setGuaranteedMonths(parseInt(v, 10))}
              >
                <SelectTrigger
                  id="arbitrage-guaranteed-months"
                  textSize="xs"
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GUARANTEED_MONTHS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} size="xs">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="allowance-input"
                  className="block text-xs font-medium text-foreground"
                >
                  Monthly De Minimis (PHP)
                </label>
                <Input
                  id="allowance-input"
                  type="number"
                  size="sm"
                  mono
                  step="500"
                  min="0"
                  value={allowance}
                  onChange={(e) =>
                    setAllowance(parseFloat(e.target.value) || 0)
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="hmo-input"
                  className="block text-xs font-medium text-foreground"
                >
                  Annual HMO Value (PHP)
                </label>
                <Input
                  id="hmo-input"
                  type="number"
                  size="sm"
                  mono
                  step="2000"
                  min="0"
                  value={hmoAnnual}
                  onChange={(e) =>
                    setHmoAnnual(parseFloat(e.target.value) || 0)
                  }
                />
              </div>
            </div>
          </div>

          {/* Right Column: Live Parity Output & Chart */}
          <div className="flex flex-col justify-between divide-y divide-border lg:col-span-7">
            {/* Top Parity Ledger */}
            <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="bg-accent/40 p-4 sm:col-span-1">
                <span className="text-xs font-medium text-muted-foreground">
                  Break-Even Remote Gross
                </span>
                <div className="mt-1 font-mono text-2xl font-bold tracking-tight text-primary tabular-nums">
                  {formatPhp(result.remoteBreakEvenMonthlyGross)}
                </div>
              </div>

              <div className="p-4">
                <span className="text-xs font-medium text-muted-foreground">
                  Local Monthly Net Eq.
                </span>
                <div className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
                  {formatPhp(result.localMonthlyNetEquivalent)}/mo
                </div>
                <span className="mt-1 block font-mono text-xs text-muted-foreground tabular-nums">
                  Tax: {formatPhp(result.localMonthlyTax)}/mo
                </span>
              </div>

              <div className="p-4">
                <span className="text-xs font-medium text-muted-foreground">
                  Annual Perks & Bonuses
                </span>
                <div className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
                  {formatPhp(result.benefitsAnnualLocal)}/yr
                </div>
                <span className="mt-1 block font-mono text-xs text-muted-foreground tabular-nums">
                  +{formatPhp(Math.round(result.benefitsAnnualLocal / 12))}/mo
                </span>
              </div>
            </div>

            {/* Bottom Stacked Comparison Chart */}
            <div className="p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-medium text-foreground">
                  Monthly Compensation & Tax Allocation
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
                  {LEGEND_ITEMS.map((item) => (
                    <span key={item.key} className="flex items-center gap-1.5">
                      <span
                        className={`size-2 shrink-0 rounded-full ${item.swatchClass}`}
                      />
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>
              <ChartContainer
                config={chartConfig}
                // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- composite SVG chart container
                role="img"
                aria-label={`Monthly compensation and tax allocation comparing PH local corporate (${formatPhp(result.localMonthlyNetEquivalent)} net equivalent) and foreign remote 8% tax break-even (${formatPhp(result.remoteBreakEvenMonthlyGross)} gross)`}
                className="h-[165px] w-full"
              >
                <BarChart
                  data={stackedData}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 0, bottom: 0 }}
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
                    dataKey="name"
                    type="category"
                    stroke="var(--muted-foreground)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    width={104}
                  />
                  <ChartTooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload || !payload.length) return null
                      return (
                        <div className="space-y-1.5 rounded-xl border border-border bg-popover p-3 text-xs shadow-lg">
                          <div className="font-semibold text-foreground">
                            {String(label ?? "")}
                          </div>
                          <div className="space-y-1">
                            {payload.map((entry) => {
                              const key = String(entry.dataKey ?? "")
                              return (
                                <div
                                  key={key}
                                  className="flex items-center justify-between gap-4 font-mono tabular-nums"
                                >
                                  <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <span
                                      className={`size-2 shrink-0 rounded-full ${SWATCH_CLASSES[key] ?? "bg-(--chart-1)"}`}
                                    />
                                    {entry.name}
                                  </span>
                                  <span className="font-medium text-foreground">
                                    {typeof entry.value === "number"
                                      ? formatPhp(entry.value)
                                      : String(entry.value ?? 0)}
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    }}
                  />
                  <Bar
                    dataKey="netTakeHome"
                    name={chartConfig.netTakeHome.label}
                    stackId="a"
                    fill="var(--color-netTakeHome)"
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={250}
                    animationEasing="ease-out"
                  />
                  <Bar
                    dataKey="benefits"
                    name={chartConfig.benefits.label}
                    stackId="a"
                    fill="var(--color-benefits)"
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={250}
                    animationEasing="ease-out"
                  />
                  <Bar
                    dataKey="statutory"
                    name={chartConfig.statutory.label}
                    stackId="a"
                    fill="var(--color-statutory)"
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={250}
                    animationEasing="ease-out"
                  />
                  <Bar
                    dataKey="tax"
                    name={chartConfig.tax.label}
                    stackId="a"
                    fill="var(--color-tax)"
                    radius={[0, 4, 4, 0]}
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={250}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ChartContainer>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

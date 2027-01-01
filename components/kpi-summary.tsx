import React from "react"
import type { PercentileStats } from "@/lib/types"
import { calculateNetArbitrage } from "@/lib/economics"
import { formatPhp } from "@/lib/utils"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip"
import { IconInfoCircle } from "@tabler/icons-react"

interface KpiSummaryProps {
  salaryStats: PercentileStats
  grossMedian: number
  negotiationLift: {
    liftPhp: number
    liftPercent: number
    negotiatedMedian: number
    nonNegotiatedMedian: number
    negotiatedCount: number
    nonNegotiatedCount: number
    negotiatedStats?: { p25: number; p50: number; p75: number }
    nonNegotiatedStats?: { p25: number; p50: number; p75: number }
  }
  cpiAdjusted: boolean
  takeHomeParity: boolean
}

export function KpiSummary({
  salaryStats,
  grossMedian,
  negotiationLift,
  cpiAdjusted,
  takeHomeParity,
}: KpiSummaryProps) {
  const arbitrage = calculateNetArbitrage(grossMedian || 0)
  const hasNegotiationData =
    negotiationLift.negotiatedCount > 0 &&
    negotiationLift.nonNegotiatedCount > 0
  const negotiationSign =
    negotiationLift.liftPhp > 0 ? "+" : negotiationLift.liftPhp < 0 ? "-" : ""
  const negotiationPercentSign = negotiationLift.liftPercent > 0 ? "+" : ""

  const metrics = [
    {
      title: "Median Compensation",
      value: formatPhp(salaryStats.p50),
      tag: "P50",
      detail: `${cpiAdjusted ? "2026 CPI" : "Nominal"} · ${takeHomeParity ? "Net" : "Gross"}`,
      tooltip: "50th percentile (P50) baseline across active filter selection.",
    },
    {
      title: "Middle 50% Range",
      value: `${formatPhp(salaryStats.p25)}–${formatPhp(salaryStats.p75)}`,
      tag: "P25-P75",
      isRange: true,
      detail: `Spread: ${formatPhp(Math.max(0, salaryStats.p75 - salaryStats.p25))}`,
      tooltip:
        "Half of all respondents fall between the P25 floor and P75 upper quartile.",
    },
    {
      title: "Remote Break-Even",
      value: formatPhp(arbitrage.remoteBreakEvenMonthlyGross),
      tag: "8% Tax",
      detail: `Local net eq: ${formatPhp(arbitrage.localMonthlyNetEquivalent)}/mo`,
      tooltip:
        "Monthly gross rate a remote contractor needs under 8% flat tax to match local net pay, modeled from the cohort median gross plus 13th month, ₱2k/mo allowance, and ₱24k/yr HMO.",
    },
    {
      title: "Negotiation Premium",
      value: hasNegotiationData
        ? `${negotiationPercentSign}${negotiationLift.liftPercent}%`
        : "N/A",
      tag: `n=${negotiationLift.negotiatedCount}`,
      detail: hasNegotiationData
        ? `${negotiationSign}${formatPhp(Math.abs(negotiationLift.liftPhp))}/mo`
        : "Insufficient sample",
      tooltip:
        "Empirical median advantage earned by candidates who negotiated their initial offer versus those who accepted as-is.",
    },
  ]

  return (
    <section
      aria-label="Key compensation benchmarks"
      className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
    >
      {metrics.map((item, idx) => (
        <div
          key={item.title}
          className={`flex flex-col justify-between p-4 ${
            idx >= 2 ? "sm:border-t sm:border-border lg:border-t-0" : ""
          } ${idx % 2 === 1 ? "sm:border-l sm:border-border lg:border-l-0" : ""}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              {item.title}
              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      aria-label={`${item.title} information`}
                      className="-m-1 inline-flex min-h-8 min-w-8 cursor-help items-center justify-center rounded-sm p-1 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-6 md:min-w-6"
                    />
                  }
                >
                  <IconInfoCircle className="size-3.5" />
                </TooltipTrigger>
                <TooltipContent side="top">
                  <span className="block max-w-xs">{item.tooltip}</span>
                </TooltipContent>
              </Tooltip>
            </span>
            <span className="rounded-md bg-accent px-1.5 py-0.5 font-mono text-xs font-medium text-accent-foreground">
              {item.tag}
            </span>
          </div>

          <div
            key={item.value}
            className={`mt-2 animate-in font-mono font-bold tracking-tight text-foreground tabular-nums duration-180 fade-in-0 ${
              item.isRange
                ? "text-lg xl:text-2xl"
                : "text-xl sm:text-2xl"
            }`}
          >
            {item.value}
          </div>

          <div className="mt-1.5 font-mono text-xs text-muted-foreground tabular-nums">
            {item.detail}
          </div>
        </div>
      ))}
    </section>
  )
}

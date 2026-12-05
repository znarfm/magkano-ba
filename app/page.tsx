"use client"

import { Suspense, useDeferredValue, useEffect, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import type { CareerRecord } from "@/lib/types"
import {
  useDashboardFilterParams,
  type DashboardTab,
} from "@/hooks/use-dashboard-filter-params"
import {
  computeBenefitsMatrix,
  matchesDashboardFilter,
  queryDashboardSlice,
  queryGranularSchoolStats,
} from "@/lib/analytics"
import { loadCareerRecords } from "@/lib/records-loader"
import { prepareGranularSchoolData } from "@/lib/chart-adapters"
import { FilterBar } from "@/components/filter-bar"
import { MentorQuotesFeed } from "@/components/mentor-quotes"
import { NavigationHeader } from "@/components/navigation-header"
import { KpiSummary } from "@/components/kpi-summary"
import { Skeleton } from "@/components/ui/skeleton"

const PercentileExplorer = dynamic(
  () =>
    import("@/components/percentile-explorer").then(
      (mod) => mod.PercentileExplorer
    ),
  {
    ssr: false,
    loading: () => <Skeleton rounded="xl" className="h-[340px] w-full" />,
  }
)
const NegotiationLift = dynamic(
  () =>
    import("@/components/negotiation-lift").then((mod) => mod.NegotiationLift),
  {
    ssr: false,
    loading: () => <Skeleton rounded="xl" className="h-[340px] w-full" />,
  }
)
const NetArbitrageSimulator = dynamic(
  () =>
    import("@/components/net-arbitrage").then(
      (mod) => mod.NetArbitrageSimulator
    ),
  {
    ssr: false,
    loading: () => <Skeleton rounded="xl" className="h-[340px] w-full" />,
  }
)
const SchoolConvergence = dynamic(
  () =>
    import("@/components/school-convergence").then(
      (mod) => mod.SchoolConvergence
    ),
  {
    ssr: false,
    loading: () => <Skeleton rounded="xl" className="h-[340px] w-full" />,
  }
)
const BenefitsMatrix = dynamic(
  () =>
    import("@/components/benefits-matrix").then((mod) => mod.BenefitsMatrix),
  {
    ssr: false,
    loading: () => <Skeleton rounded="xl" className="h-[340px] w-full" />,
  }
)
const OfferAuditor = dynamic(
  () =>
    import("@/components/auditor/offer-auditor").then(
      (mod) => mod.OfferAuditor
    ),
  {
    ssr: false,
    loading: () => <Skeleton rounded="xl" className="h-[340px] w-full" />,
  }
)
const RecordsTable = dynamic(
  () => import("@/components/records-table").then((mod) => mod.RecordsTable),
  {
    ssr: false,
    loading: () => <Skeleton rounded="xl" className="h-[480px] w-full" />,
  }
)

/**
 * Primary workspace content component orchestrating dataset loading,
 * multi-dimensional filtering, analytics generation, and active tab rendering.
 */
function DashboardContent() {
  const [records, setRecords] = useState<CareerRecord[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null)

  const [
    filter,
    setFilter,
    activeTab,
    setActiveTab,
    tableParams,
    setTableParams,
  ] = useDashboardFilterParams()
  const deferredFilter = useDeferredValue(filter)

  useEffect(() => {
    loadCareerRecords()
      .then((data) => {
        setRecords(data)
        setLoading(false)
      })
      .catch((err) => {
        console.error("Failed to load dataset:", err)
        setLoading(false)
      })
  }, [])

  const staticBenefitsMatrix = useMemo(() => {
    return computeBenefitsMatrix(records)
  }, [records])

  const roleFamilies = useMemo(() => {
    const set = new Set<string>()
    for (const r of records) {
      if (
        deferredFilter.macroIndustry === "ALL" ||
        r.macroIndustry === deferredFilter.macroIndustry
      ) {
        set.add(r.roleFamily)
      }
    }
    return Array.from(set).sort()
  }, [records, deferredFilter.macroIndustry])

  const analytics = useMemo(() => {
    return queryDashboardSlice(records, deferredFilter, staticBenefitsMatrix)
  }, [records, deferredFilter, staticBenefitsMatrix])

  const tableRecords = useMemo(() => {
    return records.filter((r) => matchesDashboardFilter(r, deferredFilter))
  }, [records, deferredFilter])

  const granularSchools = useMemo(() => {
    const stats = queryGranularSchoolStats(analytics.filteredRecords, {
      cpiAdjusted: deferredFilter.cpiAdjusted,
      takeHomeParity: deferredFilter.takeHomeParity,
      minCount: 5,
    })
    return prepareGranularSchoolData(stats)
  }, [
    analytics.filteredRecords,
    deferredFilter.cpiAdjusted,
    deferredFilter.takeHomeParity,
  ])

  const showFilterBar = activeTab !== "arbitrage"
  const showKpiSummary = activeTab === "curves" || activeTab === "schools"
  const filteredCount =
    activeTab === "table" ? tableRecords.length : analytics.filteredCount

  const handleTabChange = (tab: DashboardTab) => {
    if (tab !== "table") {
      setSelectedRecordId(null)
    }
    setActiveTab(tab)
  }

  const handleSelectQuote = (quoteId: string) => {
    setSelectedRecordId(quoteId)
    setActiveTab("table")
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background font-sans text-foreground">
      <NavigationHeader activeTab={activeTab} onTabChange={handleTabChange} />

      {showFilterBar && (
        <FilterBar
          filter={filter}
          onChange={setFilter}
          totalCount={records.length}
          filteredCount={filteredCount}
          roleFamilies={roleFamilies}
        />
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6">
        <h1 className="sr-only">
          Magkano Ba? Philippine Compensation &amp; Career Intelligence
          Dashboard
        </h1>
        {loading ? (
          <div className="space-y-6">
            <Skeleton rounded="xl" className="h-24 w-full" />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Skeleton
                rounded="xl"
                className="h-[340px] w-full lg:col-span-2"
              />
              <Skeleton
                rounded="xl"
                className="h-[340px] w-full lg:col-span-1"
              />
            </div>
          </div>
        ) : (
          <>
            {showKpiSummary && (
              <KpiSummary
                salaryStats={analytics.salaryStats}
                negotiationLift={analytics.negotiationLift}
                cpiAdjusted={filter.cpiAdjusted}
                takeHomeParity={filter.takeHomeParity}
              />
            )}

            {activeTab === "curves" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                  <div className="lg:col-span-2">
                    <PercentileExplorer
                      stats={analytics.salaryStats}
                      bySeniority={analytics.bySeniority}
                      cpiAdjusted={filter.cpiAdjusted}
                      takeHomeParity={filter.takeHomeParity}
                    />
                  </div>
                  <div className="lg:col-span-1">
                    <NegotiationLift lift={analytics.negotiationLift} />
                  </div>
                </div>
                <MentorQuotesFeed
                  quotes={analytics.mentorQuotes}
                  cpiAdjusted={filter.cpiAdjusted}
                  onSelectQuote={handleSelectQuote}
                />
              </div>
            )}

            {activeTab === "schools" && (
              <div className="space-y-6">
                <SchoolConvergence
                  bySchoolTier={analytics.bySchoolTier}
                  granularSchools={granularSchools}
                  cpiAdjusted={filter.cpiAdjusted}
                />
                <BenefitsMatrix matrix={analytics.benefitsMatrix} />
              </div>
            )}

            {activeTab === "arbitrage" && <NetArbitrageSimulator />}

            {activeTab === "auditor" && (
              <OfferAuditor
                currentStats={analytics.salaryStats}
                salaryValues={analytics.salaryValues}
                currentQuotes={analytics.mentorQuotes}
                activeIndustry={filter.macroIndustry || "TECH_IT"}
                takeHomeParity={filter.takeHomeParity}
              />
            )}

            {activeTab === "table" && (
              <RecordsTable
                records={tableRecords}
                totalCount={records.length}
                filter={filter}
                tableParams={tableParams}
                onTableParamsChange={setTableParams}
                selectedRecordId={selectedRecordId}
                onSelectedRecordIdChange={setSelectedRecordId}
              />
            )}
          </>
        )}
      </main>

      <footer className="mt-12 border-t border-border bg-card/40 px-4 py-5 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
          <p>
            Sourced from{" "}
            <a
              href="https://docs.google.com/spreadsheets/d/1gnA91Tjr_3UCNV8x1_LoE0oC56r-pXXRdJcgTfOLlm0/edit?usp=sharing"
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline underline-offset-2 hover:text-primary"
            >
              Liyab First Pay Survey
            </a>{" "}
            and{" "}
            <a
              href="https://docs.google.com/spreadsheets/d/14RExibfpaRE0-81jjLvm374_BihMpq7zjUyFKwAqetU/edit?usp=sharing"
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline underline-offset-2 hover:text-primary"
            >
              r/phcareers Compensation Sheet
            </a>
            .
          </p>
          <span className="font-mono text-xs">
            Client-side analytics · BYOK Gemini grounding
          </span>
        </div>
      </footer>
    </div>
  )
}

function DashboardShellFallback() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-background font-sans text-foreground">
      <div className="h-14 border-b border-border bg-card/40" />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6">
        <Skeleton rounded="xl" className="h-24 w-full" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton rounded="xl" className="h-[340px] w-full lg:col-span-2" />
          <Skeleton rounded="xl" className="h-[340px] w-full lg:col-span-1" />
        </div>
      </main>
    </div>
  )
}

/**
 * Root page component for the dashboard, wrapped in Suspense for client-side search parameter hydration.
 */
export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardShellFallback />}>
      <DashboardContent />
    </Suspense>
  )
}

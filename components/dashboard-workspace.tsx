"use client"

import { useDeferredValue, useEffect, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import type { CareerRecord } from "@/lib/types"
import { Button } from "@/components/ui/button"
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
    loading: () => (
      <Skeleton rounded="xl" className="h-[410px] w-full lg:h-[395px]" />
    ),
  }
)
const NegotiationLift = dynamic(
  () =>
    import("@/components/negotiation-lift").then((mod) => mod.NegotiationLift),
  {
    ssr: false,
    loading: () => (
      <Skeleton rounded="xl" className="h-[410px] w-full lg:h-[395px]" />
    ),
  }
)
const NetArbitrageSimulator = dynamic(
  () =>
    import("@/components/net-arbitrage").then(
      (mod) => mod.NetArbitrageSimulator
    ),
  {
    ssr: false,
    loading: () => (
      <Skeleton rounded="xl" className="h-[1010px] w-full lg:h-[423px]" />
    ),
  }
)
const SchoolConvergence = dynamic(
  () =>
    import("@/components/school-convergence").then(
      (mod) => mod.SchoolConvergence
    ),
  {
    ssr: false,
    loading: () => (
      <Skeleton rounded="xl" className="h-[653px] w-full lg:h-[597px]" />
    ),
  }
)
const BenefitsMatrix = dynamic(
  () =>
    import("@/components/benefits-matrix").then((mod) => mod.BenefitsMatrix),
  {
    ssr: false,
    loading: () => (
      <Skeleton rounded="xl" className="h-[641px] w-full lg:h-[590px]" />
    ),
  }
)
const OfferAuditor = dynamic(
  () =>
    import("@/components/auditor/offer-auditor").then(
      (mod) => mod.OfferAuditor
    ),
  {
    ssr: false,
    loading: () => (
      <Skeleton rounded="xl" className="h-[1104px] w-full lg:h-[655px]" />
    ),
  }
)
const RecordsTable = dynamic(
  () => import("@/components/records-table").then((mod) => mod.RecordsTable),
  {
    ssr: false,
    loading: () => (
      <Skeleton rounded="xl" className="h-[1472px] w-full lg:h-[1396px]" />
    ),
  }
)

const EMPTY_RECORDS: CareerRecord[] = []

type DatasetLoadState =
  | { status: "loading" }
  | { status: "ready"; records: CareerRecord[] }
  | { status: "error"; message: string }

/**
 * Primary interactive workspace component orchestrating dataset loading,
 * multi-dimensional filtering, analytics generation, and active tab rendering.
 */
export function DashboardWorkspace() {
  const [datasetState, setDatasetState] = useState<DatasetLoadState>({
    status: "loading",
  })
  const [reloadToken, setReloadToken] = useState(0)
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null)

  const records =
    datasetState.status === "ready" ? datasetState.records : EMPTY_RECORDS
  const loading = datasetState.status === "loading"
  const loadError =
    datasetState.status === "error" ? datasetState.message : null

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
    let cancelled = false
    loadCareerRecords()
      .then((data) => {
        if (cancelled) return
        setDatasetState({ status: "ready", records: data })
      })
      .catch((err) => {
        if (cancelled) return
        console.error("Failed to load dataset:", err)
        setDatasetState({
          status: "error",
          message:
            err instanceof Error
              ? err.message
              : "Unable to load compensation records.",
        })
      })
    return () => {
      cancelled = true
    }
  }, [reloadToken])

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

  const salaryRecordsCount = useMemo(() => {
    let count = 0
    for (const r of records) {
      if (r.nominalMonthlyGrossPhp.median > 0) count++
    }
    return count
  }, [records])

  const analytics = useMemo(() => {
    if (activeTab === "table" || activeTab === "arbitrage") return null
    return queryDashboardSlice(records, deferredFilter, staticBenefitsMatrix)
  }, [activeTab, records, deferredFilter, staticBenefitsMatrix])

  const tableRecords = useMemo(() => {
    if (activeTab !== "table") return []
    return records.filter((r) => matchesDashboardFilter(r, deferredFilter))
  }, [activeTab, records, deferredFilter])

  const granularSchools = useMemo(() => {
    if (activeTab !== "schools" || !analytics) return []
    const stats = queryGranularSchoolStats(analytics.filteredRecords, {
      cpiAdjusted: deferredFilter.cpiAdjusted,
      takeHomeParity: deferredFilter.takeHomeParity,
      minCount: 5,
    })
    return prepareGranularSchoolData(stats)
  }, [
    activeTab,
    analytics,
    deferredFilter.cpiAdjusted,
    deferredFilter.takeHomeParity,
  ])

  const showFilterBar = activeTab !== "arbitrage"
  const showKpiSummary = activeTab === "curves" || activeTab === "schools"
  const totalCount = activeTab === "table" ? records.length : salaryRecordsCount
  const filteredCount =
    activeTab === "table"
      ? tableRecords.length
      : (analytics?.filteredCount ?? 0)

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
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-foreground focus:shadow-md focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        Skip to main content
      </a>
      <NavigationHeader activeTab={activeTab} onTabChange={handleTabChange} />

      {showFilterBar && (
        <FilterBar
          filter={filter}
          onChange={setFilter}
          totalCount={totalCount}
          filteredCount={filteredCount}
          roleFamilies={roleFamilies}
        />
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 focus:outline-none"
      >
        <h1 className="sr-only">
          Magkano Ba? Philippine Compensation &amp; Career Intelligence
          Dashboard
        </h1>
        {loading ? (
          <div className="space-y-6" aria-busy="true">
            <output className="sr-only">Loading compensation data</output>
            <Skeleton
              rounded="xl"
              className="h-[445px] w-full sm:h-[228px] lg:h-[116px]"
            />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Skeleton
                rounded="xl"
                className="h-[410px] w-full lg:col-span-2 lg:h-[395px]"
              />
              <Skeleton
                rounded="xl"
                className="h-[410px] w-full lg:col-span-1 lg:h-[395px]"
              />
            </div>
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-foreground"
          >
            <p>{loadError}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setDatasetState({ status: "loading" })
                setReloadToken((token) => token + 1)
              }}
            >
              Retry
            </Button>
          </div>
        ) : (
          <>
            {showKpiSummary && analytics && (
              <KpiSummary
                salaryStats={analytics.salaryStats}
                grossMedian={analytics.grossMedian}
                negotiationLift={analytics.negotiationLift}
                cpiAdjusted={filter.cpiAdjusted}
                takeHomeParity={filter.takeHomeParity}
              />
            )}

            <div
              key={activeTab}
              className="animate-in duration-180 ease-(--ease-ledger) fade-in-0 slide-in-from-bottom-1"
            >
              {activeTab === "curves" && analytics && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2">
                      <PercentileExplorer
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
                    takeHomeParity={filter.takeHomeParity}
                    onSelectQuote={handleSelectQuote}
                  />
                </div>
              )}

              {activeTab === "schools" && analytics && (
                <div className="space-y-6">
                  <SchoolConvergence
                    bySchoolTier={analytics.bySchoolTier}
                    granularSchools={granularSchools}
                    cpiAdjusted={filter.cpiAdjusted}
                    takeHomeParity={filter.takeHomeParity}
                  />
                  <BenefitsMatrix matrix={analytics.benefitsMatrix} />
                </div>
              )}

              {activeTab === "arbitrage" && <NetArbitrageSimulator />}

              {activeTab === "auditor" && analytics && (
                <OfferAuditor
                  currentStats={analytics.salaryStats}
                  salaryValues={analytics.salaryValues}
                  currentQuotes={analytics.mentorQuotes}
                  activeIndustry={filter.macroIndustry}
                  cpiAdjusted={filter.cpiAdjusted}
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
            </div>
          </>
        )}
      </main>
    </>
  )
}

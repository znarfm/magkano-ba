"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import type { CareerRecord, FilterState } from "@/lib/types"
import { exportRecordsToCsv, queryTableRecords } from "@/lib/analytics"
import { computeCompensationView } from "@/lib/economics"
import {
  TableSortColumn,
  TablePaginationParams,
} from "@/hooks/use-dashboard-filter-params"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { formatPhp } from "@/lib/utils"
import {
  IconDownload,
  IconChevronRight,
  IconChevronLeft,
  IconArrowUp,
  IconArrowDown,
} from "@tabler/icons-react"

interface RecordsTableProps {
  records: CareerRecord[]
  totalCount: number
  filter: FilterState
  tableParams: TablePaginationParams
  onTableParamsChange: (
    updater:
      | Partial<TablePaginationParams>
      | ((prev: TablePaginationParams) => Partial<TablePaginationParams>)
  ) => void
  selectedRecordId?: string | null
  onSelectedRecordIdChange?: (id: string | null) => void
  onResetFilters?: () => void
}

const PAGE_SIZES = [
  { label: "25", value: "25" },
  { label: "50", value: "50" },
  { label: "100", value: "100" },
]

/**
 * Interactive raw records data grid featuring multi-column sorting, pagination,
 * dynamic compensation labeling, CSV export, and record detail drawer inspection.
 */
export function RecordsTable({
  records,
  totalCount,
  filter,
  tableParams,
  onTableParamsChange,
  selectedRecordId,
  onSelectedRecordIdChange,
  onResetFilters,
}: RecordsTableProps) {
  const { cpiAdjusted, takeHomeParity } = filter
  const { sortBy, sortOrder, page, pageSize } = tableParams

  const [internalSelectedRecordId, setInternalSelectedRecordId] = useState<
    string | null
  >(null)

  const activeSelectedRecordId =
    selectedRecordId !== undefined ? selectedRecordId : internalSelectedRecordId
  const setActiveSelectedRecordId =
    onSelectedRecordIdChange ?? setInternalSelectedRecordId

  const selectedRecord = useMemo(() => {
    if (!activeSelectedRecordId) return null
    return records.find((r) => r.id === activeSelectedRecordId) ?? null
  }, [activeSelectedRecordId, records])

  const [renderedRecord, setRenderedRecord] = useState<CareerRecord | null>(
    selectedRecord
  )

  if (selectedRecord && selectedRecord.id !== renderedRecord?.id) {
    setRenderedRecord(selectedRecord)
  }

  const sheetRecord = selectedRecord ?? renderedRecord

  // Compute displayed salary column label dynamically based on cpiAdjusted & takeHomeParity
  const salaryHeaderLabel = useMemo(() => {
    if (cpiAdjusted && takeHomeParity) return "2026 CPI Net"
    if (cpiAdjusted && !takeHomeParity) return "2026 CPI Gross"
    if (!cpiAdjusted && takeHomeParity) return "Nominal Net"
    return "Nominal Gross"
  }, [cpiAdjusted, takeHomeParity])

  const {
    records: paginatedRecords,
    sortedRecords,
    totalFiltered,
    page: safePage,
    totalPages,
  } = useMemo(
    () =>
      queryTableRecords(records, {
        sortBy,
        sortOrder,
        page,
        pageSize,
        cpiAdjusted,
        takeHomeParity,
      }),
    [records, sortBy, sortOrder, page, pageSize, cpiAdjusted, takeHomeParity]
  )

  const effectiveSalaries = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of paginatedRecords) {
      if (r.nominalMonthlyGrossPhp.median > 0) {
        map.set(
          r.id,
          computeCompensationView(r, { cpiAdjusted, takeHomeParity })
        )
      }
    }
    return map
  }, [paginatedRecords, cpiAdjusted, takeHomeParity])

  const selectedRowRef = useRef<HTMLTableRowElement | null>(null)
  const lastScrolledRecordIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (!activeSelectedRecordId) {
      lastScrolledRecordIdRef.current = null
      return
    }

    const idx = sortedRecords.findIndex((r) => r.id === activeSelectedRecordId)
    if (idx === -1) return

    const targetPage = Math.floor(idx / pageSize) + 1
    if (targetPage !== safePage) {
      onTableParamsChange({ page: targetPage })
      return
    }

    if (
      lastScrolledRecordIdRef.current !== activeSelectedRecordId &&
      selectedRowRef.current
    ) {
      lastScrolledRecordIdRef.current = activeSelectedRecordId
      selectedRowRef.current.scrollIntoView({
        block: "center",
        behavior: "smooth",
      })
    }
  }, [
    activeSelectedRecordId,
    sortedRecords,
    pageSize,
    safePage,
    onTableParamsChange,
  ])

  /**
   * Toggles column sort order between ascending and descending, or sets new active sort column.
   */
  const toggleSort = (col: TableSortColumn) => {
    if (sortBy === col) {
      onTableParamsChange({
        sortOrder: sortOrder === "asc" ? "desc" : "asc",
        page: 1,
      })
    } else {
      onTableParamsChange({ sortBy: col, sortOrder: "desc", page: 1 })
    }
  }

  /**
   * Exports the entire active filtered record slice to an RFC-4180 compliant CSV file.
   */
  const handleDownloadCsv = () => {
    if (totalFiltered === 0) return
    const csvContent = exportRecordsToCsv(sortedRecords)
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    const dateStamp = new Date().toISOString().slice(0, 10)
    link.href = url
    link.setAttribute("download", `magkano-ba-filtered-salaries-${dateStamp}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="space-y-4">
      {/* Table Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground">
            Raw Compensation Records
          </span>
          <Badge variant="outline" mono tone="muted">
            {totalFiltered.toLocaleString()} of {totalCount.toLocaleString()}
          </Badge>
        </div>

        <Button
          variant="outline"
          size="default"
          disabled={totalFiltered === 0}
          onClick={handleDownloadCsv}
        >
          <IconDownload className="size-3.5" />
          <span className="text-xs font-medium">
            Export CSV ({totalFiltered.toLocaleString()})
          </span>
        </Button>
      </div>

      {/* Main Table Card */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table
          containerProps={{
            role: "region",
            "aria-labelledby": "records-table-caption",
            tabIndex: 0,
            className:
              "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
          }}
        >
          <TableCaption id="records-table-caption" className="sr-only">
            Raw compensation records
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead
                scope="col"
                size="xs"
                tone="muted"
                sticky
                aria-sort={
                  sortBy === "rawTitle"
                    ? sortOrder === "asc"
                      ? "ascending"
                      : "descending"
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort("rawTitle")}
                  className="flex min-h-6 items-center gap-1 rounded transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>Role Title</span>
                  {sortBy === "rawTitle" &&
                    (sortOrder === "asc" ? (
                      <IconArrowUp
                        className="size-3 text-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <IconArrowDown
                        className="size-3 text-primary"
                        aria-hidden="true"
                      />
                    ))}
                </button>
              </TableHead>

              <TableHead scope="col" size="xs" tone="muted">
                Industry
              </TableHead>

              <TableHead
                scope="col"
                size="xs"
                tone="muted"
                aria-sort={
                  sortBy === "yoeYears"
                    ? sortOrder === "asc"
                      ? "ascending"
                      : "descending"
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort("yoeYears")}
                  className="flex min-h-6 items-center gap-1 rounded transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>Experience</span>
                  {sortBy === "yoeYears" &&
                    (sortOrder === "asc" ? (
                      <IconArrowUp
                        className="size-3 text-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <IconArrowDown
                        className="size-3 text-primary"
                        aria-hidden="true"
                      />
                    ))}
                </button>
              </TableHead>

              <TableHead
                scope="col"
                align="right"
                size="xs"
                tone="muted"
                aria-sort={
                  sortBy === "salary"
                    ? sortOrder === "asc"
                      ? "ascending"
                      : "descending"
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort("salary")}
                  className="ml-auto flex min-h-6 items-center justify-end gap-1 rounded transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>{salaryHeaderLabel}</span>
                  {sortBy === "salary" &&
                    (sortOrder === "asc" ? (
                      <IconArrowUp
                        className="size-3 text-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <IconArrowDown
                        className="size-3 text-primary"
                        aria-hidden="true"
                      />
                    ))}
                </button>
              </TableHead>

              <TableHead
                scope="col"
                size="xs"
                tone="muted"
                aria-sort={
                  sortBy === "schoolCanonical"
                    ? sortOrder === "asc"
                      ? "ascending"
                      : "descending"
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort("schoolCanonical")}
                  className="flex min-h-6 items-center gap-1 rounded transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>University</span>
                  {sortBy === "schoolCanonical" &&
                    (sortOrder === "asc" ? (
                      <IconArrowUp
                        className="size-3 text-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <IconArrowDown
                        className="size-3 text-primary"
                        aria-hidden="true"
                      />
                    ))}
                </button>
              </TableHead>

              <TableHead
                scope="col"
                align="center"
                size="xs"
                tone="muted"
                aria-sort={
                  sortBy === "cohortYear"
                    ? sortOrder === "asc"
                      ? "ascending"
                      : "descending"
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort("cohortYear")}
                  className="mx-auto flex min-h-6 items-center justify-center gap-1 rounded transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>Year</span>
                  {sortBy === "cohortYear" &&
                    (sortOrder === "asc" ? (
                      <IconArrowUp
                        className="size-3 text-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <IconArrowDown
                        className="size-3 text-primary"
                        aria-hidden="true"
                      />
                    ))}
                </button>
              </TableHead>

              <TableHead scope="col" align="center" size="xs" tone="muted">
                Source
              </TableHead>

              <TableHead scope="col" className="w-8">
                <span className="sr-only">Inspect</span>
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {paginatedRecords.length === 0 ? (
              <TableRow>
                  <TableCell
                    colSpan={8}
                    align="center"
                    size="xs"
                    tone="muted"
                    className="h-32"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <span>No records match the current filter selection.</span>
                      {onResetFilters && (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={onResetFilters}
                        >
                          Reset filters
                        </Button>
                      )}
                    </div>
                  </TableCell>
              </TableRow>
            ) : (
              paginatedRecords.map((r) => {
                const isSelected = selectedRecord?.id === r.id
                const hasSalary = r.nominalMonthlyGrossPhp.median > 0
                const effectiveSalary = effectiveSalaries.get(r.id) ?? 0
                const isDifferentFromNominal = cpiAdjusted || takeHomeParity

                return (
                  <TableRow
                    key={r.id}
                    ref={isSelected ? selectedRowRef : undefined}
                    selected={isSelected}
                    aria-selected={isSelected}
                    clickable
                    onClick={() => setActiveSelectedRecordId(r.id)}
                  >
                    <TableCell
                      size="xs"
                      weight="medium"
                      sticky
                      selected={isSelected}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setActiveSelectedRecordId(r.id)
                        }}
                        aria-label={`Inspect ${r.rawTitle} record`}
                        title={r.rawTitle}
                        className="flex min-h-8 max-w-[180px] items-center rounded py-1 text-left hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-6 sm:max-w-[220px]"
                      >
                        <span className="truncate">{r.rawTitle}</span>
                      </button>
                    </TableCell>
                    <TableCell size="xs" tone="muted">
                      <span className="block max-w-[150px] truncate">
                        {r.macroIndustry.replace(/_/g, " ")}
                      </span>
                    </TableCell>
                    <TableCell size="xs" mono tone="muted">
                      {r.yoeYears} YOE
                    </TableCell>
                    <TableCell
                      align="right"
                      size="xs"
                      mono
                      weight={hasSalary ? "bold" : "normal"}
                      tone={hasSalary ? "default" : "muted"}
                    >
                      {hasSalary ? (
                        <>
                          {formatPhp(effectiveSalary)}
                          {isDifferentFromNominal && (
                            <div className="font-mono text-xs font-normal text-muted-foreground tabular-nums">
                              nom: {formatPhp(r.nominalMonthlyGrossPhp.median)}
                            </div>
                          )}
                        </>
                      ) : (
                        "Not reported"
                      )}
                    </TableCell>
                    <TableCell size="xs" tone="muted">
                      <span
                        className="block max-w-[160px] truncate"
                        title={r.schoolCanonical || "Unspecified"}
                      >
                        {r.schoolCanonical || "Unspecified"}
                      </span>
                    </TableCell>
                    <TableCell align="center" size="xs" mono tone="muted">
                      {r.cohortYear}
                    </TableCell>
                    <TableCell align="center">
                      <Badge variant="secondary" size="compact" mono>
                        {r.sourceSheet === "LIYAB_FIRST_PAY"
                          ? "Liyab"
                          : "phcareers"}
                      </Badge>
                    </TableCell>
                    <TableCell align="right" className="w-8">
                      <IconChevronRight
                        className="ml-auto size-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>

        {/* Table Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/20 px-4 py-3 text-xs">
          <div className="text-muted-foreground">
            Showing{" "}
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {totalFiltered > 0 ? (safePage - 1) * pageSize + 1 : 0}
            </span>{" "}
            to{" "}
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {Math.min(safePage * pageSize, totalFiltered)}
            </span>{" "}
            of{" "}
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {totalFiltered.toLocaleString()}
            </span>{" "}
            records
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <span>Rows:</span>
              <div className="w-18">
                <Select
                  items={PAGE_SIZES}
                  value={String(pageSize)}
                  onValueChange={(val) => {
                    if (val) {
                      onTableParamsChange({ pageSize: Number(val), page: 1 })
                    }
                  }}
                >
                  <SelectTrigger
                    size="sm"
                    textSize="xs"
                    surface="background"
                    aria-label="Rows per page"
                    className="w-full"
                  >
                    <span className="font-mono text-foreground tabular-nums">
                      <SelectValue placeholder="25" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZES.map((ps) => (
                      <SelectItem key={ps.value} value={ps.value} size="xs">
                        <span className="font-mono tabular-nums">
                          {ps.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                disabled={safePage <= 1}
                onClick={() => onTableParamsChange({ page: safePage - 1 })}
                aria-label="Previous page"
              >
                <IconChevronLeft className="size-3.5" />
              </Button>
              <span className="px-2 font-mono text-xs text-muted-foreground tabular-nums">
                {safePage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={safePage >= totalPages}
                onClick={() => onTableParamsChange({ page: safePage + 1 })}
                aria-label="Next page"
              >
                <IconChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Slide-Over Record Inspector Sheet */}
      <Sheet
        open={Boolean(selectedRecord)}
        onOpenChange={(open) => {
          if (!open) setActiveSelectedRecordId(null)
        }}
        onOpenChangeComplete={(open) => {
          if (!open) setRenderedRecord(null)
        }}
      >
        <SheetContent side="right" className="overflow-y-auto">
          {sheetRecord && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" mono>
                    {sheetRecord.sourceSheet === "LIYAB_FIRST_PAY"
                      ? "Liyab First Pay"
                      : "r/phcareers"}
                  </Badge>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    Cohort {sheetRecord.cohortYear}
                  </span>
                </div>
                <SheetTitle size="lg" className="mt-1">
                  {sheetRecord.rawTitle}
                </SheetTitle>
                <SheetDescription>
                  {sheetRecord.roleFamily} /{" "}
                  {sheetRecord.macroIndustry.replace(/_/g, " ")}
                </SheetDescription>
              </SheetHeader>

              <Separator />

              {/* Compensation Summary */}
              <div className="grid grid-cols-2 divide-x divide-border rounded-xl border border-border bg-muted/20">
                <div className="p-3.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    {salaryHeaderLabel}
                  </span>
                  <div className="mt-1 font-mono text-lg font-bold text-primary tabular-nums">
                    {sheetRecord.nominalMonthlyGrossPhp.median > 0 ? (
                      <>
                        {formatPhp(
                          computeCompensationView(sheetRecord, {
                            cpiAdjusted,
                            takeHomeParity,
                          })
                        )}
                        /mo
                      </>
                    ) : (
                      <span className="text-sm font-medium text-muted-foreground">
                        Not reported
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-3.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Nominal Reported Gross
                  </span>
                  <div className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
                    {sheetRecord.nominalMonthlyGrossPhp.median > 0 ? (
                      `${formatPhp(sheetRecord.nominalMonthlyGrossPhp.median)}/mo`
                    ) : (
                      <span className="text-sm font-medium text-muted-foreground">
                        Not reported
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Package Metadata Ledger */}
              <div className="space-y-2.5 text-xs">
                <h3 className="font-semibold text-foreground">
                  Compensation & Benefits Ledger
                </h3>
                <dl className="divide-y divide-border rounded-xl border border-border bg-card">
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Experience</dt>
                    <dd className="font-mono font-medium text-foreground tabular-nums">
                      {sheetRecord.yoeYears} YOE
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">University</dt>
                    <dd className="font-medium text-foreground">
                      {sheetRecord.schoolCanonical || "Unspecified"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Employment Scope</dt>
                    <dd className="font-mono text-foreground tabular-nums">
                      {sheetRecord.workScope.replace(/_/g, " ")}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Guaranteed Months</dt>
                    <dd className="font-mono font-semibold text-foreground tabular-nums">
                      {sheetRecord.benefits.guaranteedMonths} mos
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Monthly Allowance</dt>
                    <dd className="font-mono text-foreground tabular-nums">
                      {formatPhp(sheetRecord.benefits.monthlyAllowancePhp)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">HMO Coverage</dt>
                    <dd className="font-mono text-foreground tabular-nums">
                      {sheetRecord.benefits.hmoCoveragePhp
                        ? formatPhp(sheetRecord.benefits.hmoCoveragePhp)
                        : "Unspecified"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Vacation Leaves</dt>
                    <dd className="font-mono text-foreground tabular-nums">
                      {sheetRecord.benefits.vacationLeaveDays !== null
                        ? `${sheetRecord.benefits.vacationLeaveDays} days`
                        : "Unspecified"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Negotiated Offer</dt>
                    <dd className="font-mono text-foreground tabular-nums">
                      {sheetRecord.negotiatedOffer === true
                        ? "Yes"
                        : sheetRecord.negotiatedOffer === false
                          ? "No"
                          : "Not Tracked"}
                    </dd>
                  </div>
                </dl>

                {sheetRecord.benefits.rawBenefitsSummary &&
                  sheetRecord.benefits.rawBenefitsSummary !==
                    sheetRecord.mentorAdviceQuote && (
                    <div className="rounded-xl border border-border bg-muted/20 p-3 text-xs text-muted-foreground">
                      <span className="mb-1 block font-medium text-foreground">
                        Raw Benefits Note
                      </span>
                      {sheetRecord.benefits.rawBenefitsSummary}
                    </div>
                  )}
              </div>

              {/* Practitioner Advice Quote */}
              <div className="space-y-2 text-xs">
                <h3 className="font-semibold text-foreground">
                  Practitioner Field Note
                </h3>
                {sheetRecord.mentorAdviceQuote ? (
                  <blockquote className="rounded-xl border border-border bg-muted/20 p-3.5 leading-relaxed text-foreground/90 italic">
                    &ldquo;{sheetRecord.mentorAdviceQuote}&rdquo;
                  </blockquote>
                ) : (
                  <p className="rounded-xl border border-border bg-muted/10 p-3.5 text-muted-foreground">
                    No advice quote submitted for this record.
                  </p>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

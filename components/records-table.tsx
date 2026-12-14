"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import type { CareerRecord, FilterState } from "@/lib/types"
import { exportRecordsToCsv } from "@/lib/analytics"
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
}

const PAGE_SIZES = [
  { label: "25", value: "25" },
  { label: "50", value: "50" },
  { label: "100", value: "100" },
]

const textCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
})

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

  // Sort records
  const sortedRecords = useMemo(() => {
    if (sortBy === "salary") {
      const decorated = records.map((r) => ({
        r,
        val: computeCompensationView(r, { cpiAdjusted, takeHomeParity }),
      }))
      decorated.sort((a, b) =>
        sortOrder === "asc" ? a.val - b.val : b.val - a.val
      )
      return decorated.map((d) => d.r)
    }

    return records.toSorted((a, b) => {
      let diff = 0
      if (sortBy === "cohortYear") {
        diff = a.cohortYear - b.cohortYear
      } else if (sortBy === "yoeYears") {
        diff = a.yoeYears - b.yoeYears
      } else if (sortBy === "rawTitle") {
        diff = textCollator.compare(a.rawTitle, b.rawTitle)
      } else if (sortBy === "schoolCanonical") {
        diff = textCollator.compare(
          a.schoolCanonical ?? "",
          b.schoolCanonical ?? ""
        )
      }
      return sortOrder === "asc" ? diff : -diff
    })
  }, [records, sortBy, sortOrder, cpiAdjusted, takeHomeParity])

  // Paginate records
  const totalFiltered = sortedRecords.length
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const offset = (safePage - 1) * pageSize
  const paginatedRecords = useMemo(
    () => sortedRecords.slice(offset, offset + pageSize),
    [sortedRecords, offset, pageSize]
  )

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
    const csvContent = exportRecordsToCsv(sortedRecords)
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute(
      "download",
      `magkano-ba-filtered-salaries-${Date.now()}.csv`
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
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

        <Button variant="outline" size="default" onClick={handleDownloadCsv}>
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
                  className="flex min-h-6 items-center gap-1 rounded transition-colors hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden"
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
                  className="flex min-h-6 items-center gap-1 rounded transition-colors hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden"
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
                  className="ml-auto flex min-h-6 items-center justify-end gap-1 rounded transition-colors hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden"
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
                  className="flex min-h-6 items-center gap-1 rounded transition-colors hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden"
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
                  className="mx-auto flex min-h-6 items-center justify-center gap-1 rounded transition-colors hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden"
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
                  No records match the current filter selection.
                </TableCell>
              </TableRow>
            ) : (
              paginatedRecords.map((r) => {
                const isSelected = selectedRecord?.id === r.id
                const effectiveSalary = computeCompensationView(r, {
                  cpiAdjusted,
                  takeHomeParity,
                })
                const isDifferentFromNominal = cpiAdjusted || takeHomeParity

                return (
                  <TableRow
                    key={r.id}
                    ref={isSelected ? selectedRowRef : undefined}
                    selected={isSelected}
                    clickable
                    onClick={() => setActiveSelectedRecordId(r.id)}
                  >
                    <TableCell size="xs" weight="medium">
                      <span
                        className="block max-w-[220px] truncate"
                        title={r.rawTitle}
                      >
                        {r.rawTitle}
                      </span>
                    </TableCell>
                    <TableCell size="xs" tone="muted">
                      <span className="block max-w-[150px] truncate">
                        {r.macroIndustry.replace(/_/g, " ")}
                      </span>
                    </TableCell>
                    <TableCell size="xs" mono tone="muted">
                      {r.yoeYears} YOE
                    </TableCell>
                    <TableCell align="right" size="xs" mono weight="bold">
                      {formatPhp(effectiveSalary)}
                      {isDifferentFromNominal && (
                        <div className="font-mono text-xs font-normal text-muted-foreground tabular-nums">
                          nom: {formatPhp(r.nominalMonthlyGrossPhp.median)}
                        </div>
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
                      <button
                        type="button"
                        aria-label={`Inspect ${r.rawTitle} record`}
                        onClick={(e) => {
                          e.stopPropagation()
                          setActiveSelectedRecordId(r.id)
                        }}
                        className="inline-flex size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden"
                      >
                        <IconChevronRight
                          className="size-3.5"
                          aria-hidden="true"
                        />
                      </button>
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
                    <span className="font-mono text-foreground">
                      <SelectValue placeholder="25" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZES.map((ps) => (
                      <SelectItem key={ps.value} value={ps.value} size="xs">
                        <span className="font-mono">{ps.label}</span>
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
                  <span className="font-mono text-xs text-muted-foreground">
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
                    {formatPhp(
                      computeCompensationView(sheetRecord, {
                        cpiAdjusted,
                        takeHomeParity,
                      })
                    )}
                    /mo
                  </div>
                </div>
                <div className="p-3.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Nominal Reported Gross
                  </span>
                  <div className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
                    {formatPhp(sheetRecord.nominalMonthlyGrossPhp.median)}/mo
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
                    <dd className="font-mono font-medium text-foreground">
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
                    <dd className="font-mono text-foreground">
                      {sheetRecord.workScope.replace(/_/g, " ")}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Guaranteed Months</dt>
                    <dd className="font-mono font-semibold text-foreground">
                      {sheetRecord.benefits.guaranteedMonths} mos
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Monthly Allowance</dt>
                    <dd className="font-mono text-foreground">
                      {formatPhp(sheetRecord.benefits.monthlyAllowancePhp)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">HMO Coverage</dt>
                    <dd className="font-mono text-foreground">
                      {sheetRecord.benefits.hmoCoveragePhp
                        ? formatPhp(sheetRecord.benefits.hmoCoveragePhp)
                        : "Unspecified"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Vacation Leaves</dt>
                    <dd className="font-mono text-foreground">
                      {sheetRecord.benefits.vacationLeaveDays !== null
                        ? `${sheetRecord.benefits.vacationLeaveDays} days`
                        : "Standard"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="text-muted-foreground">Negotiated Offer</dt>
                    <dd className="font-mono text-foreground">
                      {sheetRecord.negotiatedOffer === true
                        ? "Yes"
                        : sheetRecord.negotiatedOffer === false
                          ? "No"
                          : "Not Tracked"}
                    </dd>
                  </div>
                </dl>

                {sheetRecord.benefits.rawBenefitsSummary && (
                  <div className="rounded-xl border border-border bg-muted/20 p-3 text-xs text-muted-foreground">
                    <span className="mb-1 block font-medium text-foreground">
                      Raw Benefits Note
                    </span>
                    {sheetRecord.benefits.rawBenefitsSummary.replace(
                      /[—–]/g,
                      "-"
                    )}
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
                    &ldquo;
                    {sheetRecord.mentorAdviceQuote.replace(/[—–]/g, "-")}
                    &rdquo;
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

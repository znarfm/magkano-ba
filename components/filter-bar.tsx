"use client"

import React from "react"
import type {
  FilterState,
  MacroIndustry,
  SchoolTierGroup,
  SeniorityBand,
  WorkScope,
} from "@/lib/types"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  IconSearch,
  IconX,
  IconBuilding,
  IconBriefcase,
  IconReceipt2,
  IconTrendingUp,
  IconRotateClockwise,
  IconAdjustmentsHorizontal,
} from "@tabler/icons-react"

interface FilterBarProps {
  filter: FilterState
  onChange: (next: FilterState) => void
  totalCount: number
  filteredCount: number
  roleFamilies?: string[]
}

const INDUSTRIES: { label: string; value: MacroIndustry | "ALL" }[] = [
  { label: "All Industries", value: "ALL" },
  { label: "Tech & IT", value: "TECH_IT" },
  { label: "Finance & Banking", value: "FINANCE_BANKING" },
  { label: "FMCG & Retail", value: "FMCG_RETAIL" },
  { label: "BPO & Shared Services", value: "BPO_SHARED_SERVICES" },
  { label: "Engineering & Construction", value: "ENGINEERING_CONSTRUCTION" },
  { label: "Media & Creative", value: "MEDIA_ADVERTISING" },
  { label: "Government & Public", value: "GOVERNMENT_PUBLIC_SECTOR" },
  { label: "Education & Academe", value: "EDUCATION_ACADEME" },
  { label: "Healthcare & Pharma", value: "HEALTHCARE_PHARMA" },
  {
    label: "Consulting & Market Research",
    value: "CONSULTING_MARKET_RESEARCH",
  },
  { label: "Manufacturing & Logistics", value: "MANUFACTURING_LOGISTICS" },
  { label: "General Business & Other", value: "OTHER" },
]

const SENIORITIES: { label: string; value: SeniorityBand | "ALL" }[] = [
  { label: "All Experience", value: "ALL" },
  { label: "0 YOE (Entry)", value: "ENTRY_0" },
  { label: "1-2 YOE (Junior)", value: "JUNIOR_1_2" },
  { label: "3-5 YOE (Mid-Level)", value: "MID_3_5" },
  { label: "6-9 YOE (Senior)", value: "SENIOR_6_9" },
  { label: "10+ YOE (Staff/Lead)", value: "STAFF_LEAD_10_PLUS" },
]

const SCHOOL_TIERS: { label: string; value: SchoolTierGroup | "ALL" }[] = [
  { label: "All School Tiers", value: "ALL" },
  { label: "UP System", value: "UP_SYSTEM" },
  { label: "ADMU / DLSU / UST", value: "ADMU_DLSU_UST" },
  { label: "State Univ / Poly (PUP/PLM/TUP)", value: "STATE_UNIV_POLYTECHNIC" },
  { label: "Private Metro Manila", value: "PRIVATE_METRO" },
  { label: "Provincial Univ", value: "PROVINCIAL_UNIV" },
]

const SCOPES: { label: string; value: WorkScope }[] = [
  { label: "PH Local Corporate", value: "PH_LOCAL" },
  { label: "Foreign Remote Contractor", value: "FOREIGN_REMOTE" },
  { label: "Likely Remote (High Earner)", value: "LIKELY_REMOTE_INTL" },
  { label: "Overseas (OFW)", value: "OVERSEAS_OFW" },
]

const DATASET_SOURCES: {
  label: string
  value: "ALL" | "LIYAB_FIRST_PAY" | "CAREER_PATH_INFO"
}[] = [
  { label: "All Datasets", value: "ALL" },
  { label: "Liyab First Pay", value: "LIYAB_FIRST_PAY" },
  { label: "r/phcareers", value: "CAREER_PATH_INFO" },
]

const DEFAULT_SCOPES_KEY = "FOREIGN_REMOTE,PH_LOCAL"

/**
 * Sticky multi-faceted filter toolbar providing real-time full-text search,
 * industry / seniority dropdowns, dataset source, university tiers, work scope filters,
 * and macroeconomic toggles (2026 CPI inflation adjustment and net take-home pay).
 */
export function FilterBar({
  filter,
  onChange,
  totalCount,
  filteredCount,
  roleFamilies = [],
}: FilterBarProps) {
  const roleItems = React.useMemo(
    () => [
      { label: "All Role Families", value: "ALL" },
      ...roleFamilies.map((rf) => ({ label: rf, value: rf })),
    ],
    [roleFamilies]
  )
  const searchInputRef = React.useRef<HTMLInputElement>(null)
  const [searchInput, setSearchInput] = React.useState(filter.searchQuery || "")
  const lastEmittedQueryRef = React.useRef(filter.searchQuery || "")

  React.useEffect(() => {
    const incoming = filter.searchQuery || ""
    if (incoming === lastEmittedQueryRef.current) return
    lastEmittedQueryRef.current = incoming
    setSearchInput(incoming)
  }, [filter.searchQuery])

  const filterRef = React.useRef(filter)
  React.useEffect(() => {
    filterRef.current = filter
  })

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const hasOpenOverlay = Boolean(
          document.querySelector(
            '[role="dialog"], [role="alertdialog"], [data-slot="popover-content"][data-open], [data-slot="dialog-content"][data-open], [data-slot="sheet-content"][data-open]'
          )
        )
        if (hasOpenOverlay) return
        const target = e.target as HTMLElement | null
        const tagName = target?.tagName?.toLowerCase()
        const isEditable =
          tagName === "input" ||
          tagName === "textarea" ||
          tagName === "select" ||
          target?.isContentEditable
        if (!isEditable) {
          e.preventDefault()
          searchInputRef.current?.focus()
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  React.useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim()
      if (trimmed !== (filterRef.current.searchQuery || "").trim()) {
        lastEmittedQueryRef.current = trimmed
        onChange({ ...filterRef.current, searchQuery: trimmed })
      }
    }, 150)
    return () => clearTimeout(timer)
  }, [searchInput, onChange])

  /**
   * Toggles inclusion of an employment work scope, maintaining at least one active scope.
   */
  const toggleScope = (scope: WorkScope) => {
    const exists = filter.workScopes.includes(scope)
    const nextScopes = exists
      ? filter.workScopes.filter((s) => s !== scope)
      : [...filter.workScopes, scope]
    if (nextScopes.length > 0) {
      onChange({ ...filter, workScopes: nextScopes })
    }
  }

  const scopesModified =
    filter.workScopes.toSorted().join(",") !== DEFAULT_SCOPES_KEY

  const extraFilterCount =
    (filter.roleFamily && filter.roleFamily !== "ALL" ? 1 : 0) +
    (filter.schoolTier && filter.schoolTier !== "ALL" ? 1 : 0) +
    (filter.sourceSheet && filter.sourceSheet !== "ALL" ? 1 : 0) +
    (scopesModified ? 1 : 0)

  const isFiltered =
    Boolean(filter.searchQuery) ||
    filter.macroIndustry !== "ALL" ||
    filter.seniorityBand !== "ALL" ||
    (filter.sourceSheet && filter.sourceSheet !== "ALL") ||
    extraFilterCount > 0 ||
    !filter.cpiAdjusted ||
    filter.takeHomeParity

  /**
   * Resets all filter facets and macroeconomic toggles back to default initial values.
   */
  const resetFilters = () => {
    setSearchInput("")
    if (filter.searchQuery) {
      lastEmittedQueryRef.current = ""
    }
    onChange({
      ...filter,
      macroIndustry: "ALL",
      roleFamily: "ALL",
      seniorityBand: "ALL",
      workScopes: ["PH_LOCAL", "FOREIGN_REMOTE"],
      cpiAdjusted: true,
      takeHomeParity: false,
      schoolTier: "ALL",
      sourceSheet: "ALL",
      searchQuery: "",
    })
  }

  return (
    <div className="sticky top-0 z-30 border-b border-border bg-background/95 px-4 py-2 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 xl:flex-nowrap">
        {/* Primary Inline Filters */}
        <div className="flex flex-1 flex-wrap items-center gap-2 xl:flex-nowrap">
          <div className="relative min-w-[170px] flex-1 sm:max-w-56">
            <IconSearch className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="filter-search"
              ref={searchInputRef}
              type="text"
              size="sm"
              surface="card"
              hasLeadingIcon
              hasTrailingAction
              aria-keyshortcuts="/"
              aria-label="Search job title, university, or skill"
              placeholder="Search role, school, skill..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {!searchInput ? (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-border bg-muted px-1 py-0.5 font-mono text-xs leading-none text-muted-foreground sm:inline-block"
              >
                /
              </kbd>
            ) : (
              <button
                id="filter-search-clear"
                type="button"
                onClick={() => {
                  setSearchInput("")
                  if (filterRef.current.searchQuery) {
                    lastEmittedQueryRef.current = ""
                  }
                  onChange({ ...filterRef.current, searchQuery: "" })
                  searchInputRef.current?.focus()
                }}
                aria-label="Clear search"
                className="absolute top-1/2 right-1 flex size-7 -translate-y-1/2 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:right-2 md:size-5"
              >
                <IconX className="size-3.5" />
              </button>
            )}
          </div>

          <div className="w-40 sm:w-44">
            <Select
              items={INDUSTRIES}
              value={filter.macroIndustry || "ALL"}
              onValueChange={(val) =>
                onChange({
                  ...filter,
                  macroIndustry: (val as MacroIndustry | "ALL") || "ALL",
                  roleFamily: "ALL",
                })
              }
            >
              <SelectTrigger
                id="filter-industry"
                aria-label="Filter by industry"
                textSize="xs"
                surface="card"
                className="w-full"
              >
                <IconBuilding className="size-3.5 shrink-0 text-muted-foreground" />
                <SelectValue placeholder="All Industries" />
              </SelectTrigger>
              <SelectContent>
                {INDUSTRIES.map((ind) => (
                  <SelectItem key={ind.value} value={ind.value} size="xs">
                    {ind.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-38 sm:w-42">
            <Select
              items={SENIORITIES}
              value={filter.seniorityBand || "ALL"}
              onValueChange={(val) =>
                onChange({
                  ...filter,
                  seniorityBand: (val as SeniorityBand | "ALL") || "ALL",
                })
              }
            >
              <SelectTrigger
                id="filter-seniority"
                aria-label="Filter by experience level"
                textSize="xs"
                surface="card"
                className="w-full"
              >
                <IconBriefcase className="size-3.5 shrink-0 text-muted-foreground" />
                <SelectValue placeholder="All Experience" />
              </SelectTrigger>
              <SelectContent>
                {SENIORITIES.map((sen) => (
                  <SelectItem key={sen.value} value={sen.value} size="xs">
                    {sen.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Secondary Facets Popover */}
          <Popover modal>
            <PopoverTrigger
              render={
                <Button
                  id="filter-more-btn"
                  variant="outline"
                  size="default"
                  aria-label="More Filters"
                />
              }
            >
              <IconAdjustmentsHorizontal className="size-3.5 text-muted-foreground" />
              <span className="text-xs">More Filters</span>
              {extraFilterCount > 0 && (
                <span className="ml-0.5 inline-flex animate-in duration-160 ease-(--ease-ledger) fade-in-0 zoom-in-75">
                  <Badge variant="default" size="count" mono>
                    {extraFilterCount}
                  </Badge>
                </span>
              )}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-76">
              <div className="space-y-3.5">
                {roleFamilies.length > 0 && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="filter-role-family"
                      className="block text-xs font-medium text-foreground"
                    >
                      Role Family
                    </label>
                    <Select
                      items={roleItems}
                      value={filter.roleFamily || "ALL"}
                      onValueChange={(val) =>
                        onChange({
                          ...filter,
                          roleFamily: val || "ALL",
                        })
                      }
                    >
                      <SelectTrigger
                        id="filter-role-family"
                        textSize="xs"
                        surface="background"
                        className="w-full"
                      >
                        <SelectValue placeholder="All Role Families" />
                      </SelectTrigger>
                      <SelectContent>
                        {roleItems.map((rf) => (
                          <SelectItem key={rf.value} value={rf.value} size="xs">
                            {rf.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="filter-school-tier"
                    className="block text-xs font-medium text-foreground"
                  >
                    University Tier
                  </label>
                  <Select
                    items={SCHOOL_TIERS}
                    value={filter.schoolTier || "ALL"}
                    onValueChange={(val) =>
                      onChange({
                        ...filter,
                        schoolTier: (val as SchoolTierGroup | "ALL") || "ALL",
                      })
                    }
                  >
                    <SelectTrigger
                      id="filter-school-tier"
                      textSize="xs"
                      surface="background"
                      className="w-full"
                    >
                      <SelectValue placeholder="All School Tiers" />
                    </SelectTrigger>
                    <SelectContent>
                      {SCHOOL_TIERS.map((st) => (
                        <SelectItem key={st.value} value={st.value} size="xs">
                          {st.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="filter-dataset-source"
                    className="block text-xs font-medium text-foreground"
                  >
                    Dataset Source
                  </label>
                  <Select
                    items={DATASET_SOURCES}
                    value={filter.sourceSheet || "ALL"}
                    onValueChange={(val) =>
                      onChange({
                        ...filter,
                        sourceSheet:
                          (val as
                            | "ALL"
                            | "LIYAB_FIRST_PAY"
                            | "CAREER_PATH_INFO") || "ALL",
                      })
                    }
                  >
                    <SelectTrigger
                      id="filter-dataset-source"
                      textSize="xs"
                      surface="background"
                      className="w-full"
                    >
                      <SelectValue placeholder="All Datasets" />
                    </SelectTrigger>
                    <SelectContent>
                      {DATASET_SOURCES.map((ds) => (
                        <SelectItem key={ds.value} value={ds.value} size="xs">
                          {ds.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <fieldset className="space-y-2">
                  <legend className="text-xs font-medium text-foreground">
                    Employment Scope
                  </legend>
                  <div className="space-y-1.5">
                    {SCOPES.map((sc) => {
                      const checked = filter.workScopes.includes(sc.value)
                      const isLastActive =
                        checked && filter.workScopes.length === 1
                      return (
                        <label
                          key={sc.value}
                          className={`flex items-center gap-2 rounded-md px-1.5 py-1 text-xs ${
                            isLastActive
                              ? "cursor-not-allowed opacity-70"
                              : "cursor-pointer hover:bg-muted/60"
                          }`}
                        >
                          <Checkbox
                            checked={checked}
                            disabled={isLastActive}
                            onCheckedChange={() => toggleScope(sc.value)}
                          />
                          <span className="text-foreground">{sc.label}</span>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
              </div>
            </PopoverContent>
          </Popover>

          {isFiltered && (
            <span className="inline-flex animate-in duration-160 ease-(--ease-ledger) fade-in-0 zoom-in-95">
              <Button
                id="filter-reset-btn"
                type="button"
                variant="ghost"
                size="sm"
                tone="muted"
                onClick={resetFilters}
              >
              <IconRotateClockwise className="size-3" />
              <span>Reset</span>
            </Button>
            </span>
          )}
        </div>

        {/* Economic Toggles & Sample Count */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    id="filter-toggle-cpi"
                    type="button"
                    aria-label="Adjust compensation to 2026 purchasing power using PSA CPI"
                    aria-pressed={filter.cpiAdjusted}
                    onClick={() =>
                      onChange({ ...filter, cpiAdjusted: !filter.cpiAdjusted })
                    }
                    className={`transition-press inline-flex min-h-9 items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-0 md:py-1 ${
                      filter.cpiAdjusted
                        ? "bg-accent text-accent-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  />
                }
              >
                <IconTrendingUp className="size-3" />
                <span>{filter.cpiAdjusted ? "2026 CPI" : "Nominal"}</span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                Adjust compensation to 2026 purchasing power using PSA CPI
                (134.5)
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    id="filter-toggle-parity"
                    type="button"
                    aria-label="Estimate monthly net take-home pay after TRAIN tax and statutory deductions"
                    aria-pressed={filter.takeHomeParity}
                    onClick={() =>
                      onChange({
                        ...filter,
                        takeHomeParity: !filter.takeHomeParity,
                      })
                    }
                    className={`transition-press inline-flex min-h-9 items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-0 md:py-1 ${
                      filter.takeHomeParity
                        ? "bg-accent text-accent-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  />
                }
              >
                <IconReceipt2 className="size-3" />
                <span>{filter.takeHomeParity ? "Net Pay" : "Gross"}</span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                Estimate monthly net take-home pay after TRAIN tax and statutory
                deductions
              </TooltipContent>
            </Tooltip>
          </div>

          <div className="rounded-lg border border-border/80 bg-card px-2.5 py-1 font-mono text-xs text-muted-foreground tabular-nums">
            <span className="font-semibold text-foreground">
              {filteredCount.toLocaleString()}
            </span>
            <span className="text-muted-foreground">
              {" / "}
              {totalCount.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

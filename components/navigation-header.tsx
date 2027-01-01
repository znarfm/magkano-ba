"use client"

import React, { useCallback, useMemo } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"
import { AppIcon } from "@/components/icons/app-icon"
import { DashboardTab } from "@/hooks/use-dashboard-filter-params"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { MethodologyModal } from "@/components/methodology-modal"
import { SlidingIndicator } from "@/components/ui/sliding-indicator"
import {
  IconChartLine,
  IconBuildingArch,
  IconScale,
  IconSparkles,
  IconTable,
  IconSun,
  IconMoon,
} from "@tabler/icons-react"

interface NavigationHeaderProps {
  activeTab?: DashboardTab
  onTabChange?: (tab: DashboardTab) => void
}

const DASHBOARD_VIEWS: {
  tab: DashboardTab
  label: string
  icon: React.ComponentType<{ className?: string }>
}[] = [
  {
    tab: "curves",
    label: "Benchmarks",
    icon: IconChartLine,
  },
  {
    tab: "schools",
    label: "Schools & Perks",
    icon: IconBuildingArch,
  },
  {
    tab: "arbitrage",
    label: "Arbitrage",
    icon: IconScale,
  },
  {
    tab: "auditor",
    label: "Offer Auditor",
    icon: IconSparkles,
  },
  {
    tab: "table",
    label: "Raw Data",
    icon: IconTable,
  },
]

/**
 * Header navigation component providing workspace view switching,
 * persistent search param URL generation, theme toggling, and methodology dialog.
 */
export function NavigationHeader({
  activeTab = "curves",
  onTabChange,
}: NavigationHeaderProps) {
  const searchParams = useSearchParams()
  const { resolvedTheme, setTheme } = useTheme()

  // Extract shared query parameters to preserve across navigation
  const sharedQueryString = useMemo(() => {
    const params = new URLSearchParams()
    for (const [key, val] of searchParams.entries()) {
      if (key !== "tab") {
        params.set(key, val)
      }
    }
    return params.toString()
  }, [searchParams])

  const getDashboardHref = useCallback(
    (tab: DashboardTab) => {
      const params = new URLSearchParams(sharedQueryString)
      if (tab !== "curves") {
        params.set("tab", tab)
      }
      const qs = params.toString()
      return qs ? `/?${qs}` : "/"
    },
    [sharedQueryString]
  )

  const homeHref = useMemo(() => {
    return getDashboardHref("curves")
  }, [getDashboardHref])

  const renderActions = (suffix: "mobile" | "desktop") => (
    <>
      <MethodologyModal triggerId={`nav-methodology-${suffix}`} />
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              id={`nav-theme-toggle-${suffix}`}
              variant="ghost"
              size={suffix === "mobile" ? "icon" : "icon-sm"}
              tone="muted"
              aria-label="Toggle color theme"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
            />
          }
        >
          <IconSun className="hidden size-4 dark:block" />
          <IconMoon className="block size-4 dark:hidden" />
        </TooltipTrigger>
        <TooltipContent side="bottom">Toggle theme (Press D)</TooltipContent>
      </Tooltip>
    </>
  )

  return (
    <header className="border-b border-border bg-background px-4">
      <div className="mx-auto flex max-w-7xl flex-col pb-2.5 md:h-14 md:flex-row md:items-center md:justify-between md:gap-4 md:pb-0">
        {/* Top row: Brand + Mobile Actions */}
        <div className="flex h-14 items-center justify-between gap-2 md:h-auto">
          <Link
            id="nav-brand-home"
            href={homeHref}
            onClick={(e) => {
              if (onTabChange) {
                e.preventDefault()
                onTabChange("curves")
              }
            }}
            aria-current={activeTab === "curves" ? "page" : undefined}
            className="flex min-h-10 shrink-0 items-center gap-2.5 rounded-md transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-0"
          >
            <AppIcon className="size-6 shrink-0 rounded-md" />
            <span className="font-heading text-sm font-semibold tracking-tight text-foreground sm:text-base">
              Magkano Ba?
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1 md:hidden">
            {renderActions("mobile")}
          </div>
        </div>

        {/* Unified Workspace Navigation */}
        <div className="relative w-full md:w-auto">
          <nav
            aria-label="Primary workspace navigation"
            className="relative flex w-full [scrollbar-width:none] items-center gap-0.5 overflow-x-auto rounded-lg border border-border/80 bg-muted/50 p-0.5 pr-6 md:w-auto md:pr-0.5 [&::-webkit-scrollbar]:hidden"
          >
          <SlidingIndicator activeKey={activeTab} variant="elevated" />
          {DASHBOARD_VIEWS.map((view) => {
            const Icon = view.icon
            const isActive = activeTab === view.tab

            if (onTabChange) {
              return (
                <button
                  key={view.tab}
                  id={`nav-tab-${view.tab}`}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onTabChange(view.tab)}
                  className={`transition-press relative z-10 inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-0 md:py-1 ${
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon
                    className={`size-3.5 shrink-0 ${
                      isActive ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <span>{view.label}</span>
                </button>
              )
            }

            return (
              <Link
                key={view.tab}
                id={`nav-tab-${view.tab}`}
                href={getDashboardHref(view.tab)}
                aria-current={isActive ? "page" : undefined}
                className={`transition-press relative z-10 inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-0 md:py-1 ${
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon
                  className={`size-3.5 shrink-0 ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`}
                />
                <span>{view.label}</span>
              </Link>
            )
          })}
          </nav>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-px right-px w-8 rounded-r-md bg-linear-to-l from-muted via-muted/60 to-transparent md:hidden"
          />
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden shrink-0 items-center gap-1 md:flex">
          {renderActions("desktop")}
        </div>
      </div>
    </header>
  )
}

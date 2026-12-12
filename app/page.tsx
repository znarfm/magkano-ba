import { Suspense } from "react"
import { DashboardWorkspace } from "@/components/dashboard-workspace"
import { Skeleton } from "@/components/ui/skeleton"

function DashboardShellFallback() {
  return (
    <>
      <div className="h-14 border-b border-border bg-card/40" />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6">
        <h1 className="sr-only">
          Magkano Ba? Philippine Compensation &amp; Career Intelligence
          Dashboard
        </h1>
        <Skeleton rounded="xl" className="h-24 w-full" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton rounded="xl" className="h-[340px] w-full lg:col-span-2" />
          <Skeleton rounded="xl" className="h-[340px] w-full lg:col-span-1" />
        </div>
      </main>
    </>
  )
}

/**
 * Root Server Component page for the dashboard, prerendering the static App Shell
 * and wrapping the interactive client workspace in Suspense for search parameter hydration.
 */
export default function DashboardPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-background font-sans text-foreground">
      <Suspense fallback={<DashboardShellFallback />}>
        <DashboardWorkspace />
      </Suspense>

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

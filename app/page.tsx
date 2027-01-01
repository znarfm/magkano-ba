import { Suspense } from "react"
import { DashboardWorkspace } from "@/components/dashboard-workspace"
import { Skeleton } from "@/components/ui/skeleton"
import { siteUrl } from "@/lib/site"

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Magkano Ba?",
      alternateName: "Philippine Compensation & Career Intelligence Ledger",
      url: siteUrl,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Any",
      inLanguage: "en-PH",
      isAccessibleForFree: true,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "PHP",
      },
      description:
        "Community-grounded Philippine salary, TRAIN vs. 8% flat tax arbitrage, university benchmarks, and career intelligence across 4,010+ verified submissions indexed to 2026 PSA CPI.",
    },
    {
      "@type": "Dataset",
      name: "Philippine Compensation & Career Intelligence Dataset",
      url: siteUrl,
      inLanguage: "en-PH",
      isAccessibleForFree: true,
      description:
        "4,010+ verified Philippine salary submissions compiled from the Liyab First Pay Survey and r/phcareers Compensation Sheet, indexed to 2026 PSA CPI (134.5).",
      keywords: [
        "Philippine salary",
        "phcareers",
        "Liyab First Pay",
        "TRAIN law net pay",
        "8% flat tax calculator",
        "Philippine tech salaries",
      ],
      spatialCoverage: {
        "@type": "Place",
        name: "Philippines",
      },
      creator: {
        "@type": "Organization",
        name: "Magkano Ba Community",
      },
    },
  ],
}

function DashboardShellFallback() {
  return (
    <>
      <div className="h-14 border-b border-border bg-card/40" />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6">
        <div className="sr-only">
          <h1>
            Magkano Ba? Philippine Compensation &amp; Career Intelligence
            Dashboard
          </h1>
          <p>
            Explore 4,010+ verified Philippine salary records from Liyab First
            Pay and r/phcareers indexed to 2026 PSA CPI. Compare salary
            percentiles, TRAIN law vs. 8% flat tax net pay arbitrage, university
            convergence benchmarks, and negotiation lift.
          </p>
        </div>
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Suspense fallback={<DashboardShellFallback />}>
        <DashboardWorkspace />
      </Suspense>

      <footer className="mt-12 border-t border-border bg-card/40 px-4 py-5 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <p>
            Sourced from{" "}
            <a
              href="https://docs.google.com/spreadsheets/d/1gnA91Tjr_3UCNV8x1_LoE0oC56r-pXXRdJcgTfOLlm0/edit?usp=sharing"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Liyab First Pay Survey
              <span className="sr-only"> (opens in new tab)</span>
            </a>{" "}
            and{" "}
            <a
              href="https://docs.google.com/spreadsheets/d/14RExibfpaRE0-81jjLvm374_BihMpq7zjUyFKwAqetU/edit?usp=sharing"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              r/phcareers Compensation Sheet
              <span className="sr-only"> (opens in new tab)</span>
            </a>
            .
          </p>
        </div>
      </footer>
    </div>
  )
}

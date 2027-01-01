"use client"

import { useEffect } from "react"
import "./globals.css"
import { Button } from "@/components/ui/button"

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  const digest =
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : null

  return (
    <html lang="en-PH">
      <body className="bg-background font-sans text-foreground antialiased">
        <main className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col items-center justify-center px-4 py-12 text-center">
          <div className="w-full space-y-4 rounded-xl border border-border bg-card p-6 text-card-foreground">
            <p className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Critical error
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Application failed to load
            </h1>
            <p className="text-sm text-muted-foreground">
              A root layout error occurred. Retry to reload the application.
            </p>
            {digest ? (
              <p className="font-mono text-xs text-muted-foreground">
                Ref: {digest}
              </p>
            ) : null}
            <div className="flex items-center justify-center pt-2">
              <Button type="button" onClick={() => retry()}>
                Try again
              </Button>
            </div>
          </div>
        </main>
      </body>
    </html>
  )
}

"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function Error({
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
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full space-y-4 rounded-xl border border-border bg-card p-6 text-card-foreground">
        <p className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Runtime error
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Something went wrong
        </h1>
        <p className="text-sm text-muted-foreground">
          An unexpected error occurred while rendering this view. Try again or
          return to the dashboard.
        </p>
        {digest ? (
          <p className="font-mono text-xs text-muted-foreground">
            Ref: {digest}
          </p>
        ) : null}
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button type="button" onClick={() => retry()}>
            Try again
          </Button>
          <Button
            variant="outline"
            render={<Link href="/" />}
            nativeButton={false}
          >
            Back to dashboard
          </Button>
        </div>
      </div>
    </main>
  )
}

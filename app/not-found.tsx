import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full space-y-4 rounded-xl border border-border bg-card p-6 text-card-foreground">
        <p className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
          404
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Page not found
        </h1>
        <p className="text-sm text-muted-foreground">
          The page you requested does not exist or has moved.
        </p>
        <div className="flex items-center justify-center pt-2">
          <Button render={<Link href="/" />} nativeButton={false}>
            Back to dashboard
          </Button>
        </div>
      </div>
    </main>
  )
}

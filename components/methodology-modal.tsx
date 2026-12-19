"use client"

import React from "react"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { IconBook } from "@tabler/icons-react"

interface MethodologyModalProps {
  triggerId?: string
}

export function MethodologyModal({ triggerId }: MethodologyModalProps) {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            id={triggerId}
            variant="ghost"
            size="sm"
            tone="muted"
            aria-label="Methodology"
          />
        }
      >
        <IconBook className="size-3.5" />
        <span className="hidden sm:inline">Methodology</span>
      </DialogTrigger>

      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Methodology</DialogTitle>
          <DialogDescription size="xs">
            Data sources, 2026 PSA CPI rebasing, and Philippine tax parity
            assumptions.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 w-full text-xs">
          <Tabs defaultValue="sources">
            <TabsList activateOnFocus className="grid h-8 w-full grid-cols-3">
              <TabsTrigger value="sources" size="xs">
                Data Sources
              </TabsTrigger>
              <TabsTrigger value="cpi" size="xs">
                2026 CPI Index
              </TabsTrigger>
              <TabsTrigger value="tax" size="xs">
                TRAIN vs. 8% Tax
              </TabsTrigger>
            </TabsList>

            <TabsContent value="sources">
              <div className="space-y-2 pt-2 leading-relaxed text-muted-foreground">
                <p>
                  Datasets originate from crowdsourced Philippine compensation
                  records:
                </p>
                <ul className="list-disc space-y-1.5 pl-4">
                  <li>
                    <a
                      href="https://docs.google.com/spreadsheets/d/1gnA91Tjr_3UCNV8x1_LoE0oC56r-pXXRdJcgTfOLlm0/edit?usp=sharing"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-foreground underline underline-offset-2 hover:text-primary"
                    >
                      Liyab First Pay Survey
                    </a>
                    : ~3,000 entry-level responses detailing initial salaries,
                    universities, and offer negotiation outcomes.
                  </li>
                  <li>
                    <a
                      href="https://docs.google.com/spreadsheets/d/14RExibfpaRE0-81jjLvm374_BihMpq7zjUyFKwAqetU/edit?usp=sharing"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-foreground underline underline-offset-2 hover:text-primary"
                    >
                      Work/Career Path Info Sheet
                    </a>
                    : ~1,000 submissions detailing guaranteed bonus months
                    (13th-16th), allowances, leaves, and mentor advice quotes.
                  </li>
                </ul>
                <p className="pt-1 text-xs">
                  Sanitization boundary: Entries with monthly pay below ₱3,000
                  or above ₱2,000,000 are rejected from numeric stats. Low
                  samples (n &lt; 5) receive explicit warning badges.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="cpi">
              <div className="space-y-2 pt-2 leading-relaxed text-muted-foreground">
                <p>
                  Submissions range from 2005 to 2021+. To remove temporal
                  distortion, historical salaries scale to 2026 purchasing power
                  using Philippine Statistics Authority (PSA) Consumer Price
                  Index (2018=100 base) annual averages:
                </p>
                <div className="rounded-md bg-muted p-2 font-mono text-xs text-foreground">
                  AdjustedSalary = NominalSalary * (CPI_2026 / CPI_year)
                </div>
                <p className="text-xs">
                  Pre-2005 entries clamp to the 2005 CPI index (57.0); 2026
                  index is fixed at 134.5.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="tax">
              <div className="space-y-2 pt-2 leading-relaxed text-muted-foreground">
                <p>
                  When toggled to <em>Net Pay</em>, salaries evaluate to monthly
                  payslip take-home pay after taxes and statutory deductions:
                </p>
                <ul className="list-disc space-y-1 pl-4">
                  <li>
                    <strong className="text-foreground">PH Local:</strong> 2026
                    graduated TRAIN tax schedule and employee statutory
                    contributions (5% SSS up to ₱35k MSC, 2.5% PhilHealth, ₱200
                    Pag-IBIG cap). Guaranteed 13th-month bonuses (₱90k
                    tax-exempt), allowances, and HMO are separately modeled in
                    the Local vs. Remote Arbitrage comparison.
                  </li>
                  <li>
                    <strong className="text-foreground">Foreign Remote:</strong>{" "}
                    BIR 8% flat gross receipts tax (deducting ₱250k exemption
                    for annual &le; ₱3M; above ₱3M applies 40% Optional Standard
                    Deduction before graduated TRAIN tax) and voluntary
                    self-employed statutory allocations (15% SSS up to ₱35k MSC,
                    5% PhilHealth, ₱200 Pag-IBIG).
                  </li>
                  <li>
                    <strong className="text-foreground">Overseas (OFW):</strong>{" "}
                    Exempt from PH income tax on foreign-sourced income (NIRC
                    Sec. 23(C)) and excluded from mandatory PH employer
                    statutory deductions in Net Pay view.
                  </li>
                </ul>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  )
}

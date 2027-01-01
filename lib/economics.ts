import { getCpiMultiplier } from "./config/psa-cpi"
import type { CareerRecord } from "./types"

export interface StatutoryContributions {
  sss: number
  philHealth: number
  pagIbig: number
  total: number
}

export interface ArbitrageComparison {
  localMonthlyGross: number
  localMonthlyNetEquivalent: number
  remoteBreakEvenMonthlyGross: number
  remoteMonthlyNetEquivalent: number
  localMonthlyTax: number
  localMonthlyStatutory: number
  remoteMonthlyTax: number
  remoteMonthlyStatutory: number
  taxDifferenceAnnual: number
  statutoryDifferenceAnnual: number
  benefitsAnnualLocal: number
}

/**
 * Computes monthly statutory deductions for PH Local corporate employee (2026 rates).
 */
export function computeEmployeeStatutory(
  monthlyGross: number
): StatutoryContributions {
  // SSS: 5% employee share (2025-2026 RA 11199 schedule) using ₱500 MSC brackets up to ₱35,000 ceiling
  const sssMsc = Math.max(
    5000,
    Math.min(35000, Math.round(monthlyGross / 500) * 500)
  )
  const sss = Math.round(sssMsc * 0.05)

  // PhilHealth: 5% premium split equally (2.5% employee share), capped at ₱100k, floor ₱10k
  const phBase = Math.max(10000, Math.min(100000, monthlyGross))
  const philHealth = Math.round(phBase * 0.025)

  // Pag-IBIG: 2% of basic salary, capped at ₱200/mo
  const pagIbig = Math.min(200, Math.round(monthlyGross * 0.02))

  return {
    sss,
    philHealth,
    pagIbig,
    total: sss + philHealth + pagIbig,
  }
}

/**
 * Computes voluntary statutory contributions for self-employed/contractor.
 */
export function computeContractorStatutory(
  monthlyGross: number
): StatutoryContributions {
  const sssMsc = Math.max(
    5000,
    Math.min(35000, Math.round(monthlyGross / 500) * 500)
  )
  // Full 15% self-employed contribution (2025-2026 RA 11199 schedule)
  const sss = Math.round(sssMsc * 0.15)
  // Full 5% PhilHealth premium
  const phBase = Math.max(10000, Math.min(100000, monthlyGross))
  const philHealth = Math.round(phBase * 0.05)
  // Standard Pag-IBIG
  const pagIbig = 200

  return {
    sss,
    philHealth,
    pagIbig,
    total: sss + philHealth + pagIbig,
  }
}

/**
 * TRAIN Law Annual Income Tax Brackets (2023-2026).
 */
export function computeTrainAnnualTax(taxableIncome: number): number {
  if (taxableIncome <= 250000) return 0
  if (taxableIncome <= 400000) {
    return (taxableIncome - 250000) * 0.15
  }
  if (taxableIncome <= 800000) {
    return 22500 + (taxableIncome - 400000) * 0.2
  }
  if (taxableIncome <= 2000000) {
    return 102500 + (taxableIncome - 800000) * 0.25
  }
  if (taxableIncome <= 8000000) {
    return 402500 + (taxableIncome - 2000000) * 0.3
  }
  return 2202500 + (taxableIncome - 8000000) * 0.35
}

/**
 * 8% Flat Gross Receipts Tax for Freelancers / Contractors (gross receipts <= ₱3,000,000).
 * If exceeding ₱3,000,000 VAT threshold, applies the 40% Optional Standard Deduction (OSD)
 * before falling back to graduated TRAIN tax brackets.
 */
export function computeContractorAnnualTax(annualGross: number): number {
  if (annualGross <= 3000000) {
    return Math.max(0, (annualGross - 250000) * 0.08)
  }
  return computeTrainAnnualTax(annualGross * 0.6)
}

/**
 * Evaluates record compensation into nominal or 2026 CPI-adjusted gross or monthly payslip net pay.
 */
export function computeCompensationView(
  record: Pick<
    CareerRecord,
    "cohortYear" | "workScope" | "nominalMonthlyGrossPhp" | "benefits"
  >,
  options: { cpiAdjusted: boolean; takeHomeParity: boolean }
): number {
  const baseSalary = record.nominalMonthlyGrossPhp.median
  const effectiveSalary = options.cpiAdjusted
    ? baseSalary * getCpiMultiplier(record.cohortYear)
    : baseSalary

  if (!options.takeHomeParity) {
    return effectiveSalary
  }

  // Overseas OFW earnings are exempt from PH income tax on foreign-sourced income
  // under NIRC Sec. 23(C) and have no mandatory PH employer statutory deductions.
  if (record.workScope === "OVERSEAS_OFW") {
    return effectiveSalary
  }

  // Monthly payslip net take-home calculation
  const isRemote =
    record.workScope === "FOREIGN_REMOTE" ||
    record.workScope === "LIKELY_REMOTE_INTL"

  if (isRemote) {
    const annualGross = effectiveSalary * 12
    const annualTax = computeContractorAnnualTax(annualGross)
    const statutory = computeContractorStatutory(effectiveSalary)
    const annualNet = annualGross - annualTax - statutory.total * 12
    return Math.max(0, annualNet / 12)
  }

  // Local PH payslip net: base salary minus employee statutory deductions and TRAIN income tax
  const statutory = computeEmployeeStatutory(effectiveSalary)
  const annualStatutory = statutory.total * 12
  const annualTaxable = Math.max(0, 12 * (effectiveSalary - statutory.total))
  const annualTax = computeTrainAnnualTax(annualTaxable)

  const annualNet = 12 * effectiveSalary - annualStatutory - annualTax
  return Math.max(0, annualNet / 12)
}

export const DEFAULT_LOCAL_BENEFITS = {
  guaranteedMonths: 13,
  monthlyAllowancePhp: 2000,
  hmoValueAnnualPhp: 24000,
} as const

/**
 * Calculates net arbitrage parity between PH Local and Foreign Remote.
 */
export function calculateNetArbitrage(
  localMonthlyGross: number,
  localGuaranteedMonths: number = DEFAULT_LOCAL_BENEFITS.guaranteedMonths,
  localMonthlyAllowance: number = DEFAULT_LOCAL_BENEFITS.monthlyAllowancePhp,
  localHmoValueAnnual: number = DEFAULT_LOCAL_BENEFITS.hmoValueAnnualPhp
): ArbitrageComparison {
  const bonusMonths = Math.max(0, localGuaranteedMonths - 12)
  const bonusPay = bonusMonths * localMonthlyGross

  const localStat = computeEmployeeStatutory(localMonthlyGross)
  const taxableBonus = Math.max(0, bonusPay - 90000)
  const annualTaxable = Math.max(
    0,
    12 * (localMonthlyGross - localStat.total) + taxableBonus
  )
  const localAnnualTax = computeTrainAnnualTax(annualTaxable)

  const localAnnualNet =
    12 * localMonthlyGross +
    bonusPay -
    localStat.total * 12 -
    localAnnualTax +
    localMonthlyAllowance * 12 +
    localHmoValueAnnual
  const localMonthlyNetEquivalent = localAnnualNet / 12

  // Binary search for matching remote gross rate that yields localMonthlyNetEquivalent
  const getRemoteNet = (gross: number) => {
    const remoteAnnualGross = gross * 12
    const remoteTax = computeContractorAnnualTax(remoteAnnualGross)
    const remoteStat = computeContractorStatutory(gross).total * 12
    return (remoteAnnualGross - remoteTax - remoteStat) / 12
  }

  let low = 0
  let high = Math.max(localMonthlyGross, localMonthlyNetEquivalent, 10000)
  if (localMonthlyNetEquivalent <= 0) {
    high = 0
  } else {
    while (
      getRemoteNet(high) < localMonthlyNetEquivalent &&
      Number.isFinite(high) &&
      high < 1e12
    ) {
      high *= 2
    }
  }
  for (let i = 0; i < 48; i++) {
    const mid = (low + high) / 2
    if (getRemoteNet(mid) < localMonthlyNetEquivalent) {
      low = mid
    } else {
      high = mid
    }
  }

  const remoteBreakEvenGross = Math.round((low + high) / 2)
  const remoteTax = computeContractorAnnualTax(remoteBreakEvenGross * 12)
  const remoteStat = computeContractorStatutory(remoteBreakEvenGross).total * 12
  const remoteNetEquivalent =
    (remoteBreakEvenGross * 12 - remoteTax - remoteStat) / 12

  return {
    localMonthlyGross,
    localMonthlyNetEquivalent: Math.round(localMonthlyNetEquivalent),
    remoteBreakEvenMonthlyGross: remoteBreakEvenGross,
    remoteMonthlyNetEquivalent: Math.round(remoteNetEquivalent),
    localMonthlyTax: Math.round(localAnnualTax / 12),
    localMonthlyStatutory: Math.round(localStat.total),
    remoteMonthlyTax: Math.round(remoteTax / 12),
    remoteMonthlyStatutory: Math.round(remoteStat / 12),
    taxDifferenceAnnual: Math.round(localAnnualTax - remoteTax),
    statutoryDifferenceAnnual: Math.round(localStat.total * 12 - remoteStat),
    benefitsAnnualLocal: Math.round(
      bonusPay + localMonthlyAllowance * 12 + localHmoValueAnnual
    ),
  }
}

import { describe, expect, it } from "bun:test"
import {
  parseSalary,
  parseBenefits,
  parseTimestampYear,
  normalizeUniversity,
  classifyWorkScope,
  classifyTaxonomy,
  tagCohortOutliers,
} from "../scripts/etl/index"
import { getCpiMultiplier } from "../lib/config/psa-cpi"
import {
  computeEmployeeStatutory,
  computeContractorStatutory,
  computeTrainAnnualTax,
  computeContractorAnnualTax,
  computeCompensationView,
  calculateNetArbitrage,
} from "../lib/economics"
import {
  computePercentiles,
  computePercentileRank,
  queryDashboardSlice,
} from "../lib/analytics"
import { buildGroundedAuditPrompt } from "../lib/auditor"
import { CareerRecord } from "../lib/types"

describe("Seam 1: Offline ETL Normalization Boundary", () => {
  it("parses messy salary strings correctly", () => {
    expect(parseSalary("100k - 150k")).toEqual({
      min: 100000,
      median: 125000,
      max: 150000,
    })
    expect(parseSalary("Gross: 15000")).toEqual({
      min: 15000,
      median: 15000,
      max: 15000,
    })
    expect(parseSalary("around 70k")).toEqual({
      min: 70000,
      median: 70000,
      max: 70000,
    })
    expect(parseSalary("25,000")).toEqual({
      min: 25000,
      median: 25000,
      max: 25000,
    })
    expect(parseSalary("38k/month")).toEqual({
      min: 38000,
      median: 38000,
      max: 38000,
    })
    expect(parseSalary("100k - 150")).toEqual({
      min: 100000,
      median: 125000,
      max: 150000,
    })
    // Rejects non-numeric / troll entries
    expect(parseSalary("Good")).toBeNull()
    expect(parseSalary("Secret")).toBeNull()
    expect(parseSalary("N/A")).toBeNull()
    expect(parseSalary("500")).toBeNull() // Below 3000 floor
    expect(parseSalary("50,000,000")).toBeNull() // Above 2M ceiling
    expect(parseSalary("50k - 5m")).toBeNull() // Out-of-bounds range is not salvaged
  })

  it("parses benefit allowances without capturing discount percentages", () => {
    expect(
      parseBenefits(
        "500 peso allowance per month",
        "Up to 40% discount on all items",
        "PH_LOCAL"
      ).monthlyAllowancePhp
    ).toBe(500)
    expect(
      parseBenefits("", "Food allowance, Unli gas, Bonus up to 40%", "PH_LOCAL")
        .monthlyAllowancePhp
    ).toBe(0)
    expect(
      parseBenefits("Rice allowance - 1.5k", "", "PH_LOCAL").monthlyAllowancePhp
    ).toBe(1500)
    expect(
      parseBenefits(
        "8000 allowance\nHMO 12 day vacation leaves",
        "",
        "PH_LOCAL"
      ).monthlyAllowancePhp
    ).toBe(8000)
    expect(
      parseBenefits(
        "",
        "P38k Rice, Clothes, Transpo Allowance (every Jan)",
        "PH_LOCAL"
      ).monthlyAllowancePhp
    ).toBe(0)
  })

  it("normalizes university variants and assigns schoolTierGroup", () => {
    const upd = normalizeUniversity("University of the Philippines - Diliman")
    expect(upd.canonical).toBe("UP Diliman")
    expect(upd.tierGroup).toBe("UP_SYSTEM")

    const admu = normalizeUniversity("Ateneo de Manila University")
    expect(admu.canonical).toBe("Ateneo de Manila")
    expect(admu.tierGroup).toBe("ADMU_DLSU_UST")

    const dlsu = normalizeUniversity("DLSU")
    expect(dlsu.canonical).toBe("DLSU Manila")
    expect(dlsu.tierGroup).toBe("ADMU_DLSU_UST")

    const pup = normalizeUniversity("Polytechnic University of the Philippines")
    expect(pup.canonical).toBe("PUP")
    expect(pup.tierGroup).toBe("STATE_UNIV_POLYTECHNIC")

    const slu = normalizeUniversity("Saint Louis University")
    expect(slu.canonical).toBe("Saint Louis University")
    expect(slu.tierGroup).toBe("PROVINCIAL_UNIV")

    expect(normalizeUniversity("UPD").canonical).toBe("UP Diliman")
    expect(normalizeUniversity("UPLB").canonical).toBe("UP Los Baños")
    expect(normalizeUniversity("UPV-Iloilo City").canonical).toBe("UP Visayas")
    expect(normalizeUniversity("UPB").canonical).toBe("UP Baguio")
  })

  it("classifies work scope correctly", () => {
    expect(
      classifyWorkScope("Remote software engineer for US client", 80000)
    ).toBe("FOREIGN_REMOTE")
    expect(
      classifyWorkScope("Junior QA based in Singapore SGD 4000", 160000)
    ).toBe("OVERSEAS_OFW")
    expect(classifyWorkScope("Lead Architect in Manila", 350000)).toBe(
      "LIKELY_REMOTE_INTL"
    )
    expect(classifyWorkScope("Dentist (us based) 401k", 1600000)).toBe(
      "OVERSEAS_OFW"
    )
    expect(classifyWorkScope("HR Associate at BDO Makati", 25000)).toBe(
      "PH_LOCAL"
    )
  })

  it("classifies macro industry and role family", () => {
    const dev = classifyTaxonomy("Full Stack Developer", "IT")
    expect(dev.macroIndustry).toBe("TECH_IT")
    expect(dev.roleFamily).toBe("Software Engineering")

    const audit = classifyTaxonomy("Audit Associate", "Financial Services")
    expect(audit.macroIndustry).toBe("FINANCE_BANKING")
    expect(audit.roleFamily).toBe("Accounting & Audit")

    const csr = classifyTaxonomy("Customer Service Representative", "BPO")
    expect(csr.macroIndustry).toBe("BPO_SHARED_SERVICES")
    expect(csr.roleFamily).toBe("Customer Support & Service")

    // Cross-functional roles keep their industry while getting accurate roleFamily
    const hrBank = classifyTaxonomy("HR Associate", "Banking")
    expect(hrBank.macroIndustry).toBe("FINANCE_BANKING")
    expect(hrBank.roleFamily).toBe("Human Resources & Talent Acquisition")
  })

  it("parses timestamp years and label-before-number leave/allowance patterns", () => {
    expect(parseTimestampYear("4/2/2018 11:00:29", 2020)).toBe(2018)
    expect(parseTimestampYear("2023-05-14 08:30:00", 2020)).toBe(2023)
    expect(parseTimestampYear("invalid", 2020)).toBe(2020)

    expect(
      parseBenefits("", "Vacation Leave: 15 days", "PH_LOCAL").vacationLeaveDays
    ).toBe(15)
    expect(
      parseBenefits("allowance of 2,500", "", "PH_LOCAL").monthlyAllowancePhp
    ).toBe(2500)
    expect(
      parseBenefits("₱3,000/mo allowance", "", "PH_LOCAL").monthlyAllowancePhp
    ).toBe(3000)

    expect(normalizeUniversity("Mapúa University").canonical).toBe(
      "Mapua University"
    )
    expect(normalizeUniversity("DLS-CSB").tierGroup).toBe("PRIVATE_METRO")
    expect(normalizeUniversity("UPHSD - Las Piñas").canonical).toBe(
      "University of Perpetual Help"
    )
    expect(normalizeUniversity("UPang").canonical).toBe(
      "University of Pangasinan"
    )
    expect(normalizeUniversity("uppb").tierGroup).toBe("UP_SYSTEM")
    expect(normalizeUniversity("Undergrad")).toEqual({
      canonical: null,
      tierGroup: "UNKNOWN",
    })
  })

  it("tags cohort outliers as LIKELY_REMOTE_INTL based on 3x cohort P75", () => {
    const baseRecord: CareerRecord = {
      id: "b",
      sourceSheet: "CAREER_PATH_INFO",
      cohortYear: 2022,
      macroIndustry: "TECH_IT",
      roleFamily: "Software Engineering",
      rawTitle: "Dev",
      yoeYears: 2,
      seniorityBand: "JUNIOR_1_2",
      workScope: "PH_LOCAL",
      nominalMonthlyGrossPhp: { min: 40000, median: 40000, max: 40000 },
      negotiatedOffer: null,
      schoolCanonical: null,
      schoolTierGroup: "UNKNOWN",
      gender: "UNDISCLOSED",
      benefits: {
        guaranteedMonths: 13,
        monthlyAllowancePhp: 0,
        hmoCoveragePhp: null,
        vacationLeaveDays: null,
        rawBenefitsSummary: null,
      },
      mentorAdviceQuote: null,
    }
    const records: CareerRecord[] = [
      ...Array.from({ length: 5 }, (_, i) => ({
        ...baseRecord,
        id: `n-${i}`,
        nominalMonthlyGrossPhp: { min: 40000, median: 40000, max: 40000 },
      })),
      {
        ...baseRecord,
        id: "outlier",
        nominalMonthlyGrossPhp: { min: 150000, median: 150000, max: 150000 },
      },
    ]
    const tagged = tagCohortOutliers(records)
    const outlier = tagged.find((r) => r.id === "outlier")
    expect(outlier?.workScope).toBe("LIKELY_REMOTE_INTL")
    expect(outlier?.benefits.guaranteedMonths).toBe(12)
    expect(tagged.find((r) => r.id === "n-0")?.workScope).toBe("PH_LOCAL")
  })
})

describe("Seam 2: Economic & Tax Math Engine", () => {
  it("computes PSA CPI multipliers accurately", () => {
    // 2026 CPI is 134.5, 2018 base is 100.0 -> multiplier is 1.345
    const mult2018 = getCpiMultiplier(2018)
    expect(mult2018).toBeCloseTo(1.345, 2)

    // 2026 multiplier should be exactly 1.0
    expect(getCpiMultiplier(2026)).toBe(1.0)

    // Pre-2005 clamps to 2005
    expect(getCpiMultiplier(1998)).toBe(getCpiMultiplier(2005))
  })

  it("computes 2026 PH Local employee statutory contributions", () => {
    const stat = computeEmployeeStatutory(30000)
    // SSS: 30000 * 0.05 = 1500
    expect(stat.sss).toBe(1500)
    // PhilHealth: 30000 * 0.025 = 750
    expect(stat.philHealth).toBe(750)
    // Pag-IBIG: min(200, 30000 * 0.02 = 600) = 200
    expect(stat.pagIbig).toBe(200)
    expect(stat.total).toBe(2450)
    // Uses ₱500 MSC brackets (30,200 rounds to 30,000 MSC -> ₱1,500 SSS)
    expect(computeEmployeeStatutory(30200).sss).toBe(1500)
  })

  it("computes 2026 self-employed/contractor statutory contributions", () => {
    const stat = computeContractorStatutory(30000)
    // SSS: 30000 * 0.15 = 4500
    expect(stat.sss).toBe(4500)
    // PhilHealth: 30000 * 0.05 = 1500
    expect(stat.philHealth).toBe(1500)
    // Pag-IBIG: 200
    expect(stat.pagIbig).toBe(200)
    expect(stat.total).toBe(6200)
  })

  it("computes graduated TRAIN tax brackets", () => {
    // Below 250k taxable is exempt
    expect(computeTrainAnnualTax(240000)).toBe(0)

    // 350k taxable: 15% of 100k = 15,000
    expect(computeTrainAnnualTax(350000)).toBe(15000)

    // 600k taxable: 22,500 + 20% of 200k = 62,500
    expect(computeTrainAnnualTax(600000)).toBe(62500)
  })

  it("computes 8% flat freelance tax and 40% OSD above ₱3M", () => {
    // Under 250k deduction is 0
    expect(computeContractorAnnualTax(200000)).toBe(0)

    // 1,000,000 gross: (1,000,000 - 250,000) * 0.08 = 60,000
    expect(computeContractorAnnualTax(1000000)).toBe(60000)

    // 4,000,000 gross: 40% OSD -> 2,400,000 taxable under TRAIN
    expect(computeContractorAnnualTax(4000000)).toBe(
      computeTrainAnnualTax(4000000 * 0.6)
    )
  })

  it("exempts OVERSEAS_OFW from PH tax and statutory deductions in Net Pay view", () => {
    const ofwRecord = {
      cohortYear: 2026,
      workScope: "OVERSEAS_OFW" as const,
      nominalMonthlyGrossPhp: { min: 150000, median: 150000, max: 150000 },
      benefits: {
        guaranteedMonths: 12,
        monthlyAllowancePhp: 0,
        hmoCoveragePhp: null,
        vacationLeaveDays: null,
        rawBenefitsSummary: null,
      },
    }
    expect(
      computeCompensationView(ofwRecord, {
        cpiAdjusted: false,
        takeHomeParity: true,
      })
    ).toBe(150000)
  })

  it("computes monthly payslip net pay strictly <= gross for local and remote records", () => {
    const localRecord = {
      cohortYear: 2026,
      workScope: "PH_LOCAL" as const,
      nominalMonthlyGrossPhp: { min: 30000, median: 30000, max: 30000 },
      benefits: {
        guaranteedMonths: 13,
        monthlyAllowancePhp: 2000,
        hmoCoveragePhp: 200000,
        vacationLeaveDays: 15,
        rawBenefitsSummary: null,
      },
    }

    const gross = computeCompensationView(localRecord, {
      cpiAdjusted: false,
      takeHomeParity: false,
    })
    const net = computeCompensationView(localRecord, {
      cpiAdjusted: false,
      takeHomeParity: true,
    })

    expect(gross).toBe(30000)
    expect(net).toBeLessThan(gross)
    // 30000 - 2450 (stat) - ((30000 - 2450) * 12 - 250000) * 0.15 / 12
    // = 27550 - (330600 - 250000) * 0.15 / 12 = 27550 - 1007.5 = 26542.5
    expect(net).toBeCloseTo(26542.5, 2)

    const remoteRecord = {
      cohortYear: 2026,
      workScope: "FOREIGN_REMOTE" as const,
      nominalMonthlyGrossPhp: { min: 100000, median: 100000, max: 100000 },
      benefits: {
        guaranteedMonths: 12,
        monthlyAllowancePhp: 0,
        hmoCoveragePhp: null,
        vacationLeaveDays: null,
        rawBenefitsSummary: null,
      },
    }

    const remoteNet = computeCompensationView(remoteRecord, {
      cpiAdjusted: false,
      takeHomeParity: true,
    })
    expect(remoteNet).toBeLessThan(100000)
  })

  it("computes net arbitrage break-even accurately", () => {
    const arb = calculateNetArbitrage(50000, 13, 1000, 24000)
    expect(arb.localMonthlyGross).toBe(50000)
    expect(arb.localMonthlyNetEquivalent).toBeGreaterThan(0)
    expect(arb.remoteBreakEvenMonthlyGross).toBeGreaterThan(0)
    // Remote break-even should yield equivalent net
    expect(
      Math.abs(arb.remoteMonthlyNetEquivalent - arb.localMonthlyNetEquivalent)
    ).toBeLessThanOrEqual(50)

    // High-benefit low-base package must expand upper bound past 2.5x gross
    const highBenefitArb = calculateNetArbitrage(15000, 16, 10000, 50000)
    expect(highBenefitArb.remoteBreakEvenMonthlyGross).toBeGreaterThan(
      15000 * 2.5
    )
    expect(
      Math.abs(
        highBenefitArb.remoteMonthlyNetEquivalent -
          highBenefitArb.localMonthlyNetEquivalent
      )
    ).toBeLessThanOrEqual(50)
  })

  it("preserves solver convergence and statutory monotonicity invariants", () => {
    let prevEmp = 0
    let prevCon = 0
    for (let gross = 0; gross <= 500000; gross += 5000) {
      const emp = computeEmployeeStatutory(gross).total
      const con = computeContractorStatutory(gross).total
      expect(emp).toBeGreaterThanOrEqual(prevEmp)
      expect(con).toBeGreaterThanOrEqual(prevCon)
      prevEmp = emp
      prevCon = con
    }

    const grosses = [12000, 25000, 50000, 120000, 350000, 900000]
    const monthsList = [12, 13, 15, 18]
    const allowances = [0, 2000, 15000]
    const hmos = [0, 24000, 100000]
    for (const gross of grosses) {
      for (const months of monthsList) {
        for (const allowance of allowances) {
          for (const hmo of hmos) {
            const arb = calculateNetArbitrage(gross, months, allowance, hmo)
            expect(
              Math.abs(
                arb.remoteMonthlyNetEquivalent - arb.localMonthlyNetEquivalent
              )
            ).toBeLessThanOrEqual(50)
          }
        }
      }
    }

    // Zero-gross with benefits still converges cleanly
    const zeroGrossWithBenefits = calculateNetArbitrage(0, 13, 2000, 24000)
    expect(
      Math.abs(
        zeroGrossWithBenefits.remoteMonthlyNetEquivalent -
          zeroGrossWithBenefits.localMonthlyNetEquivalent
      )
    ).toBeLessThanOrEqual(50)
  })
})

describe("Seam 3: Client Analytical Query & Percentile Engine", () => {
  it("computes accurate P25, Median, P75 percentiles", () => {
    const values = [10000, 20000, 30000, 40000, 50000]
    const stats = computePercentiles(values)
    expect(stats.min).toBe(10000)
    expect(stats.p25).toBe(20000)
    expect(stats.p50).toBe(30000)
    expect(stats.p75).toBe(40000)
    expect(stats.max).toBe(50000)
    expect(stats.mean).toBe(30000)
    expect(computePercentileRank(values, 30000)).toBe(50)
    expect(computePercentileRank(values, 10000)).toBe(10)
    expect(computePercentileRank(values, 60000)).toBe(100)
  })

  it("filters dashboard slice and calculates negotiation lift", () => {
    const mockRecords: CareerRecord[] = [
      {
        id: "1",
        sourceSheet: "LIYAB_FIRST_PAY",
        cohortYear: 2020,
        macroIndustry: "TECH_IT",
        roleFamily: "Software Engineering",
        rawTitle: "Junior Developer",
        yoeYears: 0,
        seniorityBand: "ENTRY_0",
        workScope: "PH_LOCAL",
        nominalMonthlyGrossPhp: { min: 30000, median: 30000, max: 30000 },
        negotiatedOffer: true,
        schoolCanonical: "UP Diliman",
        schoolTierGroup: "UP_SYSTEM",
        gender: "FEMALE",
        benefits: {
          guaranteedMonths: 13,
          monthlyAllowancePhp: 0,
          hmoCoveragePhp: null,
          vacationLeaveDays: null,
          rawBenefitsSummary: null,
        },
        mentorAdviceQuote: "Negotiate hard on tech offers.",
      },
      {
        id: "2",
        sourceSheet: "LIYAB_FIRST_PAY",
        cohortYear: 2020,
        macroIndustry: "TECH_IT",
        roleFamily: "Software Engineering",
        rawTitle: "Junior Developer",
        yoeYears: 0,
        seniorityBand: "ENTRY_0",
        workScope: "PH_LOCAL",
        nominalMonthlyGrossPhp: { min: 25000, median: 25000, max: 25000 },
        negotiatedOffer: false,
        schoolCanonical: "DLSU Manila",
        schoolTierGroup: "ADMU_DLSU_UST",
        gender: "MALE",
        benefits: {
          guaranteedMonths: 13,
          monthlyAllowancePhp: 0,
          hmoCoveragePhp: null,
          vacationLeaveDays: null,
          rawBenefitsSummary: null,
        },
        mentorAdviceQuote: null,
      },
    ]

    const slice = queryDashboardSlice(mockRecords, {
      macroIndustry: "TECH_IT",
      roleFamily: "ALL",
      seniorityBand: "ALL",
      workScopes: ["PH_LOCAL"],
      cpiAdjusted: false,
      takeHomeParity: false,
      schoolTier: "ALL",
      sourceSheet: "ALL",
      searchQuery: "",
    })

    expect(slice.filteredCount).toBe(2)
    expect(slice.salaryStats.p50).toBe(27500)
    expect(slice.negotiationLift.liftPhp).toBe(5000) // 30,000 - 25,000
    expect(slice.negotiationLift.liftPercent).toBe(20)
    expect(slice.negotiationLift.negotiatedStats).toEqual({
      p25: 30000,
      p50: 30000,
      p75: 30000,
    })
    expect(slice.negotiationLift.nonNegotiatedStats).toEqual({
      p25: 25000,
      p50: 25000,
      p75: 25000,
    })

    const liyabSlice = queryDashboardSlice(mockRecords, {
      macroIndustry: "ALL",
      roleFamily: "ALL",
      seniorityBand: "ALL",
      workScopes: ["PH_LOCAL"],
      cpiAdjusted: false,
      takeHomeParity: false,
      schoolTier: "ALL",
      sourceSheet: "LIYAB_FIRST_PAY",
      searchQuery: "",
    })
    expect(liyabSlice.filteredCount).toBe(2)

    const phcareersSlice = queryDashboardSlice(mockRecords, {
      macroIndustry: "ALL",
      roleFamily: "ALL",
      seniorityBand: "ALL",
      workScopes: ["PH_LOCAL"],
      cpiAdjusted: false,
      takeHomeParity: false,
      schoolTier: "ALL",
      sourceSheet: "CAREER_PATH_INFO",
      searchQuery: "",
    })
    expect(phcareersSlice.filteredCount).toBe(0)
  })
})

describe("Seam 4: Grounded BYOK Prompt Builder", () => {
  it("serializes exact percentiles and arb metrics into system and user prompts", () => {
    const profile = {
      role: "Frontend Engineer",
      yoe: 2,
      monthlyOfferPhp: 45000,
      workScope: "PH_LOCAL",
      school: "UP Diliman",
      macroIndustry: "TECH_IT",
    }
    const percentiles = {
      p25: 35000,
      p50: 48000,
      p75: 65000,
      mean: 49000,
      count: 42,
      min: 25000,
      max: 95000,
    }
    const arbitrage = calculateNetArbitrage(45000)
    const mockQuote: CareerRecord = {
      id: "q1",
      sourceSheet: "CAREER_PATH_INFO",
      cohortYear: 2018,
      macroIndustry: "TECH_IT",
      roleFamily: "Software Engineering",
      rawTitle: "Frontend Engineer",
      yoeYears: 2,
      seniorityBand: "JUNIOR_1_2",
      workScope: "PH_LOCAL",
      nominalMonthlyGrossPhp: { min: 45000, median: 45000, max: 45000 },
      negotiatedOffer: null,
      schoolCanonical: "UP Diliman",
      schoolTierGroup: "UP_SYSTEM",
      gender: "UNDISCLOSED",
      benefits: {
        guaranteedMonths: 13,
        monthlyAllowancePhp: 0,
        hmoCoveragePhp: null,
        vacationLeaveDays: null,
        rawBenefitsSummary: null,
      },
      mentorAdviceQuote: "Focus on clean architecture early.",
    }

    const payload = buildGroundedAuditPrompt(profile, percentiles, arbitrage, [
      mockQuote,
    ])

    expect(payload.systemPrompt).toContain(
      "NEVER fabricate or hallucinate salary numbers"
    )
    expect(payload.userPrompt).toContain("Frontend Engineer")
    expect(payload.userPrompt).toContain("₱35,000/mo")
    expect(payload.userPrompt).toContain("₱48,000/mo")
    expect(payload.userPrompt).toContain("₱65,000/mo")
    expect(payload.userPrompt).toContain("Focus on clean architecture early.")

    const nominalNetAll = buildGroundedAuditPrompt(
      { ...profile, macroIndustry: "ALL" },
      percentiles,
      arbitrage,
      [mockQuote],
      { cpiAdjusted: false, takeHomeParity: true }
    )
    expect(nominalNetAll.userPrompt).toContain("Macro Industry: All Industries")
    expect(nominalNetAll.userPrompt).toContain(
      "VERIFIED COHORT BENCHMARKS (Nominal, Monthly Net Pay):"
    )
  })
})

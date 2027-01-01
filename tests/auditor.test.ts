import { describe, expect, test } from "bun:test"
import {
  MAX_ATTACHMENT_BYTES,
  validateAttachmentFile,
  buildGroundedAuditPrompt,
} from "../lib/auditor"
import { calculateNetArbitrage } from "../lib/economics"

describe("validateAttachmentFile", () => {
  test("accepts valid PDF with %PDF- magic bytes", () => {
    const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e])
    const res = validateAttachmentFile(
      { name: "offer.pdf", type: "application/pdf", size: 120_000 },
      pdfHeader
    )
    expect(res).toEqual({ valid: true, mimeType: "application/pdf" })
  })

  test("rejects spoofed PDF with wrong magic bytes", () => {
    const fakeHeader = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14])
    const res = validateAttachmentFile(
      { name: "malware.pdf", type: "application/pdf", size: 1024 },
      fakeHeader
    )
    expect(res.valid).toBe(false)
  })

  test("rejects unsupported MIME types", () => {
    const res = validateAttachmentFile({
      name: "notes.txt",
      type: "text/plain",
      size: 512,
    })
    expect(res.valid).toBe(false)
  })

  test("rejects files over 5 MB", () => {
    const res = validateAttachmentFile({
      name: "huge.pdf",
      type: "application/pdf",
      size: MAX_ATTACHMENT_BYTES + 1,
    })
    expect(res.valid).toBe(false)
  })

  test("rejects empty files", () => {
    const res = validateAttachmentFile({
      name: "empty.pdf",
      type: "application/pdf",
      size: 0,
    })
    expect(res.valid).toBe(false)
  })
})

describe("buildGroundedAuditPrompt guardrails", () => {
  test("includes domain-lock, document relevance gate, and prompt injection defense", () => {
    const payload = buildGroundedAuditPrompt(
      {
        role: "Software Engineer",
        yoe: 2,
        monthlyOfferPhp: 60000,
        workScope: "PH_LOCAL",
        school: "UP Diliman",
        macroIndustry: "TECH_IT",
      },
      { p25: 45000, p50: 65000, p75: 90000, count: 120 },
      calculateNetArbitrage(60000),
      []
    )

    expect(payload.systemPrompt).toContain("Scope Lock")
    expect(payload.systemPrompt).toContain("Document Relevance Gate")
    expect(payload.systemPrompt).toContain("Prompt Injection Defense")
  })

  test("includes converted monthly net when takeHomeParity is enabled", () => {
    const payload = buildGroundedAuditPrompt(
      {
        role: "Software Engineer",
        yoe: 2,
        monthlyOfferPhp: 60000,
        workScope: "PH_LOCAL",
        school: "UP Diliman",
        macroIndustry: "TECH_IT",
      },
      {
        p25: 45000,
        p50: 65000,
        p75: 90000,
        mean: 66000,
        count: 120,
        min: 20000,
        max: 150000,
      },
      calculateNetArbitrage(60000, 13, 2000, 24000),
      [],
      { cpiAdjusted: true, takeHomeParity: true, comparableOfferPhp: 50532 }
    )

    expect(payload.userPrompt).toContain(
      "Equivalent Monthly Net (for benchmark comparison): ₱50,532/mo"
    )
  })
})

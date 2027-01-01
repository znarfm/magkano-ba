"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import type {
  PercentileStats,
  CareerRecord,
  WorkScope,
  MacroIndustry,
} from "@/lib/types"
import { calculateNetArbitrage, computeCompensationView } from "@/lib/economics"
import { computePercentileRank } from "@/lib/analytics"
import {
  buildGroundedAuditPrompt,
  FALLBACK_GEMINI_MODELS,
  GEMINI_MODEL,
  listGeminiTextModels,
  readAttachmentFile,
  sendAuditorChatTurn,
  type AuditAttachment,
  type AuditChatMessage,
  type AuditTokenUsage,
  type GeminiModelOption,
} from "@/lib/auditor"
import { AuditProfileSchema } from "@/lib/types"
import { useLocalStorage } from "@/hooks/use-local-storage"
import { formatPhp } from "@/lib/utils"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
} from "@/components/ui/message"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace"
import { Progress } from "@/components/ui/progress"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { MarkdownMessage } from "@/components/auditor/markdown-message"
import {
  IconSparkles,
  IconKey,
  IconAlertTriangle,
  IconPaperclip,
  IconSend2,
  IconX,
  IconFileTypePdf,
  IconPhoto,
  IconRefresh,
  IconRobot,
  IconUser,
  IconCopy,
  IconCheck,
  IconChevronDown,
  IconBrain,
} from "@tabler/icons-react"

interface OfferAuditorProps {
  currentStats: PercentileStats
  salaryValues?: number[]
  currentQuotes: CareerRecord[]
  activeIndustry: MacroIndustry | "ALL"
  cpiAdjusted?: boolean
  takeHomeParity?: boolean
}

const STARTER_PROMPTS = [
  "Run a full offer benchmark audit",
  "Draft a counter-offer negotiation script",
  "Compare PH local vs. 8% foreign remote net pay",
  "What clauses or benefits should I negotiate?",
] as const

const WORK_SCOPES: { value: WorkScope; label: string }[] = [
  { value: "PH_LOCAL", label: "PH Local Corporate" },
  { value: "FOREIGN_REMOTE", label: "Foreign Remote Contractor" },
  { value: "OVERSEAS_OFW", label: "Overseas (OFW)" },
]

const ACCEPTED_FILE_TYPES =
  ".pdf,application/pdf,image/png,image/jpeg,image/webp"

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatCompactTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}k`
  return String(tokens)
}

function createMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

type ModelListState =
  | { status: "idle" }
  | { status: "ready"; key: string; models: GeminiModelOption[] }
  | { status: "error"; key: string }

type AuditorTurnState =
  | { status: "idle" }
  | { status: "submitting"; kind: "audit" | "reply" }
  | { status: "error"; scope: "form" | "chat"; message: string }

export function OfferAuditor({
  currentStats,
  salaryValues = [],
  currentQuotes,
  activeIndustry,
  cpiAdjusted = true,
  takeHomeParity = false,
}: OfferAuditorProps) {
  const [apiKey, setApiKey] = useLocalStorage<string>(
    "ph_career_gemini_key",
    ""
  )
  const [selectedModel, setSelectedModel] = useLocalStorage<string>(
    "ph_career_gemini_model",
    GEMINI_MODEL
  )
  const [modelState, setModelState] = useState<ModelListState>({
    status: "idle",
  })
  const [role, setRole] = useState<string>("Software Engineer")
  const [yoe, setYoe] = useState<number>(2)
  const [monthlyOffer, setMonthlyOffer] = useState<number>(50000)
  const [workScope, setWorkScope] = useState<WorkScope>("PH_LOCAL")
  const [school, setSchool] = useState<string>("UP Diliman")

  const [messages, setMessages] = useLocalStorage<AuditChatMessage[]>(
    "ph_career_auditor_messages",
    []
  )
  const [systemPrompt, setSystemPrompt] = useLocalStorage<string | null>(
    "ph_career_auditor_system_prompt",
    null
  )
  const [replyInput, setReplyInput] = useState<string>("")
  const [pendingAttachment, setPendingAttachment] =
    useState<AuditAttachment | null>(null)
  const [turnState, setTurnState] = useState<AuditorTurnState>({
    status: "idle",
  })
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [tokenUsage, setTokenUsage] = useLocalStorage<AuditTokenUsage | null>(
    "ph_career_auditor_token_usage",
    null
  )
  const turnRequestIdRef = useRef(0)

  const loading = turnState.status === "submitting"
  const formError =
    turnState.status === "error" && turnState.scope === "form"
      ? turnState.message
      : null
  const chatError =
    turnState.status === "error" && turnState.scope === "chat"
      ? turnState.message
      : null

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev))
      }, 2000)
    } catch {
      setTurnState({
        status: "error",
        scope: "chat",
        message: "Could not copy to clipboard.",
      })
    }
  }

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const trimmedApiKey = apiKey.trim()
  const hasSavedKey = Boolean(trimmedApiKey)

  useEffect(() => {
    if (!trimmedApiKey) return
    let cancelled = false
    listGeminiTextModels(trimmedApiKey)
      .then((models) => {
        if (!cancelled) {
          setModelState({ status: "ready", key: trimmedApiKey, models })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setModelState({ status: "error", key: trimmedApiKey })
        }
      })
    return () => {
      cancelled = true
    }
  }, [trimmedApiKey])

  const modelsLoading =
    hasSavedKey &&
    (modelState.status === "idle" || modelState.key !== trimmedApiKey)
  const availableModels =
    hasSavedKey &&
    modelState.status === "ready" &&
    modelState.key === trimmedApiKey &&
    modelState.models.length > 0
      ? modelState.models
      : FALLBACK_GEMINI_MODELS

  const activeModelOption = availableModels.find((m) => m.id === selectedModel)
  const activeModelLabel = activeModelOption?.label ?? selectedModel
  const contextWindow = activeModelOption?.inputTokenLimit ?? 1_048_576
  const usedTokens = tokenUsage?.totalTokens ?? 0
  const contextPercent = Math.min(100, (usedTokens / contextWindow) * 100)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setTurnState({ status: "idle" })
    try {
      const attachment = await readAttachmentFile(file)
      setPendingAttachment(attachment)
    } catch (err: unknown) {
      setTurnState({
        status: "error",
        scope: "chat",
        message:
          err instanceof Error ? err.message : "Unable to read uploaded file.",
      })
    }
  }

  const buildCurrentPayload = () => {
    const profileResult = AuditProfileSchema.safeParse({
      role,
      yoe,
      monthlyOfferPhp: monthlyOffer,
      workScope,
      school,
      macroIndustry: activeIndustry,
    })
    if (!profileResult.success) {
      throw new Error(
        profileResult.error.issues[0]?.message ?? "Invalid offer profile."
      )
    }

    const arbitrage = calculateNetArbitrage(monthlyOffer)
    return buildGroundedAuditPrompt(
      profileResult.data,
      currentStats,
      arbitrage,
      currentQuotes,
      { cpiAdjusted, takeHomeParity, comparableOfferPhp: comparableOffer }
    )
  }

  const handleRunAudit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (turnState.status === "submitting") return

    if (!apiKey.trim()) {
      setTurnState({
        status: "error",
        scope: "form",
        message:
          "Open the Gemini Key menu in the top-right corner of this panel to add your API key (stored locally in your browser).",
      })
      return
    }

    const requestId = ++turnRequestIdRef.current
    const previousMessages = messages
    const previousSystemPrompt = systemPrompt
    const previousAttachment = pendingAttachment
    try {
      setTurnState({ status: "submitting", kind: "audit" })
      const payload = buildCurrentPayload()
      const attachment = pendingAttachment
      const userPrompt = attachment
        ? `${payload.userPrompt}\n\nAn offer/career document ("${attachment.name}") is attached. Verify it is a career/compensation document first; if valid, cross-check its compensation, benefits, and clauses against the benchmarks above.`
        : payload.userPrompt

      const displaySummary = `Audit ${role} (${yoe} YOE, ${formatPhp(monthlyOffer)}/mo, ${
        WORK_SCOPES.find((w) => w.value === workScope)?.label ?? workScope
      })${attachment ? ` with ${attachment.name}` : ""}`

      const userMsg: AuditChatMessage = {
        id: createMessageId(),
        role: "user",
        text: userPrompt,
        displayText: displaySummary,
        attachment: attachment
          ? {
              name: attachment.name,
              mimeType: attachment.mimeType,
              sizeBytes: attachment.sizeBytes,
            }
          : undefined,
      }

      setSystemPrompt(payload.systemPrompt)
      setMessages([userMsg])
      setPendingAttachment(null)

      const result = await sendAuditorChatTurn({
        apiKey: apiKey.trim(),
        systemPrompt: payload.systemPrompt,
        history: [],
        userMessage: userPrompt,
        attachment,
        model: selectedModel,
      })

      if (requestId !== turnRequestIdRef.current) return
      if (result.usage) setTokenUsage(result.usage)
      setMessages([
        userMsg,
        {
          id: createMessageId(),
          role: "model",
          text: result.text.replace(/[—–]/g, "-"),
          thoughts: result.thoughts?.replace(/[—–]/g, "-"),
          durationMs: result.durationMs,
        },
      ])
      setTurnState({ status: "idle" })
    } catch (err: unknown) {
      if (requestId !== turnRequestIdRef.current) return
      setMessages(previousMessages)
      setSystemPrompt(previousSystemPrompt)
      setPendingAttachment(previousAttachment)
      setTurnState({
        status: "error",
        scope: "form",
        message:
          err instanceof Error
            ? err.message
            : "Audit failed. Check your API key and network.",
      })
    }
  }

  const handleSendReply = async (
    e?: React.FormEvent,
    overridePrompt?: string
  ) => {
    e?.preventDefault()
    if (turnState.status === "submitting") return

    const trimmed = (overridePrompt ?? replyInput).trim()
    if (!trimmed && !pendingAttachment) return

    if (!apiKey.trim()) {
      setTurnState({
        status: "error",
        scope: "chat",
        message:
          "Open the Gemini Key menu in the top-right corner of this panel to add your API key (stored locally in your browser).",
      })
      return
    }

    const requestId = ++turnRequestIdRef.current
    const previousMessages = messages
    const previousSystemPrompt = systemPrompt
    const previousReplyInput = overridePrompt ? trimmed : replyInput
    const previousAttachment = pendingAttachment
    try {
      setTurnState({ status: "submitting", kind: "reply" })
      let activeSystemPrompt = systemPrompt
      const baseHistory = messages

      // If user starts chatting directly without running the form first, seed grounded context.
      if (!activeSystemPrompt) {
        const payload = buildCurrentPayload()
        activeSystemPrompt = payload.systemPrompt
        setSystemPrompt(activeSystemPrompt)
        if (baseHistory.length === 0) {
          const contextPrefix = `${payload.userPrompt}\n\nUSER FOLLOW-UP QUESTION:\n${
            trimmed || "Please review the attached offer document."
          }`
          const attachment = pendingAttachment
          const userMsg: AuditChatMessage = {
            id: createMessageId(),
            role: "user",
            text: contextPrefix,
            displayText:
              trimmed || `Uploaded ${attachment?.name ?? "document"}`,
            attachment: attachment
              ? {
                  name: attachment.name,
                  mimeType: attachment.mimeType,
                  sizeBytes: attachment.sizeBytes,
                }
              : undefined,
          }

          setMessages([userMsg])
          setReplyInput("")
          setPendingAttachment(null)

          const result = await sendAuditorChatTurn({
            apiKey: apiKey.trim(),
            systemPrompt: activeSystemPrompt,
            history: [],
            userMessage: contextPrefix,
            attachment,
            model: selectedModel,
          })

          if (requestId !== turnRequestIdRef.current) return
          if (result.usage) setTokenUsage(result.usage)
          setMessages([
            userMsg,
            {
              id: createMessageId(),
              role: "model",
              text: result.text.replace(/[—–]/g, "-"),
              thoughts: result.thoughts?.replace(/[—–]/g, "-"),
              durationMs: result.durationMs,
            },
          ])
          setTurnState({ status: "idle" })
          return
        }
      }

      const attachment = pendingAttachment
      const outgoingText =
        trimmed ||
        `Please review the attached document ("${attachment?.name ?? "file"}") against my offer benchmarks.`

      const userMsg: AuditChatMessage = {
        id: createMessageId(),
        role: "user",
        text: outgoingText,
        attachment: attachment
          ? {
              name: attachment.name,
              mimeType: attachment.mimeType,
              sizeBytes: attachment.sizeBytes,
            }
          : undefined,
      }

      const nextHistory = [...baseHistory, userMsg]
      setMessages(nextHistory)
      setReplyInput("")
      setPendingAttachment(null)

      const result = await sendAuditorChatTurn({
        apiKey: apiKey.trim(),
        systemPrompt: activeSystemPrompt,
        history: baseHistory,
        userMessage: outgoingText,
        attachment,
        model: selectedModel,
      })

      if (requestId !== turnRequestIdRef.current) return
      if (result.usage) setTokenUsage(result.usage)
      setMessages([
        ...nextHistory,
        {
          id: createMessageId(),
          role: "model",
          text: result.text.replace(/[—–]/g, "-"),
          thoughts: result.thoughts?.replace(/[—–]/g, "-"),
          durationMs: result.durationMs,
        },
      ])
      setTurnState({ status: "idle" })
    } catch (err: unknown) {
      if (requestId !== turnRequestIdRef.current) return
      setMessages(previousMessages)
      setSystemPrompt(previousSystemPrompt)
      setReplyInput(previousReplyInput)
      setPendingAttachment(previousAttachment)
      setTurnState({
        status: "error",
        scope: "chat",
        message:
          err instanceof Error
            ? err.message
            : "Reply failed. Check your API key and network.",
      })
    }
  }

  const handleResetChat = () => {
    turnRequestIdRef.current += 1
    setMessages([])
    setSystemPrompt(null)
    setReplyInput("")
    setPendingAttachment(null)
    setTokenUsage(null)
    setTurnState({ status: "idle" })
  }

  const instantArbitrage = useMemo(
    () => calculateNetArbitrage(monthlyOffer),
    [monthlyOffer]
  )
  const { comparableOffer, percentileRank } = useMemo(() => {
    const comparable = computeCompensationView(
      {
        cohortYear: 2026,
        workScope,
        nominalMonthlyGrossPhp: {
          min: monthlyOffer,
          median: monthlyOffer,
          max: monthlyOffer,
        },
        benefits: {
          guaranteedMonths: workScope === "FOREIGN_REMOTE" ? 12 : 13,
          monthlyAllowancePhp: 0,
          hmoCoveragePhp: null,
          vacationLeaveDays: null,
          rawBenefitsSummary: null,
        },
      },
      { cpiAdjusted: false, takeHomeParity }
    )
    return {
      comparableOffer: comparable,
      percentileRank: computePercentileRank(salaryValues, comparable),
    }
  }, [monthlyOffer, workScope, takeHomeParity, salaryValues])

  const getOfferTierLabel = () => {
    if (!currentStats.p50) return null
    if (comparableOffer < currentStats.p25) return "Below P25 Floor"
    if (comparableOffer <= currentStats.p75) return "Middle 50% Market Band"
    return "Top Quartile (> P75)"
  }

  const tierLabel = getOfferTierLabel()
  const lastMessage = messages[messages.length - 1]

  return (
    <Card variant="flat" className="overflow-hidden">
      <CardHeader bordered>
        <div className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CardTitle size="compact">Offer Auditor</CardTitle>
            <Badge variant="secondary" mono>
              n={currentStats.count}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetChat}
                disabled={loading}
              >
                <IconRefresh className="size-3.5" />
                <span className="text-xs">New Chat</span>
              </Button>
            )}

            {/* Compact BYOK API Key Popover */}
            <Popover modal>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    size="default"
                    aria-label={
                      hasSavedKey ? "Gemini Key Saved" : "Set Gemini Key"
                    }
                  />
                }
              >
                <IconKey
                  className={`size-3.5 ${
                    hasSavedKey ? "text-primary" : "text-muted-foreground"
                  }`}
                />
                <span className="text-xs">
                  {hasSavedKey ? "Gemini Key Saved" : "Set Gemini Key"}
                </span>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="audit-gemini-key"
                      className="text-xs font-semibold text-foreground"
                    >
                      Gemini API Key
                    </label>
                    {hasSavedKey && (
                      <button
                        type="button"
                        onClick={() => setApiKey("")}
                        className="rounded text-xs font-medium text-destructive hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        Clear key
                      </button>
                    )}
                  </div>
                  <Input
                    id="audit-gemini-key"
                    type="password"
                    size="sm"
                    mono
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="AIzaSy..."
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Stored locally in your browser. Requests go directly to
                    Gemini; no server stores your key or files.
                  </p>
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="rounded font-medium text-primary underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      Get free key from Google AI Studio
                    </a>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </CardHeader>

      <CardContent spacing="flush">
        {/* Full-Width Live Deterministic Standing Strip */}
        {currentStats.p50 > 0 && (
          <div className="grid grid-cols-2 border-b border-border sm:grid-cols-4 sm:divide-x sm:divide-border">
            <div className="bg-accent/40 px-3.5 py-3 sm:px-4">
              <span className="text-xs font-medium text-muted-foreground">
                Cohort Standing
              </span>
              <div className="mt-0.5 font-mono text-xl font-bold text-primary tabular-nums">
                P{percentileRank}
              </div>
              {tierLabel && (
                <span className="mt-0.5 block text-xs font-medium text-foreground/80">
                  {tierLabel}
                </span>
              )}
            </div>

            <div className="border-l border-border px-3.5 py-3 sm:border-l-0 sm:px-4">
              <span className="text-xs font-medium text-muted-foreground">
                Cohort Median (P50)
              </span>
              <div className="mt-0.5 font-mono text-sm font-bold text-foreground tabular-nums">
                {formatPhp(currentStats.p50)}/mo
              </div>
              <span className="mt-0.5 block font-mono text-xs text-muted-foreground tabular-nums">
                P25: {formatPhp(currentStats.p25)}
              </span>
            </div>

            <div className="border-t border-border px-3.5 py-3 sm:border-t-0 sm:px-4">
              <span className="text-xs font-medium text-muted-foreground">
                Local Net Take-Home
              </span>
              <div className="mt-0.5 font-mono text-sm font-bold text-foreground tabular-nums">
                {formatPhp(instantArbitrage.localMonthlyNetEquivalent)}/mo
              </div>
            </div>

            <div className="border-t border-l border-border px-3.5 py-3 sm:border-t-0 sm:border-l-0 sm:px-4">
              <span className="text-xs font-medium text-muted-foreground">
                Remote Break-Even
              </span>
              <div className="mt-0.5 font-mono text-sm font-bold text-foreground tabular-nums">
                {formatPhp(instantArbitrage.remoteBreakEvenMonthlyGross)}/mo
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left Column: Compact Offer Profile Sidebar */}
          <form
            onSubmit={handleRunAudit}
            className="flex flex-col justify-between gap-4 bg-muted/15 p-4 lg:col-span-4"
          >
            <div className="space-y-3.5">
              <div className="space-y-0.5">
                <h3 className="text-xs font-semibold text-foreground">
                  Offer Profile
                </h3>
                <p className="text-xs text-muted-foreground">
                  Grounds the chat in your exact cohort benchmarks.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="audit-role"
                  className="block text-xs font-medium text-foreground"
                >
                  Target Role / Job Title
                </label>
                <Input
                  id="audit-role"
                  type="text"
                  size="sm"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  maxLength={120}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="audit-yoe"
                    className="block text-xs font-medium text-foreground"
                  >
                    Experience (YOE)
                  </label>
                  <Input
                    id="audit-yoe"
                    type="number"
                    size="sm"
                    mono
                    min="0"
                    max="60"
                    step="0.5"
                    value={yoe}
                    onChange={(e) => setYoe(parseFloat(e.target.value) || 0)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="audit-offer"
                    className="block text-xs font-medium text-foreground"
                  >
                    Monthly Gross (PHP)
                  </label>
                  <Input
                    id="audit-offer"
                    type="number"
                    size="sm"
                    mono
                    min="3000"
                    max="5000000"
                    step="any"
                    value={monthlyOffer}
                    onChange={(e) =>
                      setMonthlyOffer(parseFloat(e.target.value) || 0)
                    }
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="audit-work-scope"
                  className="block text-xs font-medium text-foreground"
                >
                  Work Scope
                </label>
                <Select
                  items={WORK_SCOPES}
                  value={workScope}
                  onValueChange={(val) => val && setWorkScope(val as WorkScope)}
                >
                  <SelectTrigger
                    id="audit-work-scope"
                    textSize="xs"
                    className="w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WORK_SCOPES.map((ws) => (
                      <SelectItem key={ws.value} value={ws.value} size="xs">
                        {ws.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="audit-school"
                  className="block text-xs font-medium text-foreground"
                >
                  Alma Mater
                </label>
                <Input
                  id="audit-school"
                  type="text"
                  size="sm"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  maxLength={120}
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <Button type="submit" disabled={loading} className="w-full">
                <IconSparkles className="size-3.5" />
                <span className="text-xs font-semibold">
                  {loading ? "Auditing Offer..." : "Run Full Audit"}
                </span>
              </Button>

              <p className="text-xs leading-relaxed text-muted-foreground">
                Attach offer letters, contracts, or payslips in the chat
                (PDF/PNG/JPG/WebP, max 5 MB). Unrelated files and off-topic
                prompts are rejected.
              </p>

              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
                >
                  <IconAlertTriangle className="mt-0.5 size-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
            </div>
          </form>

          {/* Right Column: Expanded Interactive Chat Workspace */}
          <div className="flex flex-col lg:col-span-8">
            {/* Chat Thread (shadcn AI Elements) */}
            <div className="flex max-h-[640px] min-h-[380px] flex-1 flex-col sm:min-h-[460px]">
              <output aria-live="polite" className="sr-only">
                {loading
                  ? "Offer Auditor is thinking and cross-checking benchmarks."
                  : lastMessage?.role === "model"
                    ? "Offer Auditor response received."
                    : ""}
              </output>
              {messages.length === 0 && !loading ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-4 p-5 text-center">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">
                      {hasSavedKey
                        ? "Ready to audit your offer"
                        : "Add a Gemini API key to start"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Grounded in {currentStats.count.toLocaleString()} verified
                      submissions. Run a full audit, attach an offer PDF, or
                      pick a prompt below.
                    </p>
                  </div>

                  <div className="flex max-w-lg flex-wrap justify-center gap-2">
                    {STARTER_PROMPTS.map((prompt) => (
                      <Button
                        key={prompt}
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={loading}
                        onClick={() => void handleSendReply(undefined, prompt)}
                      >
                        <span className="text-xs">{prompt}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <MessageScrollerProvider>
                  <MessageScroller className="flex-1">
                    <MessageScrollerViewport
                      role="log"
                      aria-label="Audit conversation"
                    >
                      <MessageScrollerContent>
                        <div className="flex flex-col gap-6 p-4 sm:p-5">
                          {messages.map((msg, idx) => (
                            <MessageScrollerItem
                              key={msg.id}
                              scrollAnchor={idx === messages.length - 1}
                            >
                              <div className="animate-in duration-200 ease-(--ease-ledger) fade-in-0 slide-in-from-bottom-2">
                                <Message
                                  align={msg.role === "user" ? "end" : "start"}
                                >
                                <MessageAvatar className="size-7">
                                  {msg.role === "model" ? (
                                    <IconRobot className="size-3.5 text-primary" />
                                  ) : (
                                    <IconUser className="size-3.5 text-muted-foreground" />
                                  )}
                                </MessageAvatar>

                                <MessageContent>
                                  <MessageHeader>
                                    {msg.role === "model"
                                      ? "Offer Auditor"
                                      : "You"}
                                  </MessageHeader>

                                  {msg.role === "model" && msg.thoughts && (
                                    <Trace>
                                      <TraceCollapsible>
                                        <TraceCollapsibleTrigger>
                                          <TraceLine>
                                            <TraceIcon>
                                              <IconBrain />
                                            </TraceIcon>
                                            <TraceTitle>
                                              Thought process
                                            </TraceTitle>
                                            {msg.durationMs != null && (
                                              <TraceDescription>
                                                {(
                                                  msg.durationMs / 1000
                                                ).toFixed(1)}
                                                s
                                              </TraceDescription>
                                            )}
                                          </TraceLine>
                                        </TraceCollapsibleTrigger>
                                        <TraceCollapsibleContent>
                                          <MarkdownMessage
                                            content={msg.thoughts}
                                          />
                                        </TraceCollapsibleContent>
                                      </TraceCollapsible>
                                    </Trace>
                                  )}

                                  <Bubble
                                    align={
                                      msg.role === "user" ? "end" : "start"
                                    }
                                    variant={
                                      msg.role === "user" ? "default" : "ghost"
                                    }
                                  >
                                    <BubbleContent>
                                      {msg.attachment && (
                                        <div
                                          className={`mb-2 inline-flex items-center gap-1.5 rounded border px-2 py-1 text-xs ${
                                            msg.role === "user"
                                              ? "border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground"
                                              : "border-border bg-background text-foreground"
                                          }`}
                                        >
                                          {msg.attachment.mimeType ===
                                          "application/pdf" ? (
                                            <IconFileTypePdf className="size-3.5 shrink-0" />
                                          ) : (
                                            <IconPhoto className="size-3.5 shrink-0" />
                                          )}
                                          <span className="max-w-[180px] truncate font-medium">
                                            {msg.attachment.name}
                                          </span>
                                          <span className="opacity-75">
                                            (
                                            {formatBytes(
                                              msg.attachment.sizeBytes
                                            )}
                                            )
                                          </span>
                                        </div>
                                      )}

                                      {msg.role === "model" ? (
                                        <MarkdownMessage content={msg.text} />
                                      ) : (
                                        <p className="text-xs leading-relaxed whitespace-pre-wrap">
                                          {msg.displayText ?? msg.text}
                                        </p>
                                      )}
                                    </BubbleContent>
                                  </Bubble>

                                  <MessageFooter>
                                    <Tooltip>
                                      <TooltipTrigger
                                        render={
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() =>
                                              void handleCopyMessage(
                                                msg.id,
                                                msg.displayText ?? msg.text
                                              )
                                            }
                                            aria-label={
                                              copiedId === msg.id
                                                ? "Copied"
                                                : "Copy message"
                                            }
                                          />
                                        }
                                      >
                                        {copiedId === msg.id ? (
                                          <IconCheck className="size-3.5 text-primary" />
                                        ) : (
                                          <IconCopy className="size-3.5" />
                                        )}
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        {copiedId === msg.id
                                          ? "Copied"
                                          : "Copy"}
                                      </TooltipContent>
                                    </Tooltip>
                                  </MessageFooter>
                                </MessageContent>
                              </Message>
                              </div>
                            </MessageScrollerItem>
                          ))}

                          {loading && (
                            <MessageScrollerItem scrollAnchor>
                              <Message align="start">
                                <MessageAvatar className="size-7">
                                  <IconRobot className="size-3.5 text-primary" />
                                </MessageAvatar>
                                <MessageContent>
                                  <MessageHeader>Offer Auditor</MessageHeader>
                                  <Trace>
                                    <TraceLine status="running">
                                      <TraceIcon>
                                        <IconBrain />
                                      </TraceIcon>
                                      <TraceTitle>
                                        Thinking &amp; cross-checking
                                        benchmarks...
                                      </TraceTitle>
                                    </TraceLine>
                                  </Trace>
                                </MessageContent>
                              </Message>
                            </MessageScrollerItem>
                          )}
                        </div>
                      </MessageScrollerContent>
                    </MessageScrollerViewport>
                    <MessageScrollerButton />
                  </MessageScroller>
                </MessageScrollerProvider>
              )}

              {/* Hidden Shared File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_FILE_TYPES}
                onChange={handleFileChange}
                className="hidden"
                tabIndex={-1}
              />

              {/* Chat Composer (shadcn InputGroup) */}
              <form
                onSubmit={handleSendReply}
                className="border-t border-border bg-background/60 p-3"
              >
                {chatError && (
                  <div
                    role="alert"
                    className="mb-2 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive"
                  >
                    <IconAlertTriangle className="mt-0.5 size-4 shrink-0" />
                    <span>{chatError}</span>
                  </div>
                )}

                {pendingAttachment && (
                  <div className="mb-2 flex animate-in items-center justify-between gap-2 rounded-md border border-border bg-muted/50 px-2.5 py-1.5 text-xs duration-180 ease-(--ease-ledger) fade-in-0 zoom-in-95">
                    <div className="flex min-w-0 items-center gap-1.5">
                      {pendingAttachment.mimeType === "application/pdf" ? (
                        <IconFileTypePdf className="size-4 shrink-0 text-primary" />
                      ) : (
                        <IconPhoto className="size-4 shrink-0 text-primary" />
                      )}
                      <span className="truncate font-medium">
                        {pendingAttachment.name}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        ({formatBytes(pendingAttachment.sizeBytes)})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingAttachment(null)}
                      className="inline-flex size-8 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      aria-label="Remove attachment"
                    >
                      <IconX className="size-3.5" />
                    </button>
                  </div>
                )}

                <InputGroup>
                  <InputGroupTextarea
                    value={replyInput}
                    onChange={(e) => setReplyInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.shiftKey &&
                        !e.nativeEvent.isComposing
                      ) {
                        e.preventDefault()
                        void handleSendReply()
                      }
                    }}
                    aria-label="Follow-up message"
                    placeholder="Ask a follow-up (e.g., how to counter-offer, HMO clauses, tax impact)..."
                    rows={1}
                    disabled={loading}
                    className="max-h-28 min-h-9"
                  />
                  <InputGroupAddon
                    align="block-end"
                    className="justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-1">
                      <InputGroupButton
                        type="button"
                        size="xs"
                        disabled={loading}
                        onClick={() => fileInputRef.current?.click()}
                        aria-label="Attach offer letter PDF or image"
                        title="Attach offer letter (PDF, PNG, JPG, WebP)"
                      >
                        <IconPaperclip className="size-3.5" />
                        <span className="hidden sm:inline">Attach file</span>
                      </InputGroupButton>

                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <InputGroupButton
                              type="button"
                              size="xs"
                              disabled={loading}
                              aria-label="Select Gemini model"
                            />
                          }
                        >
                          <span className="max-w-[110px] truncate sm:max-w-[150px]">
                            {modelsLoading ? "Loading..." : activeModelLabel}
                          </span>
                          <IconChevronDown className="size-3 shrink-0" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="start"
                          className="max-h-64 w-64 overflow-y-auto"
                        >
                          <DropdownMenuRadioGroup
                            value={selectedModel}
                            onValueChange={(val) =>
                              val && setSelectedModel(val)
                            }
                          >
                            <DropdownMenuGroup>
                              <DropdownMenuLabel>
                                Gemini Text Models
                              </DropdownMenuLabel>
                              {availableModels.map((m) => (
                                <DropdownMenuRadioItem
                                  key={m.id}
                                  value={m.id}
                                  closeOnClick
                                >
                                  <span className="truncate">{m.label}</span>
                                </DropdownMenuRadioItem>
                              ))}
                            </DropdownMenuGroup>
                          </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Popover>
                        <PopoverTrigger
                          render={
                            <InputGroupButton
                              type="button"
                              size="xs"
                              aria-label="Context window usage"
                            />
                          }
                        >
                          <svg
                            viewBox="0 0 16 16"
                            className="size-3.5 -rotate-90"
                            aria-hidden="true"
                          >
                            <circle
                              cx="8"
                              cy="8"
                              r="6"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              className="opacity-20"
                            />
                            <circle
                              cx="8"
                              cy="8"
                              r="6"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeDasharray={37.7}
                              strokeDashoffset={
                                37.7 - (37.7 * contextPercent) / 100
                              }
                              strokeLinecap="round"
                              className="text-primary transition-all"
                            />
                          </svg>
                          <span className="font-mono text-xs tabular-nums">
                            {contextPercent < 0.1 && usedTokens > 0
                              ? "<0.1%"
                              : `${contextPercent.toFixed(1)}%`}
                          </span>
                        </PopoverTrigger>
                        <PopoverContent align="end" className="w-64">
                          <div className="space-y-3">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-medium text-foreground">
                                  Context Window
                                </span>
                                <span className="font-mono text-muted-foreground tabular-nums">
                                  {formatCompactTokens(usedTokens)} /{" "}
                                  {formatCompactTokens(contextWindow)}
                                </span>
                              </div>
                              <Progress value={contextPercent} />
                            </div>

                            <div className="space-y-1 border-t border-border pt-2 text-xs">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                  Input
                                </span>
                                <span className="font-mono tabular-nums">
                                  {(
                                    tokenUsage?.promptTokens ?? 0
                                  ).toLocaleString()}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                  Output
                                </span>
                                <span className="font-mono tabular-nums">
                                  {(
                                    tokenUsage?.candidatesTokens ?? 0
                                  ).toLocaleString()}
                                </span>
                              </div>
                              {(tokenUsage?.thoughtsTokens ?? 0) > 0 && (
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">
                                    Reasoning
                                  </span>
                                  <span className="font-mono tabular-nums">
                                    {(
                                      tokenUsage?.thoughtsTokens ?? 0
                                    ).toLocaleString()}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>

                      <InputGroupButton
                        type="submit"
                        variant="default"
                        size="icon-sm"
                        disabled={
                          loading || (!replyInput.trim() && !pendingAttachment)
                        }
                        aria-label="Send message"
                      >
                        <IconSend2 className="size-3.5" />
                      </InputGroupButton>
                    </div>
                  </InputGroupAddon>
                </InputGroup>
              </form>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

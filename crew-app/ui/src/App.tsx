import { useChatLauncher } from '@kirocrew/app-sdk'
import {
  Btn,
  Card,
  CardTitle,
  ErrorNotice,
  MarkdownRenderer,
  PageHeader,
  StatCard,
} from '@kirocrew/app-sdk/ui'
import { useEffect, useRef, useState } from 'react'

interface EnrichedRow {
  item: string
  amount: number
  date: string
  isImpulse: boolean
  tenYearCostUsd: number
  yearlyIfWeeklyUsd: number
  homeMeals: number
  budgetSharePct: number
}

interface AuditPayload {
  auditedAt: string
  sourceName: string
  monthlyBudgetUsd: number
  streakDays: number
  skippedPayments: number
  essentialsUsd: number
  impulsesUsd: number
  impulseTrueCost: {
    amountUsd: number
    tenYearCostUsd: number
    yearlyIfWeeklyUsd: number
    homeMeals: number
    budgetSharePct: number
  }
  quietness: {
    hauntIntensity: number
    ghostOpacity: number
    ambientDb: number
    tier: string
  }
  worstImpulse: EnrichedRow | null
  condemned: EnrichedRow[]
  absolved: EnrichedRow[]
  clerkSays: string
  markdownReport: string
}

interface HistoryEntry {
  auditedAt: string
  sourceName: string
  impulsesUsd: number
  essentialsUsd: number
  tenYearCostUsd: number
  tier: string
  streakDays: number
}

interface StoreResponse {
  sampleCsv: string
  cleanWeekCsv: string
  monthlyBudgetUsd: number
  streakDays: number
  latestAudit: AuditPayload
  history: HistoryEntry[]
}

const ENDPOINT_BASES = ['/apps/pennygeist-scribe/api', '/api/apps/pennygeist-scribe']

async function callBackend<T>(route: string, init?: RequestInit): Promise<T> {
  let lastErr = 'Backend unreachable'
  for (const base of ENDPOINT_BASES) {
    try {
      const res = await fetch(`${base}${route}`, {
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        ...init,
      })
      const text = await res.text()
      if (!res.ok) {
        lastErr = `HTTP ${res.status}: ${text.slice(0, 140)}`
        continue
      }
      return JSON.parse(text) as T
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err)
    }
  }
  throw new Error(lastErr)
}

export default function PennyGeistScribeApp() {
  const { openChat } = useChatLauncher()
  const fileRef = useRef<HTMLInputElement | null>(null)

  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [flashMsg, setFlashMsg] = useState<string | null>(null)
  const [runCount, setRunCount] = useState(0)

  const [csvText, setCsvText] = useState('')
  const [sampleCsv, setSampleCsv] = useState('')
  const [cleanWeekCsv, setCleanWeekCsv] = useState('')
  const [sourceName, setSourceName] = useState('sample_bank_statement.csv')
  const [budget, setBudget] = useState(600)
  const [streak, setStreak] = useState(0)
  const [audit, setAudit] = useState<AuditPayload | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])

  useEffect(() => {
    callBackend<StoreResponse>('/state')
      .then((data) => {
        setSampleCsv(data.sampleCsv || '')
        setCleanWeekCsv(data.cleanWeekCsv || '')
        setCsvText(data.sampleCsv || '')
        setBudget(data.monthlyBudgetUsd || 600)
        setStreak(data.streakDays || 0)
        setAudit(data.latestAudit)
        setHistory(data.history || [])
        setLoading(false)
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : String(e))
        setLoading(false)
      })
  }, [])

  async function runAudit(overrideCsv?: string, overrideName?: string, overrideStreak?: number) {
    setRunning(true)
    setError(null)
    try {
      const payload = {
        csvText: overrideCsv ?? csvText,
        monthlyBudgetUsd: budget,
        streakDays: overrideStreak ?? streak,
        sourceName: overrideName ?? sourceName,
      }
      const data = await callBackend<StoreResponse>('/audit', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      const a = data.latestAudit
      setAudit(a)
      setHistory(data.history || [])
      const nextCount = runCount + 1
      setRunCount(nextCount)
      setFlashMsg(
        `✓ Reckoning #${nextCount} sealed (${a.auditedAt}) — ${a.condemned.length} condemned ($${a.impulsesUsd.toFixed(2)} → $${a.impulseTrueCost.tenYearCostUsd.toFixed(2)} in 10 yrs), ${a.absolved.length} absolved ($${a.essentialsUsd.toFixed(2)}), ${a.skippedPayments} payment row skipped.`
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRunning(false)
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      setCsvText(text)
      setSourceName(file.name)
      void runAudit(text, file.name)
    }
    reader.readAsText(file)
  }

  function summonAgentChat() {
    if (!audit) return
    const prompt = [
      '$pennygeist-haunt-audit',
      '',
      `Audit my PennyGeist weekly ledger (${audit.sourceName}):`,
      `- Monthly Budget Cap: $${audit.monthlyBudgetUsd.toFixed(0)}`,
      `- Clean Streak: ${audit.streakDays} days (${audit.quietness.tier})`,
      `- Condemned Impulses: $${audit.impulsesUsd.toFixed(2)} ($${audit.impulseTrueCost.tenYearCostUsd.toFixed(2)} in 10 yrs at 8%, ${audit.impulseTrueCost.homeMeals} home meals)`,
      `- Absolved Essentials: $${audit.essentialsUsd.toFixed(2)}`,
      audit.worstImpulse ? `- Worst Impulse: ${audit.worstImpulse.item} ($${audit.worstImpulse.amount.toFixed(2)})` : '',
      '',
      "Give me The Clerk's crisp weekly reckoning, protect my essentials without shame, and suggest one concrete pre-10 PM rule for next week.",
    ]
      .filter(Boolean)
      .join('\n')

    openChat({
      message: prompt,
      memoryMode: 'persistent',
    })
  }

  return (
    <>
      <PageHeader
        title="PennyGeist Haunt Scribe"
        subtitle="Local CSV statement auditor, 10-year 8% compound cost calculator, and Sunday 8 PM reckoning bot"
        actions={
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Btn onClick={() => fileRef.current?.click()}>Upload CSV</Btn>
            <Btn primary onClick={summonAgentChat} disabled={!audit}>
              Open Ledger in Crew Chat
            </Btn>
          </div>
        }
      />

      <input
        ref={fileRef}
        type="file"
        accept=".csv,.tsv,.txt"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div className="px-6 pb-10 overflow-y-auto flex-1 min-h-0">
        {error && <ErrorNotice title="Ledger Error" message={error} onDismiss={() => setError(null)} />}

        {flashMsg && (
          <div
            style={{
              marginBottom: '14px',
              padding: '10px 14px',
              borderRadius: '8px',
              border: '1px solid rgba(34,197,94,0.45)',
              background: 'rgba(34,197,94,0.10)',
              fontSize: '13px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span>{flashMsg}</span>
            <Btn onClick={() => setFlashMsg(null)}>Dismiss</Btn>
          </div>
        )}

        {loading || !audit ? (
          <Card>
            <CardTitle>Summoning The Clerk…</CardTitle>
            <p className="text-sm text-muted">Opening local ledger and verifying compound math…</p>
          </Card>
        ) : (
          <>
            <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(185px,1fr))] mb-6">
              <StatCard
                label="I. Condemned Impulses"
                value={`$${audit.impulsesUsd.toFixed(2)}`}
                accent
              />
              <StatCard
                label="10-Yr True Cost (8%)"
                value={`$${audit.impulseTrueCost.tenYearCostUsd.toFixed(2)}`}
              />
              <StatCard
                label="II. Absolved Essentials"
                value={`$${audit.essentialsUsd.toFixed(2)}`}
              />
              <StatCard
                label="Haunt Tier & Opacity"
                value={`${audit.quietness.tier.replace(/_/g, ' ')} (${Math.round(audit.quietness.ghostOpacity * 100)}%)`}
              />
            </div>

            <div className="grid gap-4 grid-cols-1 lg:grid-cols-2 mb-6">
              <Card>
                <CardTitle>Statement Input & Quietness Controls</CardTitle>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '10px', marginBottom: '12px' }}>
                  <label style={{ fontSize: '12px' }}>
                    <span style={{ display: 'block', marginBottom: '4px', opacity: 0.8 }}>
                      Monthly Budget Cap (USD) — No Income Asked
                    </span>
                    <input
                      type="number"
                      min={50}
                      step={25}
                      value={budget}
                      onChange={(e) => setBudget(Math.max(50, Number(e.target.value) || 600))}
                      style={{
                        width: '100%',
                        padding: '7px 10px',
                        borderRadius: '6px',
                        border: '1px solid var(--border, rgba(128,128,128,0.3))',
                        background: 'transparent',
                        color: 'inherit',
                      }}
                    />
                  </label>

                  <label style={{ fontSize: '12px' }}>
                    <span style={{ display: 'block', marginBottom: '4px', opacity: 0.8 }}>
                      Clean Streak: <strong>{streak} days</strong> (Day 9+ = Zen Silence)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={14}
                      value={streak}
                      onChange={(e) => {
                        const next = Number(e.target.value)
                        setStreak(next)
                        void runAudit(undefined, undefined, next)
                      }}
                      style={{ width: '100%', marginTop: '8px' }}
                    />
                  </label>
                </div>

                <textarea
                  rows={7}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder="Description,Amount,Date"
                  style={{
                    width: '100%',
                    fontFamily: 'var(--mono, monospace)',
                    fontSize: '12px',
                    padding: '10px',
                    borderRadius: '6px',
                    border: '1px solid var(--border, rgba(128,128,128,0.3))',
                    background: 'transparent',
                    color: 'inherit',
                    marginBottom: '10px',
                  }}
                />

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <Btn primary onClick={() => void runAudit()} disabled={running}>
                    {running ? 'Auditing…' : 'Summon Weekly Reckoning'}
                  </Btn>
                  <Btn
                    onClick={() => {
                      setCsvText(sampleCsv)
                      setSourceName('sample_bank_statement.csv')
                      setStreak(0)
                      void runAudit(sampleCsv, 'sample_bank_statement.csv', 0)
                    }}
                  >
                    Late-Night Binge CSV
                  </Btn>
                  <Btn
                    onClick={() => {
                      setCsvText(cleanWeekCsv)
                      setSourceName('clean_essential_week.csv')
                      setStreak(9)
                      void runAudit(cleanWeekCsv, 'clean_essential_week.csv', 9)
                    }}
                  >
                    Clean Essential Week CSV
                  </Btn>
                </div>
                <p style={{ fontSize: '12px', opacity: 0.7, marginTop: '10px' }}>
                  Scheduled Cron: <code>0 20 * * SUN</code> (<code>pennygeist-sunday-reckoning</code>)
                </p>
              </Card>

              <Card>
                <CardTitle>The Clerk’s Two-Block Verdict</CardTitle>
                <div style={{ marginTop: '10px', fontSize: '13px' }}>
                  <MarkdownRenderer content={audit.markdownReport} />
                </div>
              </Card>
            </div>

            <Card>
              <CardTitle>Saved Reckoning History ({history.length})</CardTitle>
              <div style={{ marginTop: '10px', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border, rgba(128,128,128,0.25))' }}>
                      <th style={{ padding: '6px 8px' }}>Audited (UTC)</th>
                      <th style={{ padding: '6px 8px' }}>Statement</th>
                      <th style={{ padding: '6px 8px' }}>Condemned</th>
                      <th style={{ padding: '6px 8px' }}>10-Yr @ 8%</th>
                      <th style={{ padding: '6px 8px' }}>Absolved</th>
                      <th style={{ padding: '6px 8px' }}>Streak</th>
                      <th style={{ padding: '6px 8px' }}>Haunt Tier</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border, rgba(128,128,128,0.12))' }}>
                        <td style={{ padding: '6px 8px' }}>{h.auditedAt}</td>
                        <td style={{ padding: '6px 8px' }}>{h.sourceName}</td>
                        <td style={{ padding: '6px 8px', fontWeight: 600 }}>${h.impulsesUsd.toFixed(2)}</td>
                        <td style={{ padding: '6px 8px' }}>${h.tenYearCostUsd.toFixed(2)}</td>
                        <td style={{ padding: '6px 8px' }}>${h.essentialsUsd.toFixed(2)}</td>
                        <td style={{ padding: '6px 8px' }}>{h.streakDays}d</td>
                        <td style={{ padding: '6px 8px' }}>{h.tier}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>
    </>
  )
}

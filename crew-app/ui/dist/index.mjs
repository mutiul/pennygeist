import { useChatLauncher } from "@kirocrew/app-sdk";
import {
  Btn,
  Card,
  CardTitle,
  ErrorNotice,
  MarkdownRenderer,
  PageHeader,
  StatCard,
} from "@kirocrew/app-sdk/ui";
import { Fragment, createElement as h, useEffect, useRef, useState } from "react";

const ENDPOINT_BASES = ["/apps/pennygeist-scribe/api", "/api/apps/pennygeist-scribe"];

async function callBackend(route, init) {
  let lastErr = "Backend unreachable";
  for (const base of ENDPOINT_BASES) {
    try {
      const res = await fetch(`${base}${route}`, {
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        ...init,
      });
      const text = await res.text();
      if (!res.ok) {
        lastErr = `HTTP ${res.status}: ${text.slice(0, 140)}`;
        continue;
      }
      return JSON.parse(text);
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }
  throw new Error(lastErr);
}

export default function PennyGeistScribeApp() {
  const { openChat } = useChatLauncher();
  const fileRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [flashMsg, setFlashMsg] = useState(null);
  const [runCount, setRunCount] = useState(0);

  const [csvText, setCsvText] = useState("");
  const [sampleCsv, setSampleCsv] = useState("");
  const [cleanWeekCsv, setCleanWeekCsv] = useState("");
  const [sourceName, setSourceName] = useState("sample_bank_statement.csv");
  const [budget, setBudget] = useState(600);
  const [streak, setStreak] = useState(0);
  const [audit, setAudit] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    callBackend("/state")
      .then((data) => {
        setSampleCsv(data.sampleCsv || "");
        setCleanWeekCsv(data.cleanWeekCsv || "");
        setCsvText(data.sampleCsv || "");
        setBudget(data.monthlyBudgetUsd || 600);
        setStreak(data.streakDays || 0);
        setAudit(data.latestAudit);
        setHistory(data.history || []);
        setLoading(false);
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : String(e));
        setLoading(false);
      });
  }, []);

  async function runAudit(overrideCsv, overrideName, overrideStreak) {
    setRunning(true);
    setError(null);
    try {
      const payload = {
        csvText: overrideCsv !== undefined ? overrideCsv : csvText,
        monthlyBudgetUsd: budget,
        streakDays: overrideStreak !== undefined ? overrideStreak : streak,
        sourceName: overrideName !== undefined ? overrideName : sourceName,
      };
      const data = await callBackend("/audit", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const a = data.latestAudit;
      setAudit(a);
      setHistory(data.history || []);
      const nextCount = runCount + 1;
      setRunCount(nextCount);
      setFlashMsg(
        `✓ Reckoning #${nextCount} sealed (${a.auditedAt}) — ${a.condemned.length} condemned ($${a.impulsesUsd.toFixed(2)} → $${a.impulseTrueCost.tenYearCostUsd.toFixed(2)} in 10 yrs), ${a.absolved.length} absolved ($${a.essentialsUsd.toFixed(2)}), ${a.skippedPayments} payment row skipped.`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRunning(false);
    }
  }

  function handleFileChange(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      setCsvText(text);
      setSourceName(file.name);
      void runAudit(text, file.name);
    };
    reader.readAsText(file);
  }

  function summonAgentChat() {
    if (!audit) return;
    const lines = [
      "$pennygeist-haunt-audit",
      "",
      `Audit my PennyGeist weekly ledger (${audit.sourceName}):`,
      `- Monthly Budget Cap: $${audit.monthlyBudgetUsd.toFixed(0)}`,
      `- Clean Streak: ${audit.streakDays} days (${audit.quietness.tier})`,
      `- Condemned Impulses: $${audit.impulsesUsd.toFixed(2)} ($${audit.impulseTrueCost.tenYearCostUsd.toFixed(2)} in 10 yrs at 8%, ${audit.impulseTrueCost.homeMeals} home meals)`,
      `- Absolved Essentials: $${audit.essentialsUsd.toFixed(2)}`,
    ];
    if (audit.worstImpulse) {
      lines.push(`- Worst Impulse: ${audit.worstImpulse.item} ($${audit.worstImpulse.amount.toFixed(2)})`);
    }
    lines.push(
      "",
      "Give me The Clerk's crisp weekly reckoning, protect my essentials without shame, and suggest one concrete pre-10 PM rule for next week."
    );
    openChat({
      message: lines.join("\n"),
      memoryMode: "persistent",
    });
  }

  const headerActions = h(
    "div",
    { style: { display: "flex", gap: "8px", alignItems: "center" } },
    h(Btn, { onClick: () => fileRef.current && fileRef.current.click() }, "Upload CSV"),
    h(Btn, { primary: true, onClick: summonAgentChat, disabled: !audit }, "Open Ledger in Crew Chat")
  );

  let bodyContent;
  if (loading || !audit) {
    bodyContent = h(
      Card,
      null,
      h(CardTitle, null, "Summoning The Clerk…"),
      h("p", { className: "text-sm text-muted" }, "Opening local ledger and verifying compound math…")
    );
  } else {
    const tierLabel = `${audit.quietness.tier.replace(/_/g, " ")} (${Math.round(audit.quietness.ghostOpacity * 100)}%)`;

    bodyContent = h(
      Fragment,
      null,
      h(
        "div",
        { className: "grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(185px,1fr))] mb-6" },
        h(StatCard, { label: "I. Condemned Impulses", value: `$${audit.impulsesUsd.toFixed(2)}`, accent: true }),
        h(StatCard, { label: "10-Yr True Cost (8%)", value: `$${audit.impulseTrueCost.tenYearCostUsd.toFixed(2)}` }),
        h(StatCard, { label: "II. Absolved Essentials", value: `$${audit.essentialsUsd.toFixed(2)}` }),
        h(StatCard, { label: "Haunt Tier & Opacity", value: tierLabel })
      ),
      h(
        "div",
        { className: "grid gap-4 grid-cols-1 lg:grid-cols-2 mb-6" },
        h(
          Card,
          null,
          h(CardTitle, null, "Statement Input & Quietness Controls"),
          h(
            "div",
            {
              style: {
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "12px",
                marginTop: "10px",
                marginBottom: "12px",
              },
            },
            h(
              "label",
              { style: { fontSize: "12px" } },
              h(
                "span",
                { style: { display: "block", marginBottom: "4px", opacity: 0.8 } },
                "Monthly Budget Cap (USD) — No Income Asked"
              ),
              h("input", {
                type: "number",
                min: 50,
                step: 25,
                value: budget,
                onChange: (e) => setBudget(Math.max(50, Number(e.target.value) || 600)),
                style: {
                  width: "100%",
                  padding: "7px 10px",
                  borderRadius: "6px",
                  border: "1px solid var(--border, rgba(128,128,128,0.3))",
                  background: "transparent",
                  color: "inherit",
                },
              })
            ),
            h(
              "label",
              { style: { fontSize: "12px" } },
              h(
                "span",
                { style: { display: "block", marginBottom: "4px", opacity: 0.8 } },
                "Clean Streak: ",
                h("strong", null, `${streak} days`),
                " (Day 9+ = Zen Silence)"
              ),
              h("input", {
                type: "range",
                min: 0,
                max: 14,
                value: streak,
                onChange: (e) => {
                  const next = Number(e.target.value);
                  setStreak(next);
                  void runAudit(undefined, undefined, next);
                },
                style: { width: "100%", marginTop: "8px" },
              })
            )
          ),
          h("textarea", {
            rows: 7,
            value: csvText,
            onChange: (e) => setCsvText(e.target.value),
            placeholder: "Description,Amount,Date",
            style: {
              width: "100%",
              fontFamily: "var(--mono, monospace)",
              fontSize: "12px",
              padding: "10px",
              borderRadius: "6px",
              border: "1px solid var(--border, rgba(128,128,128,0.3))",
              background: "transparent",
              color: "inherit",
              marginBottom: "10px",
            },
          }),
          h(
            "div",
            { style: { display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" } },
            h(
              Btn,
              { primary: true, onClick: () => void runAudit(), disabled: running },
              running ? "Auditing…" : "Summon Weekly Reckoning"
            ),
            h(
              Btn,
              {
                onClick: () => {
                  setCsvText(sampleCsv);
                  setSourceName("sample_bank_statement.csv");
                  setStreak(0);
                  void runAudit(sampleCsv, "sample_bank_statement.csv", 0);
                },
              },
              "Late-Night Binge CSV"
            ),
            h(
              Btn,
              {
                onClick: () => {
                  setCsvText(cleanWeekCsv);
                  setSourceName("clean_essential_week.csv");
                  setStreak(9);
                  void runAudit(cleanWeekCsv, "clean_essential_week.csv", 9);
                },
              },
              "Clean Essential Week CSV"
            )
          ),
          h(
            "p",
            { style: { fontSize: "12px", opacity: 0.7, marginTop: "10px" } },
            "Scheduled Cron: ",
            h("code", null, "0 20 * * SUN"),
            " (",
            h("code", null, "pennygeist-sunday-reckoning"),
            ")"
          )
        ),
        h(
          Card,
          null,
          h(CardTitle, null, "The Clerk’s Two-Block Verdict"),
          h(
            "div",
            { style: { marginTop: "10px", fontSize: "13px" } },
            h(MarkdownRenderer, { content: audit.markdownReport })
          )
        )
      ),
      h(
        Card,
        null,
        h(CardTitle, null, `Saved Reckoning History (${history.length})`),
        h(
          "div",
          { style: { marginTop: "10px", overflowX: "auto" } },
          h(
            "table",
            { style: { width: "100%", borderCollapse: "collapse", fontSize: "12.5px" } },
            h(
              "thead",
              null,
              h(
                "tr",
                {
                  style: {
                    textAlign: "left",
                    borderBottom: "1px solid var(--border, rgba(128,128,128,0.25))",
                  },
                },
                h("th", { style: { padding: "6px 8px" } }, "Audited (UTC)"),
                h("th", { style: { padding: "6px 8px" } }, "Statement"),
                h("th", { style: { padding: "6px 8px" } }, "Condemned"),
                h("th", { style: { padding: "6px 8px" } }, "10-Yr @ 8%"),
                h("th", { style: { padding: "6px 8px" } }, "Absolved"),
                h("th", { style: { padding: "6px 8px" } }, "Streak"),
                h("th", { style: { padding: "6px 8px" } }, "Haunt Tier")
              )
            ),
            h(
              "tbody",
              null,
              history.map((row, idx) =>
                h(
                  "tr",
                  {
                    key: idx,
                    style: { borderBottom: "1px solid var(--border, rgba(128,128,128,0.12))" },
                  },
                  h("td", { style: { padding: "6px 8px" } }, row.auditedAt),
                  h("td", { style: { padding: "6px 8px" } }, row.sourceName),
                  h("td", { style: { padding: "6px 8px", fontWeight: 600 } }, `$${row.impulsesUsd.toFixed(2)}`),
                  h("td", { style: { padding: "6px 8px" } }, `$${row.tenYearCostUsd.toFixed(2)}`),
                  h("td", { style: { padding: "6px 8px" } }, `$${row.essentialsUsd.toFixed(2)}`),
                  h("td", { style: { padding: "6px 8px" } }, `${row.streakDays}d`),
                  h("td", { style: { padding: "6px 8px" } }, row.tier)
                )
              )
            )
          )
        )
      )
    );
  }

  return h(
    Fragment,
    null,
    h(PageHeader, {
      title: "PennyGeist Haunt Scribe",
      subtitle: "Local CSV statement auditor, 10-year 8% compound cost calculator, and Sunday 8 PM reckoning bot",
      actions: headerActions,
    }),
    h("input", {
      ref: fileRef,
      type: "file",
      accept: ".csv,.tsv,.txt",
      style: { display: "none" },
      onChange: handleFileChange,
    }),
    h(
      "div",
      { className: "px-6 pb-10 overflow-y-auto flex-1 min-h-0" },
      error && h(ErrorNotice, { title: "Ledger Error", message: error, onDismiss: () => setError(null) }),
      flashMsg &&
        h(
          "div",
          {
            style: {
              marginBottom: "14px",
              padding: "10px 14px",
              borderRadius: "8px",
              border: "1px solid rgba(34,197,94,0.45)",
              background: "rgba(34,197,94,0.10)",
              fontSize: "13px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
            },
          },
          h("span", null, flashMsg),
          h(Btn, { onClick: () => setFlashMsg(null) }, "Dismiss")
        ),
      bodyContent
    )
  );
}

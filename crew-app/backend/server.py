#!/usr/bin/env python3
"""Backend for pennygeist-scribe — PennyGeist Haunt Scribe Kiro Crew App.

Uses the exact same statement classification rules and mathematical formulas
verified across web/app.js, mcp-pennygeist-math/server.py, and scripts/verify_all.py.
"""
from __future__ import annotations

import sys

sys.dont_write_bytecode = True

import csv
import datetime as dt
import io
import json
import math
import os
import re
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

PORT = int(os.environ.get("PORT", 9145))
APP_NAME = os.environ.get("KIROCREW_APP_NAME", "pennygeist-scribe")

ESSENTIAL_RE = re.compile(
    r"grocer|trader|whole foods|aldi|walmart|costco|kroger|safeway|rent|electric|"
    r"utility|water|internet|wifi|wi-fi|gas|bus|transit|subway|mta|bart|pharmacy|"
    r"cvs|walgreens|tuition|medical|clinic|insurance",
    re.I,
)
SKIP_RE = re.compile(
    r"payment thank you|autopay|online payment|credit card payment|transfer from",
    re.I,
)

SAMPLE_CSV = """Description,Amount,Date
"UberEats Midnight Taco Bell",29.45,2026-12-01
"Trader Joe's Weekly Groceries",62.10,2026-12-01
"TikTok Shop LED Sunset Lamp",34.99,2026-12-02
"Campus Bus Pass Monthly",25.00,2026-12-02
"Steam Winter Sale Game Bundle",44.50,2026-12-03
"Credit Card Autopay Thank You",-196.04,2026-12-03
"""

CLEAN_WEEK_CSV = """Description,Amount,Date
"Trader Joe's Weekly Groceries",68.40,2026-12-01
"Campus Bus Pass Monthly",25.00,2026-12-02
"City Electric & Water Utility",49.20,2026-12-03
"CVS Pharmacy Prescription",14.50,2026-12-04
"Credit Card Autopay Thank You",-157.10,2026-12-04
"""


def data_dir() -> Path:
    env_dir = os.environ.get("KIROCREW_APP_DATA_DIR")
    if env_dir:
        p = Path(env_dir)
    else:
        crew_home = Path(os.environ.get("KIROCREW_HOME", Path.home() / ".kiro" / "crew"))
        p = crew_home / "apps" / APP_NAME / "data"
    p.mkdir(parents=True, exist_ok=True)
    return p


def state_file() -> Path:
    return data_dir() / "audits.json"


def true_cost(amount_usd: float, monthly_budget_usd: float = 600.0) -> dict:
    amt = max(0.0, float(amount_usd))
    budget = max(1.0, float(monthly_budget_usd))
    return {
        "amountUsd": round(amt, 2),
        "tenYearCostUsd": round(amt * (1.08 ** 10), 2),
        "yearlyIfWeeklyUsd": round(amt * 52, 2),
        "homeMeals": max(1, math.floor(amt / 1.5)) if amt > 0 else 0,
        "budgetSharePct": round(amt / budget * 100),
    }


def quietness(streak_days: float, weekly_impulse_usd: float) -> dict:
    s = max(0.0, float(streak_days))
    pressure = min(1.0, max(0.0, float(weekly_impulse_usd)) / 140.0)
    haunt = max(0.0, min(1.0, (0.35 + 0.65 * pressure) * math.exp(-0.22 * s)))
    tier = (
        "ZEN_SILENCE"
        if haunt < 0.2
        else ("SULKING_WHISPER" if haunt < 0.55 else "FULL_POLTERGEIST")
    )
    return {
        "hauntIntensity": round(haunt, 4),
        "ghostOpacity": round(0.16 + 0.84 * haunt, 3),
        "ambientDb": round(-42.0 + 30.0 * haunt, 1) if haunt >= 0.05 else 0.0,
        "tier": tier,
    }


def parse_statement_text(raw_text: str) -> tuple[list[dict], int]:
    text = (raw_text or "").strip()
    if not text:
        return [], 0
    first_line = text.splitlines()[0]
    delimiter = "\t" if "\t" in first_line and "," not in first_line else ","
    reader = csv.DictReader(io.StringIO(text), delimiter=delimiter)
    rows: list[dict] = []
    skipped = 0
    for r in reader:
        low = {(k or "").strip().lower(): (v or "").strip() for k, v in r.items() if k}
        desc = next(
            (v for k, v in low.items() if re.search(r"desc|merchant|payee|name|item|memo", k)),
            "",
        )
        amt_raw = next(
            (v for k, v in low.items() if re.search(r"amount|debit|price|charge|cost", k)),
            "",
        )
        date_val = next((v for k, v in low.items() if re.search(r"date|posted|time", k)), "")
        if not desc:
            continue
        if SKIP_RE.search(desc):
            skipped += 1
            continue
        try:
            amt = abs(float(re.sub(r"[^0-9.\-]", "", amt_raw)))
        except ValueError:
            continue
        if amt <= 0:
            continue
        rows.append(
            {
                "item": desc,
                "amount": round(amt, 2),
                "date": date_val or dt.date.today().isoformat(),
                "isImpulse": not bool(ESSENTIAL_RE.search(desc)),
            }
        )
    return rows, skipped


def build_audit(
    csv_text: str,
    monthly_budget: float = 600.0,
    streak_days: int = 0,
    source_name: str = "sample_bank_statement.csv",
) -> dict:
    budget = max(1.0, float(monthly_budget))
    streak = max(0, int(streak_days))
    rows, skipped_payments = parse_statement_text(csv_text)

    condemned = []
    absolved = []
    for row in rows:
        item_cost = true_cost(row["amount"], budget)
        enriched = {**row, **item_cost}
        if row["isImpulse"]:
            condemned.append(enriched)
        else:
            absolved.append(enriched)

    condemned.sort(key=lambda r: r["amount"], reverse=True)
    absolved.sort(key=lambda r: r["amount"], reverse=True)

    imp_total = round(sum(r["amount"] for r in condemned), 2)
    ess_total = round(sum(r["amount"] for r in absolved), 2)
    total_cost = true_cost(imp_total, budget)
    quiet = quietness(streak, imp_total)
    worst = condemned[0] if condemned else None

    if not condemned:
        verdict = (
            "Not one impulse charge on the parchment. The counting-house is so still "
            "I can hear the candle-wax cool. I detest it. Well done."
        )
    elif quiet["tier"] == "FULL_POLTERGEIST":
        verdict = (
            f"You fed the crypt ${imp_total:.2f} across {len(condemned)} impulse charges — "
            f"{total_cost['budgetSharePct']}% of your ${budget:.0f} monthly cap, or "
            f"${total_cost['tenYearCostUsd']:.2f} compounded over ten years at 8%. "
            f"Chief culprit: {worst['item']} (${worst['amount']:.2f}). "
            f"Tactical order: engage the 24-hour Card Freeze before 10 PM tonight."
        )
    elif quiet["tier"] == "SULKING_WHISPER":
        verdict = (
            f"${imp_total:.2f} in impulses (${total_cost['tenYearCostUsd']:.2f} over ten years), "
            f"yet your {streak}-day clean streak is draining my voice. Hold fast until Day 9 "
            f"and the room falls completely silent."
        )
    else:
        verdict = (
            f"Streak Day {streak}: ZEN SILENCE achieved. Past impulses totaled ${imp_total:.2f}, "
            f"but you have starved the haunting into morning sunlight."
        )

    md_lines = [
        f"## Weekly Haunt Reckoning — `{source_name}`",
        "",
        f"> **The Clerk's Verdict (`{quiet['tier']}` · Ghost Opacity `{round(quiet['ghostOpacity'] * 100)}%`):** {verdict}",
        "",
        "### I. CONDEMNED TO THE CRYPT (Unnecessary / Impulse)",
    ]
    if condemned:
        md_lines.extend(
            [
                "| Date | Charge | Amount | 10-Yr @ 8% | Home Meals |",
                "|---|---|---:|---:|---:|",
            ]
        )
        for c in condemned:
            md_lines.append(
                f"| {c['date']} | {c['item']} | ${c['amount']:.2f} | ${c['tenYearCostUsd']:.2f} | {c['homeMeals']} meals |"
            )
        md_lines.append(
            f"\n**Condemned Total:** **${imp_total:.2f}** (`${total_cost['tenYearCostUsd']:.2f}` in 10 yrs · `{total_cost['budgetSharePct']}%` of `${budget:.0f}` cap)"
        )
    else:
        md_lines.append("_Zero impulse charges found. The crypt stands empty._")

    md_lines.extend(["", "### II. ABSOLVED IN PEACE (Protected Essentials)"])
    if absolved:
        md_lines.extend(["| Date | Essential Charge | Amount | Status |", "|---|---|---:|---|"])
        for a in absolved:
            md_lines.append(f"| {a['date']} | {a['item']} | ${a['amount']:.2f} | Protected (No Guilt) |")
        md_lines.append(f"\n**Absolved Total:** **${ess_total:.2f}** _(Skipped bill-payment rows: {skipped_payments})_")
    else:
        md_lines.append("_No essential rows recorded in this statement._")

    return {
        "auditedAt": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        "sourceName": source_name,
        "monthlyBudgetUsd": budget,
        "streakDays": streak,
        "skippedPayments": skipped_payments,
        "essentialsUsd": ess_total,
        "impulsesUsd": imp_total,
        "impulseTrueCost": total_cost,
        "quietness": quiet,
        "worstImpulse": worst,
        "condemned": condemned,
        "absolved": absolved,
        "clerkSays": verdict,
        "markdownReport": "\n".join(md_lines),
    }


def load_store() -> dict:
    sf = state_file()
    if sf.exists():
        try:
            return json.loads(sf.read_text(encoding="utf-8"))
        except Exception:
            pass
    initial = build_audit(SAMPLE_CSV, monthly_budget=600.0, streak_days=0, source_name="sample_bank_statement.csv")
    store = {
        "monthlyBudgetUsd": 600.0,
        "streakDays": 0,
        "latestAudit": initial,
        "history": [
            {
                "auditedAt": initial["auditedAt"],
                "sourceName": initial["sourceName"],
                "impulsesUsd": initial["impulsesUsd"],
                "essentialsUsd": initial["essentialsUsd"],
                "tenYearCostUsd": initial["impulseTrueCost"]["tenYearCostUsd"],
                "tier": initial["quietness"]["tier"],
                "streakDays": 0,
            }
        ],
    }
    save_store(store)
    return store


def save_store(store: dict) -> None:
    sf = state_file()
    tmp = sf.with_suffix(".tmp")
    tmp.write_text(json.dumps(store, indent=2), encoding="utf-8")
    tmp.replace(sf)


def normalize_route(raw_path: str) -> str:
    clean = raw_path.split("?", 1)[0].rstrip("/") or "/"
    for prefix in (
        f"/apps/{APP_NAME}/api",
        f"/api/apps/{APP_NAME}",
        "/api",
    ):
        if clean == prefix:
            return "/"
        if clean.startswith(prefix + "/"):
            return clean[len(prefix) :]
    return clean


class Handler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        if self.path.split("?", 1)[0] == "/health":
            self._json(200, {"status": "ok", "app": APP_NAME, "version": "1.0.0"})
            return
        route = normalize_route(self.path)
        if route in ("/", "/status", "/state"):
            store = load_store()
            self._json(
                200,
                {
                    "app": APP_NAME,
                    "version": "1.0.0",
                    "sampleCsv": SAMPLE_CSV,
                    "cleanWeekCsv": CLEAN_WEEK_CSV,
                    **store,
                },
            )
            return
        self._json(404, {"error": f"Unknown route: {route}"})

    def do_POST(self) -> None:
        route = normalize_route(self.path)
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
        try:
            body = json.loads(raw) if raw else {}
        except json.JSONDecodeError:
            self._json(400, {"error": "Invalid JSON payload"})
            return

        if route == "/audit":
            csv_text = str(body.get("csvText") or SAMPLE_CSV)
            budget = float(body.get("monthlyBudgetUsd") or 600.0)
            streak = int(body.get("streakDays") or 0)
            source_name = str(body.get("sourceName") or "uploaded_statement.csv")
            audit = build_audit(csv_text, monthly_budget=budget, streak_days=streak, source_name=source_name)
            store = load_store()
            store["monthlyBudgetUsd"] = budget
            store["streakDays"] = streak
            store["latestAudit"] = audit
            summary_entry = {
                "auditedAt": audit["auditedAt"],
                "sourceName": audit["sourceName"],
                "impulsesUsd": audit["impulsesUsd"],
                "essentialsUsd": audit["essentialsUsd"],
                "tenYearCostUsd": audit["impulseTrueCost"]["tenYearCostUsd"],
                "tier": audit["quietness"]["tier"],
                "streakDays": streak,
            }
            history = [summary_entry] + store.get("history", [])
            store["history"] = history[:12]
            save_store(store)
            self._json(200, {"ok": True, "sampleCsv": SAMPLE_CSV, "cleanWeekCsv": CLEAN_WEEK_CSV, **store})
            return

        self._json(404, {"error": f"Unknown POST route: {route}"})

    def _json(self, code: int, data: dict) -> None:
        payload = json.dumps(data).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, *args) -> None:
        pass


class Server(HTTPServer):
    allow_reuse_address = not sys.platform.startswith("win")


if __name__ == "__main__":
    print(f"{APP_NAME} backend listening on 127.0.0.1:{PORT}", flush=True)
    Server(("127.0.0.1", PORT), Handler).serve_forever()

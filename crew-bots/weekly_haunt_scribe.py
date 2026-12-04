#!/usr/bin/env python3
"""
Kiro Crew agent: WeeklyHauntScribe.

Reads a bank statement CSV (default: sample_bank_statement.csv), sorts each line
into useful vs. unnecessary spending with the same rules as the app, and writes a
weekly report in The Clerk's voice. All money figures come from the
pennygeist-math MCP server over JSON-RPC (stdio), the same tools Kiro uses.

Usage:
  python3 crew-bots/weekly_haunt_scribe.py [statement.csv] [--streak N] [--budget 600]
"""
import argparse
import csv
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SERVER = ROOT / "mcp-pennygeist-math" / "server.py"

ESSENTIAL = re.compile(r"grocer|trader|whole foods|aldi|walmart|costco|kroger|safeway|rent|electric|utility|water|internet|wifi|wi-fi|gas|bus|transit|subway|mta|bart|pharmacy|cvs|walgreens|tuition|medical|clinic|insurance", re.I)
SKIP = re.compile(r"payment thank you|autopay|online payment|credit card payment|transfer from", re.I)


class MCPClient:
    """Minimal MCP client for the pennygeist-math server."""

    def __init__(self) -> None:
        self.proc = subprocess.Popen([sys.executable, str(SERVER)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        self.next_id = 1
        self.request("initialize", {"protocolVersion": "2024-11-05", "capabilities": {}, "clientInfo": {"name": "WeeklyHauntScribe", "version": "2.0.0"}})
        self._send({"jsonrpc": "2.0", "method": "notifications/initialized"})

    def _send(self, msg: dict) -> None:
        self.proc.stdin.write(json.dumps(msg) + "\n")
        self.proc.stdin.flush()

    def request(self, method: str, params: dict) -> dict:
        mid = self.next_id
        self.next_id += 1
        self._send({"jsonrpc": "2.0", "id": mid, "method": method, "params": params})
        reply = json.loads(self.proc.stdout.readline())
        if "error" in reply:
            raise RuntimeError(reply["error"]["message"])
        return reply["result"]

    def call(self, tool: str, **args) -> dict:
        result = self.request("tools/call", {"name": tool, "arguments": args})
        return json.loads(result["content"][0]["text"])

    def close(self) -> None:
        self.proc.stdin.close()
        self.proc.wait(timeout=5)


def read_statement(path: Path) -> list[dict]:
    rows = []
    with path.open(newline="") as f:
        reader = csv.DictReader(f)
        for r in reader:
            low = {k.lower(): v for k, v in r.items() if k}
            desc = next((v for k, v in low.items() if re.search(r"desc|merchant|payee|name|item|memo", k)), "")
            amt_raw = next((v for k, v in low.items() if re.search(r"amount|debit|price|charge|cost", k)), "")
            try:
                amt = abs(float(re.sub(r"[^0-9.\-]", "", amt_raw or "")))
            except ValueError:
                continue
            if not desc or amt == 0 or SKIP.search(desc):
                continue
            rows.append({"item": desc, "amount": amt, "isImpulse": not ESSENTIAL.search(desc)})
    return rows


def weekly_report(rows: list[dict], streak_days: int, budget: float, mcp: MCPClient) -> dict:
    impulses = [r for r in rows if r["isImpulse"]]
    essentials = [r for r in rows if not r["isImpulse"]]
    imp_total = round(sum(r["amount"] for r in impulses), 2)
    ess_total = round(sum(r["amount"] for r in essentials), 2)
    cost = mcp.call("calculate_true_life_cost", amountUsd=imp_total, monthlyBudgetUsd=budget)
    quiet = mcp.call("compute_quietness_decay", streakDays=streak_days, weeklyImpulseUsd=imp_total)
    worst = max(impulses, key=lambda r: r["amount"]) if impulses else None

    if not impulses:
        verdict = "Not one impulse all week. The room is so quiet I can hear the dust settle. I hate it. Well done."
    elif quiet["tier"] == "FULL_POLTERGEIST":
        verdict = (f"You fed me ${imp_total:.2f} in impulses, {cost['budgetSharePct']}% of your budget. "
                   f"Left alone, that was ${cost['tenYearCostUsd']:.2f} in ten years. Worst offender: {worst['item']}. "
                   f"Next step: freeze the card before 10 PM.")
    else:
        verdict = (f"${imp_total:.2f} in impulses this week, ${cost['tenYearCostUsd']:.2f} over ten years. "
                   f"I'm getting quieter. Keep the streak going and I'll be gone by day nine.")

    return {
        "bot": "WeeklyHauntScribe",
        "essentialsUsd": ess_total,
        "impulsesUsd": imp_total,
        "impulseTrueCost": cost,
        "quietness": quiet,
        "worstImpulse": worst,
        "clerkSays": verdict,
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("statement", nargs="?", default=str(ROOT / "sample_bank_statement.csv"))
    ap.add_argument("--streak", type=int, default=0)
    ap.add_argument("--budget", type=float, default=600.0)
    a = ap.parse_args()
    mcp = MCPClient()
    try:
        report = weekly_report(read_statement(Path(a.statement)), a.streak, a.budget, mcp)
    finally:
        mcp.close()
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()

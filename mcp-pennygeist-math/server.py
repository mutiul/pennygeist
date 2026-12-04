#!/usr/bin/env python3
"""
pennygeist-math: MCP server (JSON-RPC 2.0 over stdio) for PennyGeist.

Gives Kiro (IDE, CLI, Crew) the exact formulas the app uses, so agents never
guess at money math. The same functions are imported by scripts/verify_all.py
and called by crew-bots/weekly_haunt_scribe.py.

Formulas (keep identical to web/app.js):
  10-year cost    = amount * 1.08 ** 10
  yearly if weekly = amount * 52
  home meals      = max(1, floor(amount / 1.5))
  haunt           = clamp((0.35 + 0.65 * min(1, impulses / 140)) * e^(-0.22 * streak), 0, 1)
  ghost opacity   = 0.16 + 0.84 * haunt
"""
import json
import math
import sys

TOOLS = [
    {
        "name": "calculate_true_life_cost",
        "description": "True cost of an impulse purchase: 10-year cost at 8%, yearly cost if repeated weekly, home-cooked meal equivalents, and share of the monthly budget. Never asks for income.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "amountUsd": {"type": "number", "description": "Purchase amount in USD"},
                "monthlyBudgetUsd": {"type": "number", "description": "Optional monthly budget cap (default 600)"},
            },
            "required": ["amountUsd"],
        },
    },
    {
        "name": "compute_quietness_decay",
        "description": "Haunt intensity (0 = silent, 1 = full poltergeist), ghost opacity, and tier from the clean streak and recent impulse spending. Never increases as the streak grows.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "streakDays": {"type": "number"},
                "weeklyImpulseUsd": {"type": "number"},
            },
            "required": ["streakDays", "weeklyImpulseUsd"],
        },
    },
]


def true_cost(amount_usd: float, monthly_budget_usd: float = 600.0) -> dict:
    amt = max(0.0, float(amount_usd))
    budget = max(1.0, float(monthly_budget_usd))
    return {
        "amountUsd": round(amt, 2),
        "tenYearCostUsd": round(amt * (1.08 ** 10), 2),
        "yearlyIfWeeklyUsd": round(amt * 52, 2),
        "homeMeals": max(1, math.floor(amt / 1.5)),
        "budgetSharePct": round(amt / budget * 100),
    }


def quietness(streak_days: float, weekly_impulse_usd: float) -> dict:
    s = max(0.0, float(streak_days))
    pressure = min(1.0, max(0.0, float(weekly_impulse_usd)) / 140.0)
    haunt = max(0.0, min(1.0, (0.35 + 0.65 * pressure) * math.exp(-0.22 * s)))
    tier = "ZEN_SILENCE" if haunt < 0.2 else ("SULKING_WHISPER" if haunt < 0.55 else "FULL_POLTERGEIST")
    return {"hauntIntensity": round(haunt, 4), "ghostOpacity": round(0.16 + 0.84 * haunt, 3), "tier": tier}


def handle(msg: dict):
    method = msg.get("method")
    mid = msg.get("id")
    if method == "initialize":
        return {
            "jsonrpc": "2.0", "id": mid,
            "result": {
                "protocolVersion": "2024-11-05",
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "pennygeist-math", "version": "2.0.0"},
            },
        }
    if method == "ping":
        return {"jsonrpc": "2.0", "id": mid, "result": {}}
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": mid, "result": {"tools": TOOLS}}
    if method == "tools/call":
        params = msg.get("params", {})
        args = params.get("arguments", {})
        name = params.get("name")
        if name == "calculate_true_life_cost":
            out = true_cost(args.get("amountUsd", 0), args.get("monthlyBudgetUsd", 600))
        elif name == "compute_quietness_decay":
            out = quietness(args.get("streakDays", 0), args.get("weeklyImpulseUsd", 0))
        else:
            return {"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"Unknown tool: {name}"}}
        return {"jsonrpc": "2.0", "id": mid, "result": {"content": [{"type": "text", "text": json.dumps(out)}]}}
    if mid is None:
        return None  # notification (e.g. notifications/initialized): no reply
    return {"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"Unknown method: {method}"}}


def main() -> None:
    for raw in sys.stdin:
        line = raw.strip()
        if not line:
            continue
        try:
            reply = handle(json.loads(line))
        except Exception as e:  # malformed input
            reply = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": str(e)}}
        if reply is not None:
            sys.stdout.write(json.dumps(reply) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    main()

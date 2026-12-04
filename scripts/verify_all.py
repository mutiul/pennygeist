#!/usr/bin/env python3
"""
PennyGeist verification suite. Run by the Kiro PostFileSave hook
(.kiro/hooks/pbt-quietness-and-secrets.json) and by hand:

  python3 scripts/verify_all.py

1. Repo checks: LICENSE, /.kiro present and not ignored, .env ignored, no leaked keys.
2. Formula sync: web/app.js uses the same formulas as the MCP server.
3. Property-based tests: 4 properties x 500 random cases = 2,000 cases.
   The math under test is imported from mcp-pennygeist-math/server.py.
"""
import importlib.util
import math
import random
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.dont_write_bytecode = True  # don't leave __pycache__ next to the MCP server

_spec = importlib.util.spec_from_file_location("pg_math", ROOT / "mcp-pennygeist-math" / "server.py")
pg = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pg)

CASES = 500


def fail(msg: str) -> None:
    print(f"\u274c {msg}")
    sys.exit(1)


# ---------- 1. Repo checks ----------
def check_repo() -> None:
    errors = []
    if not (ROOT / "LICENSE").exists():
        errors.append("missing LICENSE at repo root")
    if not (ROOT / ".kiro").is_dir():
        errors.append("missing /.kiro directory")
    gitignore = (ROOT / ".gitignore").read_text() if (ROOT / ".gitignore").exists() else ""
    for raw in gitignore.splitlines():
        line = raw.strip()
        if line and not line.startswith(("#", "!")) and (line in (".kiro", "/.kiro") or line.startswith(".kiro/")):
            errors.append(f".gitignore ignores {line} (disqualification risk)")
    if ".env" not in gitignore:
        errors.append(".gitignore must ignore .env files")

    secret_patterns = [re.compile(p) for p in (r"AKIA[0-9A-Z]{16}", r"sk-[a-zA-Z0-9]{24,}", r"sk_live_[0-9a-zA-Z]{24,}", r"ghp_[a-zA-Z0-9]{30,}")]
    for p in ROOT.rglob("*"):
        if any(part in p.parts for part in ("node_modules", "dist", ".git")):
            continue
        if p.is_file() and p.suffix in {".py", ".html", ".js", ".css", ".json", ".md"}:
            txt = p.read_text(errors="ignore")
            if any(rx.search(txt) for rx in secret_patterns):
                errors.append(f"possible secret in {p.relative_to(ROOT)}")
    if errors:
        fail("Repo checks failed:\n" + "\n".join(f"  - {e}" for e in errors))
    print("\u2705 [1/3] Repo checks passed (LICENSE, /.kiro tracked, .env ignored, 0 leaked keys)")


# ---------- 2. Formula sync ----------
def check_formula_sync() -> None:
    app = (ROOT / "web" / "app.js").read_text()
    required = {
        "10-year cost": "amount * Math.pow(1.08, 10)",
        "yearly if weekly": "amount * 52",
        "home meals": "Math.max(1, Math.floor(amount / 1.5))",
        "impulse pressure": "/ 140",
        "haunt base": "(0.35 + 0.65 * pressure)",
        "haunt decay": "Math.exp(-0.22 * Math.max(0, streak))",
        "ghost opacity": "(0.16 + 0.84 * hauntIntensity)",
    }
    missing = [name for name, snippet in required.items() if snippet not in app]
    if missing:
        fail("web/app.js no longer matches the MCP server formulas: " + ", ".join(missing))

    crew_srv_path = ROOT / "crew-app" / "backend" / "server.py"
    if not crew_srv_path.exists():
        fail("missing crew-app/backend/server.py")
    cspec = importlib.util.spec_from_file_location("crew_srv", crew_srv_path)
    crew_srv = importlib.util.module_from_spec(cspec)
    cspec.loader.exec_module(crew_srv)
    for sample_amt in (12.50, 29.45, 108.94):
        if crew_srv.true_cost(sample_amt, 600.0) != pg.true_cost(sample_amt, 600.0):
            fail("crew-app/backend/server.py true_cost drifted from mcp-pennygeist-math/server.py")
    for s_days in (0, 4, 9):
        cq = crew_srv.quietness(s_days, 108.94)
        mq = pg.quietness(s_days, 108.94)
        if (cq["hauntIntensity"], cq["ghostOpacity"], cq["tier"]) != (mq["hauntIntensity"], mq["ghostOpacity"], mq["tier"]):
            fail("crew-app/backend/server.py quietness drifted from mcp-pennygeist-math/server.py")

    print("\u2705 [2/3] Formula sync passed (web/app.js + crew-app/backend/server.py match mcp-pennygeist-math/server.py)")


# ---------- 3. Property-based tests ----------
def budget_summary(budget: float, txs: list[dict]) -> dict:
    ess = sum(round(t["amount"] * 100) for t in txs if not t["isImpulse"])
    imp = sum(round(t["amount"] * 100) for t in txs if t["isImpulse"])
    left = round(budget * 100) - (ess + imp)
    return {"essentials": ess / 100, "impulses": imp / 100, "safeLeft": left / 100}


def record(state: dict, amount: float, is_impulse: bool, now: int) -> dict:
    """Mirror of recordTransaction in web/app.js."""
    nxt = dict(state)
    if is_impulse and now < state["frozen_until"]:
        nxt["declined"] = True
        return nxt
    nxt["declined"] = False
    if is_impulse:
        nxt["impulses"] = round(state["impulses"] + amount, 2)
        nxt["streak"] = 0
    else:
        nxt["essentials"] = round(state["essentials"] + amount, 2)
    return nxt


def run_properties() -> None:
    rng = random.Random(20261204)
    counts = []

    # Silence never gets louder
    for _ in range(CASES):
        s1 = rng.randint(0, 30)
        s2 = s1 + rng.randint(1, 20)
        spend = rng.uniform(0, 600)
        q1, q2 = pg.quietness(s1, spend), pg.quietness(s2, spend)
        assert q2["hauntIntensity"] <= q1["hauntIntensity"], (s1, s2, spend)
        assert 0.16 <= q1["ghostOpacity"] <= 1.0 and 0.16 <= q2["ghostOpacity"] <= 1.0
    counts.append(("Silence never gets louder", CASES))

    # 10-year cost math is exact
    for _ in range(CASES):
        amt = round(rng.uniform(0.5, 2500), 2)
        c = pg.true_cost(amt, rng.uniform(100, 5000))
        assert c["tenYearCostUsd"] == round(amt * 1.08 ** 10, 2) and c["tenYearCostUsd"] > amt * 2.15
        assert c["homeMeals"] == max(1, math.floor(amt / 1.5))
        assert c["yearlyIfWeeklyUsd"] == round(amt * 52, 2)
    counts.append(("10-year cost math is exact", CASES))

    # Frozen card blocks every swipe
    for _ in range(CASES):
        now = rng.randint(1_000_000, 9_000_000)
        state = {"impulses": round(rng.uniform(0, 300), 2), "essentials": 0.0, "streak": rng.randint(0, 45),
                 "frozen_until": now + rng.randint(1, 86400)}
        after = record(state, round(rng.uniform(1, 400), 2), True, now)
        assert after["declined"] and after["streak"] == state["streak"] and after["impulses"] == state["impulses"]
    counts.append(("Frozen card blocks every swipe", CASES))

    # Budget adds up to the cent (and essentials never touch the streak or the haunt)
    for _ in range(CASES):
        budget = round(rng.uniform(100, 5000), 2)
        txs = [{"amount": round(rng.uniform(1, 150), 2), "isImpulse": rng.random() < 0.5} for _ in range(rng.randint(1, 30))]
        s = budget_summary(budget, txs)
        assert round(s["essentials"] + s["impulses"] + s["safeLeft"], 2) == budget
        streak = rng.randint(1, 30)
        state = {"impulses": round(rng.uniform(0, 150), 2), "essentials": 0.0, "streak": streak, "frozen_until": 0}
        before = pg.quietness(streak, state["impulses"])
        for _ in range(rng.randint(1, 8)):
            state = record(state, round(rng.uniform(5, 200), 2), False, 100)
        assert state["streak"] == streak and pg.quietness(state["streak"], state["impulses"]) == before
    counts.append(("Budget adds up to the cent", CASES))

    total = sum(n for _, n in counts)
    for name, n in counts:
        print(f"   \u2713 {name}: {n}/{n}")
    print(f"\u2705 [3/3] Property-based tests passed: {total:,}/{total:,} random cases")


if __name__ == "__main__":
    check_repo()
    check_formula_sync()
    run_properties()

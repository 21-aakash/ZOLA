"""AI Evaluation Runner for ZOLA Meal Parser.

Runs `meal_eval_dataset.json` against live LLM providers (Gemini / Groq / OpenRouter)
and reports accuracy, calorie/protein plausibility, JSON validity, and p50/avg latency.

Usage:
  cd apps/api
  .venv\\Scripts\\python.exe evals\\run_evals.py --provider gemini
"""

import argparse
import asyncio
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.ai_client import (  # noqa: E402
    AnalyzeMealRequest,
    UnrecognizedFoodException,
    _analyze_openai_compatible,
    analyze_with_gemini,
)


def load_root_env() -> dict[str, str]:
    env: dict[str, str] = {}
    for candidate in (
        Path(__file__).resolve().parent.parent / ".env",
        Path(r"C:\Desktop\new-workspace\.env"),
    ):
        if candidate.exists():
            for line in candidate.read_text(encoding="utf-8").splitlines():
                s = line.strip()
                if s and not s.startswith("#") and "=" in s:
                    k, v = s.split("=", 1)
                    env.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    return env


async def eval_case(case: dict, provider: str, env: dict[str, str]) -> dict:
    req = AnalyzeMealRequest(input_type=case["input_type"], text=case["text"])
    t0 = time.perf_counter()
    recognized = True
    error_detail = None
    res = None

    try:
        if provider == "gemini":
            res = await analyze_with_gemini(req, env["GEMINI_API_KEY"], "gemini-3.5-flash-lite")
        elif provider == "groq":
            res = await _analyze_openai_compatible(
                req,
                "https://api.groq.com/openai/v1/chat/completions",
                env["GROQ_API_KEY"],
                "openai/gpt-oss-120b",
            )
        elif provider == "openrouter":
            res = await _analyze_openai_compatible(
                req,
                "https://openrouter.ai/api/v1/chat/completions",
                env["OPENROUTER_API_KEY"],
                "nvidia/nemotron-3.5-super-vl:free",
            )
    except UnrecognizedFoodException:
        recognized = False
    except Exception as exc:
        recognized = False
        error_detail = str(exc)

    elapsed_ms = round((time.perf_counter() - t0) * 1000)

    if error_detail:
        return {"id": case["id"], "pass": False, "ms": elapsed_ms, "reason": error_detail}

    if recognized != case["expect_recognized"]:
        return {
            "id": case["id"],
            "pass": False,
            "ms": elapsed_ms,
            "reason": f"expected recognized={case['expect_recognized']}, got {recognized}",
        }

    if not recognized:
        return {"id": case["id"], "pass": True, "ms": elapsed_ms, "reason": "correctly rejected"}

    assert res is not None
    cal_lo, cal_hi = case["calorie_range"]
    ok_items = len(res.items) >= case["min_items"]
    ok_cal = cal_lo <= res.totals.calories <= cal_hi
    ok_prot = res.totals.protein_g >= case["min_protein_g"]
    passed = ok_items and ok_cal and ok_prot
    return {
        "id": case["id"],
        "pass": passed,
        "ms": elapsed_ms,
        "calories": res.totals.calories,
        "protein_g": res.totals.protein_g,
        "items": len(res.items),
        "reason": "ok" if passed else f"bounds check failed (cal={res.totals.calories}, prot={res.totals.protein_g}, items={len(res.items)})",
    }


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--provider", choices=["gemini", "groq", "openrouter"], default="gemini")
    args = parser.parse_args()

    env = load_root_env()
    dataset = json.loads(
        (Path(__file__).resolve().parent / "meal_eval_dataset.json").read_text(encoding="utf-8")
    )

    print(f"Running {len(dataset)} eval cases on provider={args.provider}...")
    results = []
    for case in dataset:
        r = await eval_case(case, args.provider, env)
        results.append(r)
        status = "PASS" if r["pass"] else "FAIL"
        print(f"  [{status}] {r['id']} ({r['ms']}ms) - {r['reason']}")

    passed = sum(1 for r in results if r["pass"])
    avg_ms = round(sum(r["ms"] for r in results) / len(results))
    print(f"\nScore: {passed}/{len(results)} passed | Avg latency: {avg_ms}ms")


if __name__ == "__main__":
    asyncio.run(main())

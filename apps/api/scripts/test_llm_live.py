"""Quick CLI smoke test for live Gemini meal analysis.

Usage:
  cd apps/api
  set GEMINI_API_KEY=your-key
  .venv\\Scripts\\python.exe scripts/test_llm_live.py "2 boiled eggs and 2 toast"
"""

import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.ai_client import AnalyzeMealRequest, analyze_with_gemini  # noqa: E402
from app.config import get_settings  # noqa: E402


async def main() -> None:
    text = " ".join(sys.argv[1:]).strip() or "paneer bhurji, 3 phulka and cucumber salad"
    api_key = os.getenv("GEMINI_API_KEY") or get_settings().gemini_api_key
    if not api_key:
        print("ERROR: Set GEMINI_API_KEY in environment or apps/api/.env first.")
        sys.exit(1)

    print(f"Testing Gemini with: {text!r}")
    res = await analyze_with_gemini(AnalyzeMealRequest(input_type="text", text=text), api_key)
    print(res.model_dump_json(indent=2))


if __name__ == "__main__":
    asyncio.run(main())

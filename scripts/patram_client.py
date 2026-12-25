"""Minimal official BharatGen Patram 1.5 API client (OpenAI-compatible /chat/completions)."""

from __future__ import annotations

import argparse
import base64
import json
import os
from pathlib import Path
import time
from typing import Any, Optional

import requests

ROOT = Path(__file__).resolve().parent.parent


def load_dotenv(env_path: Path = ROOT / ".env") -> None:
    """Load key=value pairs from .env into os.environ without overwriting or logging secrets."""
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def _get_config() -> tuple[str, str, str]:
    load_dotenv()
    api_key = (os.environ.get("PATRAM_API_KEY") or os.environ.get("API_KEY") or "").strip()
    if not api_key or api_key == "your_patram_api_key_here":
        raise RuntimeError("PATRAM_API_KEY (or API_KEY) is not configured in environment or .env.")
    base_url = os.environ.get("PATRAM_BASE_URL", "https://api-fnvaqy8u.bharatgen.com/v1").rstrip("/")
    model = os.environ.get("PATRAM_MODEL", "patram1.5-7B").strip()
    return api_key, base_url, model


def call_patram(
    messages: list[dict[str, Any]],
    max_tokens: int = 800,
    temperature: float = 0.0,
    timeout: int = 60,
) -> dict[str, Any]:
    api_key, base_url, model = _get_config()
    url = f"{base_url}/chat/completions"
    payload = {
        "model": model,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
    }
    t0 = time.perf_counter()
    last_exc: Optional[Exception] = None
    resp = None
    for attempt in range(3):
        try:
            resp = requests.post(
                url,
                json=payload,
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key}",
                    "User-Agent": "SATYA-Client/1.0",
                },
                timeout=timeout,
            )
            break
        except requests.RequestException as exc:
            last_exc = exc
            if attempt < 2:
                time.sleep(2 * (attempt + 1))
    if resp is None:
        raise RuntimeError(f"Patram API connection error after 3 attempts: {last_exc}") from None
    if not resp.ok:
        raise RuntimeError(f"Patram API HTTP {resp.status_code}: {resp.text[:400]}")
    body = resp.json()
    elapsed = round(time.perf_counter() - t0, 3)

    choices = body.get("choices") or []
    content = choices[0]["message"]["content"] if choices else ""
    return {
        "content": content,
        "usage": body.get("usage", {}),
        "model": body.get("model", model),
        "elapsed_seconds": elapsed,
    }


def chat_text(prompt: str, system_prompt: Optional[str] = None, max_tokens: int = 256) -> dict[str, Any]:
    messages: list[dict[str, Any]] = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})
    return call_patram(messages, max_tokens=max_tokens)


def chat_images(
    prompt: str,
    image_png_bytes: list[bytes],
    system_prompt: Optional[str] = None,
    max_tokens: int = 1024,
) -> dict[str, Any]:
    messages: list[dict[str, Any]] = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    content_parts: list[dict[str, Any]] = [{"type": "text", "text": prompt}]
    for img in image_png_bytes:
        b64 = base64.b64encode(img).decode("ascii")
        content_parts.append({
            "type": "image_url",
            "image_url": {"url": f"data:image/png;base64,{b64}"},
        })
    messages.append({"role": "user", "content": content_parts})
    return call_patram(messages, max_tokens=max_tokens)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Test official Patram 1.5 API client.")
    parser.add_argument("--test-text", action="store_true", help="Run a minimal text-only API check.")
    args = parser.parse_args()
    if args.test_text:
        res = chat_text("Reply with exactly: PATRAM_OK", max_tokens=16)
        print(json.dumps({"content": res["content"], "model": res["model"], "usage": res["usage"], "elapsed_seconds": res["elapsed_seconds"]}, indent=2))

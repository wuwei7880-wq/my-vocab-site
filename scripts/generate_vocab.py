#!/usr/bin/env python3
"""
LexiDepth 4,000-word Deep-Memory Vocabulary Generator
- Uses gemini-3.5-flash-lite API (zero external dependencies)
- Batches 10 words per request with structured JSON schema output
- Enforces 6-second interval between API calls to respect free-tier RPM limits
- Supports --limit (default 100) and resumable caching in scripts/generated_cache.json
- Automatically rebuilds public/data/index.json and public/data/units/unit-XX.json (50 words/unit)
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
WORDLIST_PATH = ROOT_DIR / "wordlist.txt"
CACHE_PATH = ROOT_DIR / "scripts" / "generated_cache.json"
PUBLIC_DATA_DIR = ROOT_DIR / "public" / "data"
INDEX_PATH = PUBLIC_DATA_DIR / "index.json"
UNITS_DIR = PUBLIC_DATA_DIR / "units"

MODEL_NAME = "gemini-3.5-flash-lite。"
GEMINI_ENDPOINT = (
    f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL_NAME}:generateContent"
)
WORDS_PER_UNIT = 50

RESPONSE_SCHEMA: dict[str, Any] = {
    "type": "ARRAY",
    "items": {
        "type": "OBJECT",
        "properties": {
            "word": {"type": "STRING"},
            "phonetic": {"type": "STRING"},
            "pos": {"type": "STRING"},
            "core_vibe": {
                "type": "OBJECT",
                "properties": {
                    "summary": {"type": "STRING"},
                    "imagery": {"type": "STRING"},
                },
                "required": ["summary", "imagery"],
            },
            "usages": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "chunk": {"type": "STRING"},
                        "sentence": {"type": "STRING"},
                        "translation": {"type": "STRING"},
                        "role": {"type": "STRING"},
                    },
                    "required": ["chunk", "sentence", "translation", "role"],
                },
            },
            "lookalikes": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "word": {"type": "STRING"},
                        "tip": {"type": "STRING"},
                    },
                    "required": ["word", "tip"],
                },
            },
            "synonyms": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "word": {"type": "STRING"},
                        "scenario": {"type": "STRING"},
                    },
                    "required": ["word", "scenario"],
                },
            },
            "memory_hook": {"type": "STRING"},
        },
        "required": [
            "word",
            "phonetic",
            "pos",
            "core_vibe",
            "usages",
            "lookalikes",
            "synonyms",
            "memory_hook",
        ],
    },
}


def load_wordlist(path: Path) -> list[str]:
    if not path.exists():
        raise FileNotFoundError(f"Wordlist not found: {path}")
    seen: set[str] = set()
    words: list[str] = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        w = raw.strip()
        key = w.lower()
        if w and not w.startswith("#") and key not in seen:
            seen.add(key)
            words.append(w)
    return words


def load_cache(path: Path) -> dict[str, dict[str, Any]]:
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(data, dict):
            return {k.lower(): v for k, v in data.items() if isinstance(v, dict)}
    except json.JSONDecodeError as exc:
        print(f"[WARN] Failed to parse cache ({exc}); starting fresh.", file=sys.stderr)
    return {}


def save_cache(path: Path, cache: dict[str, dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(".json.tmp")
    tmp_path.write_text(
        json.dumps(cache, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    tmp_path.replace(path)


def build_prompt(batch: list[str]) -> str:
    word_list_str = ", ".join(batch)
    return f"""你是一位极擅长用大白话、画面感和母语者直觉教中国学习者记单词的英语词汇导师。
请为以下 {len(batch)} 个英语单词逐一生成深度记忆词条，并严格返回标准 JSON 数组（长度必须为 {len(batch)}，顺序与给定单词一致）：

单词列表：[{word_list_str}]

每个词条的要求：
1. word：原单词（全小写，与输入列表完全一致）
2. phonetic：国际音标（如 "/rɪˈstreɪn/"）
3. pos：最核心词性（如 "v."、"n."、"adj."、"n. / v."）
4. core_vibe：
   - summary：一句话大白话核心感觉（12~26字，抓本质直觉，不要死板翻译腔）
   - imagery：大脑画面感（35~80字，用生活场景/动作画面让人一眼记住底层逻辑）
5. usages：2~3 个高频词块与地道现代例句，每项含 chunk（英文高频搭配）、sentence（自然英文例句）、translation（地道中文翻译）、role（简短中文用法标签）
6. lookalikes：2~3 个容易看混或拼错的形近词排雷，每项含 word 和 tip（一针见血指出拼写差异与意思区别）
7. synonyms：2~3 个近义词对比（第一项可以是本词本身），每项含 word 和 scenario（精准说明使用场景与微妙语气差别）
8. memory_hook：一句话秒记或避坑便签（简洁有记忆点，25~55字）

请直接输出合法的 JSON 数组，不要包含 Markdown 代码块或任何额外解释。"""


def validate_entry(entry: Any) -> dict[str, Any] | None:
    if not isinstance(entry, dict):
        return None
    word = str(entry.get("word", "")).strip().lower()
    if not word:
        return None

    core_vibe = entry.get("core_vibe")
    if not isinstance(core_vibe, dict):
        return None
    summary = str(core_vibe.get("summary", "")).strip()
    imagery = str(core_vibe.get("imagery", "")).strip()
    if not summary or not imagery:
        return None

    usages = entry.get("usages")
    lookalikes = entry.get("lookalikes")
    synonyms = entry.get("synonyms")
    memory_hook = str(entry.get("memory_hook", "")).strip()
    phonetic = str(entry.get("phonetic", "")).strip() or f"/{word}/"
    pos = str(entry.get("pos", "")).strip()

    if not (
        isinstance(usages, list)
        and len(usages) >= 1
        and isinstance(lookalikes, list)
        and len(lookalikes) >= 1
        and isinstance(synonyms, list)
        and len(synonyms) >= 1
        and memory_hook
    ):
        return None

    cleaned_usages = [
        {
            "chunk": str(u.get("chunk", "")).strip(),
            "sentence": str(u.get("sentence", "")).strip(),
            "translation": str(u.get("translation", "")).strip(),
            "role": str(u.get("role", "")).strip(),
        }
        for u in usages
        if isinstance(u, dict) and u.get("chunk") and u.get("sentence")
    ]
    cleaned_lookalikes = [
        {
            "word": str(l.get("word", "")).strip(),
            "tip": str(l.get("tip", "")).strip(),
        }
        for l in lookalikes
        if isinstance(l, dict) and l.get("word") and l.get("tip")
    ]
    cleaned_synonyms = [
        {
            "word": str(s.get("word", "")).strip(),
            "scenario": str(s.get("scenario", "")).strip(),
        }
        for s in synonyms
        if isinstance(s, dict) and s.get("word") and s.get("scenario")
    ]

    if not cleaned_usages or not cleaned_lookalikes or not cleaned_synonyms:
        return None

    result: dict[str, Any] = {
        "word": word,
        "phonetic": phonetic,
        "core_vibe": {
            "summary": summary,
            "imagery": imagery,
        },
        "usages": cleaned_usages[:3],
        "lookalikes": cleaned_lookalikes[:3],
        "synonyms": cleaned_synonyms[:3],
        "memory_hook": memory_hook,
    }
    if pos:
        result["pos"] = pos
    return result


def call_gemini_batch(
    api_key: str,
    batch: list[str],
    max_retries: int = 3,
) -> list[dict[str, Any]]:
    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [{"text": build_prompt(batch)}],
            }
        ],
        "generationConfig": {
            "temperature": 0.6,
            "responseMimeType": "application/json",
            "responseSchema": RESPONSE_SCHEMA,
        },
    }

    url = f"{GEMINI_ENDPOINT}?key={api_key}"
    body = json.dumps(payload).encode("utf-8")

    for attempt in range(1, max_retries + 1):
        req = urllib.request.Request(
            url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                raw_response = json.loads(resp.read().decode("utf-8"))
            candidates = raw_response.get("candidates", [])
            if not candidates:
                raise ValueError(f"Empty candidates in Gemini response: {raw_response}")

            parts = candidates[0].get("content", {}).get("parts", [])
            text = "".join(p.get("text", "") for p in parts if isinstance(p, dict)).strip()
            if text.startswith("```"):
                text = text.strip("`")
                if text.startswith("json"):
                    text = text[4:].strip()

            parsed = json.loads(text)
            if not isinstance(parsed, list):
                raise ValueError("Gemini output is not a JSON array")

            valid_items: list[dict[str, Any]] = []
            for item in parsed:
                cleaned = validate_entry(item)
                if cleaned:
                    valid_items.append(cleaned)
            return valid_items

        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="ignore")
            if exc.code == 429:
                wait_sec = 15 * attempt
                print(
                    f"[RATE LIMIT] HTTP 429 on attempt {attempt}/{max_retries}. "
                    f"Waiting {wait_sec}s... ({err_body[:160]})",
                    file=sys.stderr,
                )
                time.sleep(wait_sec)
                continue
            if exc.code >= 500 and attempt < max_retries:
                wait_sec = 8 * attempt
                print(
                    f"[SERVER ERR] HTTP {exc.code} on attempt {attempt}/{max_retries}. "
                    f"Retrying in {wait_sec}s...",
                    file=sys.stderr,
                )
                time.sleep(wait_sec)
                continue
            raise RuntimeError(f"Gemini HTTP {exc.code}: {err_body[:300]}") from exc
        except (urllib.error.URLError, json.JSONDecodeError, ValueError) as exc:
            if attempt < max_retries:
                wait_sec = 6 * attempt
                print(
                    f"[RETRY] Attempt {attempt}/{max_retries} failed ({exc}). "
                    f"Retrying in {wait_sec}s...",
                    file=sys.stderr,
                )
                time.sleep(wait_sec)
                continue
            raise

    return []


def rebuild_public_data(wordlist: list[str], cache: dict[str, dict[str, Any]]) -> tuple[int, int]:
    """
    Rebuilds public/data/index.json and public/data/units/unit-XX.json
    preserving exact wordlist order (50 words per unit).
    """
    PUBLIC_DATA_DIR.mkdir(parents=True, exist_ok=True)
    UNITS_DIR.mkdir(parents=True, exist_ok=True)

    index_entries: list[dict[str, Any]] = []
    units_map: dict[int, list[dict[str, Any]]] = {}

    for idx, word in enumerate(wordlist):
        cached = cache.get(word.lower())
        if not cached:
            continue
        word_id = idx + 1
        unit_num = (idx // WORDS_PER_UNIT) + 1

        full_entry: dict[str, Any] = {
            "id": word_id,
            "word": word,
            "phonetic": cached["phonetic"],
            "unit": unit_num,
            "core_vibe": cached["core_vibe"],
            "usages": cached["usages"],
            "lookalikes": cached["lookalikes"],
            "synonyms": cached["synonyms"],
            "memory_hook": cached["memory_hook"],
        }
        if cached.get("pos"):
            full_entry["pos"] = cached["pos"]

        index_entries.append(
            {
                "id": word_id,
                "word": word,
                "phonetic": cached["phonetic"],
                "summary": cached["core_vibe"]["summary"],
                "unit": unit_num,
            }
        )
        units_map.setdefault(unit_num, []).append(full_entry)

    INDEX_PATH.write_text(
        json.dumps(index_entries, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    written_files: set[str] = set()
    for unit_num, entries in sorted(units_map.items()):
        filename = f"unit-{unit_num:02d}.json"
        written_files.add(filename)
        (UNITS_DIR / filename).write_text(
            json.dumps(entries, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    # Remove stale unit files if any
    for existing in UNITS_DIR.glob("unit-*.json"):
        if existing.name not in written_files:
            existing.unlink()

    return len(index_entries), len(units_map)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Batch generate deep-memory English vocabulary entries via Gemini 2.5 Flash."
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=100,
        help="Maximum number of ungenerated words to generate in this run (default: 100).",
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=10,
        help="Words per API request (default: 10).",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=6.0,
        help="Seconds to sleep between consecutive API calls (default: 6.0).",
    )
    parser.add_argument(
        "--rebuild-only",
        action="store_true",
        help="Skip API calls and only rebuild public/data from scripts/generated_cache.json.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    wordlist = load_wordlist(WORDLIST_PATH)
    cache = load_cache(CACHE_PATH)

    pending = [w for w in wordlist if w.lower() not in cache]
    print(
        f"[INFO] Wordlist: {len(wordlist)} words | Cached: {len(wordlist) - len(pending)} | "
        f"Pending: {len(pending)}"
    )

    if args.rebuild_only:
        total_indexed, total_units = rebuild_public_data(wordlist, cache)
        print(f"[DONE] Rebuilt public/data: {total_indexed} words across {total_units} unit(s).")
        return 0

    if not pending:
        print("[DONE] All words in wordlist.txt have already been generated! Nothing to do.")
        rebuild_public_data(wordlist, cache)
        return 0

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print(
            "[ERROR] Environment variable GEMINI_API_KEY is not set. "
            "Export GEMINI_API_KEY or configure it in GitHub Actions Secrets.",
            file=sys.stderr,
        )
        return 1

    target_words = pending[: max(0, args.limit)]
    batch_size = max(1, args.batch_size)
    batches = [target_words[i : i + batch_size] for i in range(0, len(target_words), batch_size)]

    generated_this_run = 0
    for idx, batch in enumerate(batches, start=1):
        print(f"[BATCH {idx}/{len(batches)}] Generating {len(batch)} words: {', '.join(batch)}")
        try:
            items = call_gemini_batch(api_key, batch)
        except Exception as exc:
            print(
                f"[WARN] Stopping early on batch {idx} due to error: {exc}",
                file=sys.stderr,
            )
            break

        batch_set = {w.lower() for w in batch}
        matched = 0
        for item in items:
            w = item["word"].lower()
            if w in batch_set and w not in cache:
                cache[w] = item
                matched += 1
                generated_this_run += 1

        # Save cache immediately after each batch for crash-safe resumption
        if matched > 0:
            save_cache(CACHE_PATH, cache)
        print(
            f"[BATCH {idx}/{len(batches)}] Saved {matched}/{len(batch)} words "
            f"(run total: {generated_this_run})."
        )

        if idx < len(batches) and args.delay > 0:
            print(f"[SLEEP] Waiting {args.delay:.1f}s to respect free-tier rate limits...")
            time.sleep(args.delay)

    total_indexed, total_units = rebuild_public_data(wordlist, cache)
    print(
        f"[SUMMARY] Newly generated: {generated_this_run} | "
        f"Published: {total_indexed}/{len(wordlist)} words across {total_units} unit(s)."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

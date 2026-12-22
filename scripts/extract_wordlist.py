#!/usr/bin/env python3
"""
Extract English vocabulary entries from a numbered wordlist PDF,
filtering out sequence numbers, Chinese text, headers, footers, and special symbols,
rejoining wrapped multi-line entries, deduplicating, and writing one word per line to wordlist.txt.
"""

from __future__ import annotations

import argparse
import re
from pathlib import Path

import pymupdf

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_PDF = Path(
    "/home/antigravity/upload/eb325169-4bfd-46db-aae5-f7fddcef7f51/"
    "2027专升本英语_你还在背单词吗-英文词表-80ch0h.pdf"
)
DEFAULT_OUTPUT = ROOT_DIR / "wordlist.txt"

# Known repeating table header/footer lines to skip
HEADER_FOOTER_EXACT = {
    "word",
    "meaning",
}

# Match CJK / full-width Chinese characters
CJK_RE = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]")

# Valid cleaned English lexical entry: letters with optional internal hyphen, apostrophe, or space
VALID_ENTRY_RE = re.compile(r"^[A-Za-z]+(?:[-' ][A-Za-z]+)*$")


def is_noise_line(line: str) -> bool:
    """Return True if a line is a header, footer, Chinese text, or page indicator."""
    if not line:
        return True
    if CJK_RE.search(line):
        return True
    lower = line.lower()
    if lower in HEADER_FOOTER_EXACT:
        return True
    if re.fullmatch(r"\d+\s*/\s*\d+", line):
        return True
    return False


def clean_word(raw: str) -> str:
    """Strip unwanted special symbols while preserving valid English hyphens/apostrophes/spaces."""
    # Remove any CJK characters if mixed in
    text = CJK_RE.sub(" ", raw)
    # Normalize curly apostrophes and unicode dashes
    text = text.replace("’", "'").replace("‘", "'").replace("–", "-").replace("—", "-")
    # Keep only ASCII letters, hyphens, apostrophes, and spaces
    text = re.sub(r"[^A-Za-z'\- ]+", " ", text)
    # Collapse whitespace and clean stray edges
    text = re.sub(r"\s+", " ", text).strip()
    text = re.sub(r"\s*-\s*", "-", text)
    text = text.strip("-' ")
    return text


def extract_words_from_pdf(pdf_path: Path) -> tuple[list[str], int, list[tuple[str, str]]]:
    """
    Extract deduplicated English words from the PDF in original order.
    Returns (unique_words, raw_entry_count, duplicate_pairs).
    """
    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF file not found: {pdf_path}")

    doc = pymupdf.open(pdf_path)
    raw_entries: list[str] = []

    for page in doc:
        lines = [ln.strip() for ln in page.get_text("text").splitlines() if ln.strip()]
        i = 0
        while i < len(lines):
            line = lines[i]

            if is_noise_line(line):
                i += 1
                continue

            entry_text: str | None = None

            # Case 1: "<index> <word>" on the same line (e.g. "2241 narrow")
            same_line_match = re.match(r"^(\d{1,5})\s+(.+)$", line)
            if same_line_match:
                entry_text = same_line_match.group(2).strip()
                i += 1
            # Case 2: "<index>" alone on a line, followed by "<word>" on the next line
            elif re.fullmatch(r"\d{1,5}", line):
                if i + 1 < len(lines) and not is_noise_line(lines[i + 1]):
                    entry_text = lines[i + 1].strip()
                    i += 2
                else:
                    i += 1
                    continue
            else:
                # Non-numbered standalone noise line (skip)
                i += 1
                continue

            # Rejoin wrapped multi-line entries (e.g. "absent-" + "minded", "air" + "conditioner")
            while (
                i < len(lines)
                and not is_noise_line(lines[i])
                and not re.match(r"^\d{1,5}(?:\s+|$)", lines[i])
            ):
                cont = lines[i].strip()
                if entry_text.endswith("-"):
                    entry_text = entry_text + cont
                else:
                    entry_text = f"{entry_text} {cont}"
                i += 1

            cleaned = clean_word(entry_text)
            if cleaned and VALID_ENTRY_RE.fullmatch(cleaned):
                raw_entries.append(cleaned)

    doc.close()

    # Case-insensitive deduplication preserving original order & natural casing
    seen: dict[str, str] = {}
    unique_words: list[str] = []
    duplicates: list[tuple[str, str]] = []

    for word in raw_entries:
        key = word.lower()
        if key in seen:
            duplicates.append((word, seen[key]))
            continue
        seen[key] = word
        unique_words.append(word)

    return unique_words, len(raw_entries), duplicates


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Extract cleaned, deduplicated English words from a wordlist PDF into wordlist.txt."
    )
    parser.add_argument(
        "pdf",
        nargs="?",
        type=Path,
        default=DEFAULT_PDF,
        help=f"Path to source PDF file (default: {DEFAULT_PDF})",
    )
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        default=DEFAULT_OUTPUT,
        help=f"Output wordlist path (default: {DEFAULT_OUTPUT})",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    unique_words, raw_count, duplicates = extract_words_from_pdf(args.pdf)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text("\n".join(unique_words) + "\n", encoding="utf-8")

    print(f"PDF 来源: {args.pdf.name}")
    print(f"原始识别词条数: {raw_count}")
    print(f"去重移除数: {len(duplicates)}")
    if duplicates:
        dup_desc = ", ".join(f"{dup} (重复于 {orig})" for dup, orig in duplicates)
        print(f"重复项明细: {dup_desc}")
    print(f"最终提取单词总数: {len(unique_words)}")
    print(f"已写入: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

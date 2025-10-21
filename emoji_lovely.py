import argparse
import json
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, List, Optional, TypedDict

from playwright.sync_api import Page, sync_playwright

BASE_URL = "https://www.lovelyemoji.com/emojicaichengyu"
IDIOMS_OUTPUT_PATH = Path(__file__).resolve().parent / "data" / "idioms.json"


class EmojiIdiomRecord(TypedDict):
    phrase: str
    emojis: List[str]
    emoji_text: str
    link: Optional[str]


def build_page_url(page_number: int) -> str:
    if page_number <= 1:
        return BASE_URL
    return f"{BASE_URL}/index_{page_number}.html"


def extract_page_entries(page: Page) -> List[EmojiIdiomRecord]:
        try:
                page.wait_for_selector("div.theme-card", timeout=8_000)
        except Exception:
                # Fallback in case the page structure changes or there are simply no cards on this page.
                return []

        raw_items = page.eval_on_selector_all(
                "div.theme-card",
                """
                (elements) => {
                    const segmentEmojis = (text) => {
                        if (!text) return [];
                        try {
                            const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
                            return Array.from(segmenter.segment(text), (entry) => entry.segment);
                        } catch (error) {
                            return Array.from(text);
                        }
                    };

                    return elements.map((el) => {
                        const linkElement = el.querySelector(".card-block a");
                        const phrase = linkElement ? linkElement.textContent.trim() : "";
                        const href = linkElement ? linkElement.getAttribute("href") : null;
                        const codeElement = el.querySelector("pre.snippet code");
                        let emojiText = "";
                        if (codeElement) {
                            const fullText = (codeElement.textContent || "").replace(/\s+/g, "");
                            const normalizedPhrase = phrase.replace(/\s+/g, "");
                            if (normalizedPhrase) {
                                emojiText = fullText.replace(normalizedPhrase, "");
                            } else {
                                emojiText = fullText;
                            }
                        }
                        const emojiList = segmentEmojis(emojiText).filter((segment) => segment);
                        return {
                            phrase,
                            emojiText,
                            link: href,
                            emojis: emojiList,
                        };
                    });
                }
                """,
        )

        entries: List[EmojiIdiomRecord] = []
        for item in raw_items:
                phrase = (item.get("phrase") or "").strip()
                emoji_text = (item.get("emojiText") or "").strip()
                link = item.get("link")
                if not phrase or not emoji_text:
                        continue
                emojis = [segment for segment in item.get("emojis", []) if segment]
                entries.append(
                        {
                                "phrase": phrase,
                                "emojis": emojis,
                                "emoji_text": emoji_text,
                                "link": f"https://www.lovelyemoji.com{link}" if link else None,
                        }
                )

        return entries


def crawl_site(max_pages: int, delay: float) -> List[EmojiIdiomRecord]:
    collected: List[EmojiIdiomRecord] = []
    seen_phrases: set[str] = set()

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page()

        try:
            for page_number in range(1, max_pages + 1):
                url = build_page_url(page_number)
                print(f"Fetching page {page_number}: {url}")
                page.goto(url, wait_until="domcontentloaded")
                entries = extract_page_entries(page)
                if not entries:
                    # Stop early if a page returns no entries.
                    break

                new_entries = []
                for entry in entries:
                    key = entry["phrase"]
                    if key in seen_phrases:
                        continue
                    seen_phrases.add(key)
                    new_entries.append(entry)

                collected.extend(new_entries)
                time.sleep(delay)
        finally:
            browser.close()

    return collected


def to_iso(dt: datetime) -> str:
    normalized = dt.astimezone(timezone.utc).replace(microsecond=0)
    return normalized.isoformat().replace("+00:00", "Z")


def build_idiom_entries(records: List[EmojiIdiomRecord]) -> List[dict[str, Any]]:
    base_time = datetime.now(timezone.utc)
    entries: List[dict[str, Any]] = []
    seen_phrases: set[str] = set()

    for record in records:
        phrase = (record.get("phrase") or "").strip()
        emojis = [
            emoji
            for emoji in record.get("emojis", [])
            if isinstance(emoji, str) and emoji.strip()
        ]
        if not phrase or not emojis:
            continue
        normalized_phrase = "".join(phrase.split())
        if normalized_phrase in seen_phrases:
            continue
        if len(emojis) != 4:
            continue
        if len(normalized_phrase) != len(emojis):
            continue

        seen_phrases.add(normalized_phrase)

        entry_index = len(entries) + 1
        timestamp = base_time + timedelta(seconds=entry_index - 1)
        iso_timestamp = to_iso(timestamp)

        entries.append(
            {
                "id": f"lovely-{entry_index:05d}",
                "phrase": phrase,
                "emojis": emojis,
                "status": "pending",
                "createdAt": iso_timestamp,
                "updatedAt": iso_timestamp,
            }
        )

    entries.sort(key=lambda item: item["updatedAt"], reverse=True)
    return entries


def save_idiom_entries(entries: List[dict[str, Any]]) -> None:
    IDIOMS_OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with IDIOMS_OUTPUT_PATH.open("w", encoding="utf-8") as file:
        json.dump(entries, file, ensure_ascii=False, indent=2)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Scrape emoji idioms from lovelyemoji.com")
    parser.add_argument(
        "--max-page",
        type=int,
        default=138,
        help="Maximum page number to crawl (inclusive).",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=1.0,
        help="Delay in seconds between page requests to reduce server load.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    records = crawl_site(max_pages=args.max_page, delay=args.delay)
    if not records:
        print("No idioms scraped. Check the site structure or page range.")
        return
    idiom_entries = build_idiom_entries(records)
    save_idiom_entries(idiom_entries)
    print(f"Scraped {len(records)} idioms.")
    print(f"Saved {len(idiom_entries)} valid idioms to {IDIOMS_OUTPUT_PATH}")


if __name__ == "__main__":
    main()

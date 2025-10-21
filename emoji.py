import html
import json
import re
import time
from pathlib import Path
from typing import List, Optional, TypedDict

from playwright.sync_api import Page, sync_playwright

BASE_URL = "https://toolshu.com/emojiall"
OUTPUT_PATH = Path(__file__).resolve().parent / "data" / "emoji-catalog.json"


class EmojiRecord(TypedDict):
    char: str
    name: str
    keywords: List[str]


def normalize_name(raw_name: str) -> str:
    if not raw_name:
        return ""
    unescaped = html.unescape(raw_name)
    primary = re.split(r"<br\s*/?>", unescaped, maxsplit=1)[0]
    cleaned = re.sub(r"<[^>]+>", " ", primary).strip()
    return re.sub(r"\s+", " ", cleaned)


def extract_emojis(page: Page, page_url: str) -> tuple[List[EmojiRecord], Optional[str]]:
    page.goto(page_url, wait_until="networkidle")
    try:
        page.wait_for_selector("div.emoji-item", timeout=8000)
    except Exception:
        return [], None

    raw_items = page.eval_on_selector_all(
        "div.emoji-item",
        "elements => elements.map(el => ({\n"
        "  char: el.getAttribute('data-emoji-char'),\n"
        "  name: el.getAttribute('data-emoji-name') || '',\n"
        "  keywords: el.getAttribute('data-emoji-keywords') || ''\n"
        "}))",
    )

    emojis: List[EmojiRecord] = []
    for item in raw_items:
        char = item.get("char")
        if not char:
            continue
        raw_name = item.get("name", "") or ""
        emojis.append(
            {
                "char": char,
                "name": normalize_name(raw_name),
                "keywords": [kw for kw in (item.get("keywords", "") or "").split() if kw],
            },
        )

    next_url: Optional[str] = None
    next_element = page.query_selector("a.next, a[rel='next']")
    if next_element:
        next_href = next_element.get_attribute("href")
        if next_href:
            next_url = page.evaluate(
                "(href, base) => new URL(href, base).toString()",
                next_href,
                page_url,
            )

    return emojis, next_url


def crawl_all(start_url: str) -> List[EmojiRecord]:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page()

        current = start_url
        seen = set()
        collected: List[EmojiRecord] = []
        try:
            while current and current not in seen:
                seen.add(current)
                emojis, next_page = extract_emojis(page, current)
                collected.extend(emojis)
                current = next_page
                time.sleep(1)
        finally:
            browser.close()

    return collected


if __name__ == "__main__":
    records = crawl_all(BASE_URL)
    if not records:
        print("未获取到任何 emoji，请检查站点结构或防爬策略。")
    else:
        OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
        with OUTPUT_PATH.open("w", encoding="utf-8") as fp:
            json.dump(records, fp, ensure_ascii=False, indent=2)
        print(f"已保存 {len(records)} 条 emoji 到 {OUTPUT_PATH}")
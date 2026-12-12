#!/usr/bin/env python3
"""Structural and SEO acceptance checks for the 40 RU/EN automation guides."""
from __future__ import annotations

import html
import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from build_business_automation_articles import MIN_VISIBLE_CHARS, ORIGIN, TOPICS  # noqa: E402


class VisibleText(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self.hidden = 0

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style", "noscript", "svg"}:
            self.hidden += 1

    def handle_endtag(self, tag):
        if tag in {"script", "style", "noscript", "svg"} and self.hidden:
            self.hidden -= 1

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)


def main() -> int:
    errors: list[str] = []
    if len(TOPICS) != 40 or len({item[0] for item in TOPICS}) != 40:
        errors.append(f"topic set is not 40 unique slugs: {len(TOPICS)}")
    for locale, title_index, desc_index in (("ru", 1, 3), ("en", 2, 4)):
        if len({item[title_index] for item in TOPICS}) != 40:
            errors.append(f"{locale} article titles are not unique")
        if len({item[desc_index] for item in TOPICS}) != 40:
            errors.append(f"{locale} article descriptions are not unique")
    sitemap_ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9", "xhtml": "http://www.w3.org/1999/xhtml"}
    sitemap = ET.parse(ROOT / "blog/sitemap.xml").getroot()
    sitemap_urls = {node.find("sm:loc", sitemap_ns).text: node for node in sitemap.findall("sm:url", sitemap_ns)}
    expected_total = 0
    for topic in TOPICS:
        slug, title_ru, title_en = topic[:3]
        for locale, prefix, title in (("ru", "", title_ru), ("en", "en/", title_en)):
            expected_total += 1
            rel = f"{prefix}blog/{slug}/index.html"
            path = ROOT / rel
            if not path.exists():
                errors.append(f"missing page: {rel}")
                continue
            text = path.read_text(encoding="utf-8")
            parser = VisibleText()
            parser.feed(text.split("<main", 1)[-1].split("</main>", 1)[0])
            chars = len(re.sub(r"\s+", "", "".join(parser.parts)))
            if chars < MIN_VISIBLE_CHARS:
                errors.append(f"too short: {rel}: {chars}")
            if f'<html lang="{locale}">' not in text:
                errors.append(f"wrong language: {rel}")
            if f"<h1>{html.escape(title)}</h1>" not in text:
                errors.append(f"wrong/missing H1: {rel}")
            url = f"{ORIGIN}/blog/{slug}/" if locale == "ru" else f"{ORIGIN}/en/blog/{slug}/"
            if f'<link rel="canonical" href="{url}">' not in text:
                errors.append(f"canonical mismatch: {rel}")
            for hreflang, href in (("ru", f"{ORIGIN}/blog/{slug}/"), ("en", f"{ORIGIN}/en/blog/{slug}/"), ("x-default", f"{ORIGIN}/blog/{slug}/")):
                if f'hreflang="{hreflang}" href="{href}"' not in text:
                    errors.append(f"missing {hreflang} hreflang: {rel}")
            schema = re.search(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)
            if not schema:
                errors.append(f"missing JSON-LD: {rel}")
            else:
                try:
                    data = json.loads(schema.group(1))
                    if (data.get("@type") != "Article" or data.get("headline") != title
                            or data.get("inLanguage") != locale or data.get("description") != topic[3 if locale == "ru" else 4]
                            or data.get("datePublished") != "2026-12-12"):
                        errors.append(f"JSON-LD mismatch: {rel}")
                    if "@graph" in data or "FAQPage" in json.dumps(data, ensure_ascii=False):
                        errors.append(f"stale template schema remains: {rel}")
                except json.JSONDecodeError:
                    errors.append(f"invalid JSON-LD: {rel}")
            if "/api/" in text:
                errors.append(f"unexpected backend API dependency: {rel}")
            if '<meta name="keywords"' in text:
                errors.append(f"inherited keyword metadata remains: {rel}")
            if any(phrase in text for phrase in (
                "контрольная граница — Риск", "A key control for this workflow is The risk",
                "Полезная отправная точка для этой темы", "A useful starting measure is",
            )):
                errors.append(f"templated editorial wording remains: {rel}")
            flow = re.search(r'<ol class="sl-steps">(.*?)</ol>', text, re.S)
            if not flow or flow.group(1).count("<li>") != 4:
                errors.append(f"missing topic-specific four-step map: {rel}")
            if url not in sitemap_urls:
                errors.append(f"missing sitemap route: {rel}")
            else:
                alternates = {link.attrib.get("hreflang"): link.attrib.get("href") for link in sitemap_urls[url].findall("xhtml:link", sitemap_ns)}
                expected = {"ru": f"{ORIGIN}/blog/{slug}/", "en": f"{ORIGIN}/en/blog/{slug}/", "x-default": f"{ORIGIN}/blog/{slug}/"}
                if alternates != expected:
                    errors.append(f"bad sitemap alternates: {rel}")
    for locale, path, label in (("ru", ROOT / "blog/index.html", "Все статьи блога — 80"), ("en", ROOT / "en/blog/index.html", "All blog articles — 80")):
        text = path.read_text(encoding="utf-8")
        if label not in text:
            errors.append(f"wrong article count in {path.relative_to(ROOT)}")
        for topic in TOPICS:
            href = f"/{'en/' if locale == 'en' else ''}blog/{topic[0]}/"
            if text.count(f'href="{ORIGIN}{href}"') != 1:
                errors.append(f"missing or duplicate index card: {locale}/{topic[0]}")
    robots = (ROOT / "robots.txt").read_text(encoding="utf-8")
    if f"Sitemap: {ORIGIN}/blog/sitemap.xml" not in robots:
        errors.append("robots.txt does not reference the blog sitemap")
    if errors:
        print("FAIL", len(errors))
        for err in errors[:80]:
            print("-", err)
        return 1
    print(f"OK: {len(TOPICS)} topics, {expected_total} pages, all >= {MIN_VISIBLE_CHARS} visible non-whitespace characters; metadata, JSON-LD, hreflang, index cards and sitemap pass.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

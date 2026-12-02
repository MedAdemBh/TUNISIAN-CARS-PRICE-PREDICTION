"""Read-only diagnostic script to inspect Tayara.tn's pagination, adParams labels, and /terms/.

Run locally from the project root:
    python src/collection/inspect_tayara.py
"""

from __future__ import annotations

import gzip
import json
import logging
import re
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any
from urllib.parse import quote, urljoin, urlsplit, urlunsplit

from bs4 import BeautifulSoup

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

CARS_URL = "https://www.tayara.tn/listing/c/v%C3%A9hicules/voitures/"
TERMS_URL = "https://www.tayara.tn/terms/"
HEADERS = {
    "User-Agent": "TunisianCarPriceAcademicProject/1.0 (non-commercial research check)",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "fr-TN,fr;q=0.9,en;q=0.8",
    "Accept-Encoding": "gzip",
}


class _RedirectSignal(Exception):
    def __init__(self, status: int, location: str | None) -> None:
        self.status = status
        self.location = location


class _NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def http_error_302(self, req, fp, code, msg, headers):
        raise _RedirectSignal(code, headers.get("Location"))

    http_error_301 = http_error_303 = http_error_307 = http_error_308 = http_error_302


@dataclass
class HttpResponse:
    url: str
    status: int
    text: str


def normalize_redirect_url(base_url: str, raw_location: str) -> str:
    joined = urljoin(base_url, raw_location)
    parts = urlsplit(joined)
    safe_path = quote(parts.path, safe="/%:@-._~!$&'()*+,;=")
    safe_query = quote(parts.query, safe="=&%:@-._~!$'()*+,;/?")
    return urlunsplit((parts.scheme, parts.netloc, safe_path, safe_query, parts.fragment))


def safe_get(url: str, timeout: int = 20, max_redirects: int = 5) -> HttpResponse:
    opener = urllib.request.build_opener(_NoRedirectHandler())
    current_url = url
    visited = {current_url}

    for _ in range(max_redirects + 1):
        req = urllib.request.Request(current_url, headers=HEADERS)
        try:
            with opener.open(req, timeout=timeout) as resp:
                raw_bytes = resp.read()
                if resp.headers.get("Content-Encoding", "").lower() == "gzip":
                    raw_bytes = gzip.decompress(raw_bytes)
                return HttpResponse(current_url, resp.status, raw_bytes.decode("utf-8", errors="replace"))
        except _RedirectSignal as redir:
            if not redir.location:
                raise RuntimeError(f"HTTP {redir.status} without Location at {current_url}")
            next_url = normalize_redirect_url(current_url, redir.location)
            if next_url in visited:
                raise RuntimeError(f"Redirect loop at {next_url}")
            visited.add(next_url)
            current_url = next_url
            time.sleep(1.0)
        except urllib.error.HTTPError as err:
            raw_bytes = err.read()
            if err.headers.get("Content-Encoding", "").lower() == "gzip":
                raw_bytes = gzip.decompress(raw_bytes)
            return HttpResponse(current_url, err.code, raw_bytes.decode("utf-8", errors="replace"))

    raise RuntimeError(f"Exceeded max redirects ({max_redirects}) for {url}")


def extract_next_data(html: str) -> dict[str, Any]:
    soup = BeautifulSoup(html, "html.parser")
    script = soup.find("script", id="__NEXT_DATA__")
    if not script or not script.string:
        return {}
    return json.loads(script.string)


def find_listings(page_props: dict[str, Any]) -> tuple[list[dict], dict[str, Any]]:
    action = page_props.get("searchedListingsAction", {})
    # Print nested structure summary
    summary = {}
    items: list[dict] = []
    for k, v in action.items():
        if isinstance(v, dict):
            summary[k] = {sk: (f"list[{len(sv)}]" if isinstance(sv, list) else type(sv).__name__) for sk, sv in v.items()}
            for sv in v.values():
                if isinstance(sv, list) and sv and isinstance(sv[0], dict) and "id" in sv[0]:
                    items = sv
        elif isinstance(v, list):
            summary[k] = f"list[{len(v)}]"
            if v and isinstance(v[0], dict) and "id" in v[0]:
                items = v
        else:
            summary[k] = v
    return items, summary


def main() -> None:
    # 1. Check /terms/
    logger.info("Checking Terms of Service: %s", TERMS_URL)
    t_resp = safe_get(TERMS_URL)
    logger.info("Terms HTTP status: %s | len: %d", t_resp.status, len(t_resp.text))
    if t_resp.status < 400:
        t_soup = BeautifulSoup(t_resp.text, "html.parser")
        text = " ".join(t_soup.get_text(" ", strip=True).split())
        matches = re.findall(r"[^.!?]*(?:automat|robot|scrap|extract|collect|reproduc|base de donn|propriété)[^.!?]*[.!?]", text, re.I)
        print("\n=== TERMS RELEVANT EXCERPTS ===")
        for m in matches[:10]:
            print("-", m.strip()[:300])
        if not matches:
            print("No direct keyword matches; snippet:", text[:800])

    time.sleep(1.5)

    # 2. Check page 1 structure
    p1 = safe_get(CARS_URL)
    data1 = extract_next_data(p1.text)
    props1 = data1.get("props", {}).get("pageProps", {})
    items1, summary1 = find_listings(props1)
    print("\n=== searchedListingsAction STRUCTURE ===")
    print(json.dumps(summary1, indent=2, ensure_ascii=False))
    ids1 = [it.get("id") for it in items1]
    print(f"Page 1 items count: {len(ids1)} | first 3 ids: {ids1[:3]}")

    time.sleep(1.5)

    # 3. Check page 2 pagination
    p2_url = f"{CARS_URL}?page=2"
    p2 = safe_get(p2_url)
    data2 = extract_next_data(p2.text)
    items2, _ = find_listings(data2.get("props", {}).get("pageProps", {}))
    ids2 = [it.get("id") for it in items2]
    print(f"Page 2 ({p2.url}) status={p2.status} items count={len(ids2)} | first 3 ids={ids2[:3]} | overlap={len(set(ids1) & set(ids2))}")

    # 4. Inspect adParams labels on 3 different ads from page 1
    print("\n=== SAMPLE adParams ACROSS 3 LISTINGS ===")
    for ad_id in ids1[:3]:
        time.sleep(1.5)
        d_resp = safe_get(f"https://www.tayara.tn/item/{ad_id}/")
        d_data = extract_next_data(d_resp.text)
        ad_details = d_data.get("props", {}).get("pageProps", {}).get("adDetails", {})
        print(f"\nAd {ad_id} | title={ad_details.get('title')!r} | price={ad_details.get('price')}")
        print("  adParams:", json.dumps(ad_details.get("adParams", []), ensure_ascii=False))


if __name__ == "__main__":
    main()

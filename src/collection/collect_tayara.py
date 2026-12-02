"""Phase 2 pilot & full collector for public car listings on Tayara.tn.

Purpose:
- Fetches public used-car listings politely from Tayara.tn's Next.js SSR JSON
  (`__NEXT_DATA__`), extracting strictly non-PII vehicle attributes into the
  project's lean schema.
- Preserves raw values exactly as published (e.g., price=0 or shorthand prices)
  so Phase 3 (EDA) and Phase 4 (Cleaning) can document and audit real data issues.
- Never collects seller names, phone numbers, user IDs, descriptions, or images.
- Stops immediately on HTTP 403/429 or any anti-bot/CAPTCHA challenge.

Examples:
    # Step 1: Collect a 150-listing pilot to validate the pipeline
    python src/collection/collect_tayara.py --target-count 150 --output data/raw/used_cars_pilot.csv

    # Step 2 (after validation): Collect 3,500 listings into the immutable raw file
    python src/collection/collect_tayara.py --target-count 3500 --output data/raw/used_cars_raw.csv
"""

from __future__ import annotations

import argparse
import gzip
import json
import logging
import sys
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from urllib.parse import quote, urljoin, urlsplit, urlunsplit

import pandas as pd
from bs4 import BeautifulSoup

# Allow running directly as `python src/collection/collect_tayara.py`
PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.collection.schema import (  # noqa: E402
    SCHEMA_COLUMNS,
    CarListingRecord,
    current_utc_date,
    sanitize_text,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger(__name__)

BASE_CATEGORY_URL = "https://www.tayara.tn/listing/c/v%C3%A9hicules/voitures/"
ITEM_URL_TEMPLATE = "https://www.tayara.tn/item/{listing_id}/"
HEADERS = {
    "User-Agent": "TunisianCarPriceAcademicProject/1.0 (non-commercial university research)",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "fr-TN,fr;q=0.9,en;q=0.8",
    "Accept-Encoding": "gzip",
}

# Verified mapping from Tayara `adParams` labels to our lean schema
AD_PARAM_MAP = {
    "Marque": "brand",
    "Modèle": "model",
    "Année": "year",
    "Kilométrage": "mileage_km",
    "Carburant": "fuel",
    "Boite": "transmission",
    "Boîte": "transmission",
    "Puissance fiscale": "horsepower_cv",
    "Cylindrée": "engine_capacity",
    "Type de carrosserie": "body_type",
    "Etat du véhicule": "condition",
    "État du véhicule": "condition",
}

# Known non-ML fields on Tayara we deliberately skip without warning
IGNORED_AD_PARAM_LABELS = {"Couleur du véhicule", "Couleur"}


class AccessRestrictedError(RuntimeError):
    """Raised when the site returns 403/429 or a CAPTCHA/anti-bot page."""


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


def _normalize_redirect_url(base_url: str, raw_location: str) -> str:
    joined = urljoin(base_url, raw_location)
    parts = urlsplit(joined)
    safe_path = quote(parts.path, safe="/%:@-._~!$&'()*+,;=")
    safe_query = quote(parts.query, safe="=&%:@-._~!$'()*+,;/?")
    return urlunsplit((parts.scheme, parts.netloc, safe_path, safe_query, parts.fragment))


def safe_get(url: str, timeout: int = 20, max_redirects: int = 5, max_retries: int = 2) -> HttpResponse:
    """Fetch a URL politely with transient network retries and safe non-UTF-8 redirect handling."""
    last_exc: Exception | None = None
    for attempt in range(max_retries + 1):
        try:
            return _safe_get_once(url, timeout=timeout, max_redirects=max_redirects)
        except AccessRestrictedError:
            raise
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as exc:
            last_exc = exc
            if attempt < max_retries:
                backoff = 3.0 * (attempt + 1)
                logger.warning("Transient network error on %s (%s); retrying in %.1fs...", url, exc, backoff)
                time.sleep(backoff)
                continue
            raise
    assert last_exc is not None
    raise last_exc


def _safe_get_once(url: str, timeout: int = 20, max_redirects: int = 5) -> HttpResponse:
    """Perform a single polite GET request (following up to max_redirects)."""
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
                raise RuntimeError(f"HTTP {redir.status} redirect missing Location at {current_url}")
            next_url = _normalize_redirect_url(current_url, redir.location)
            if next_url in visited:
                raise RuntimeError(f"Redirect loop detected at {next_url}")
            visited.add(next_url)
            current_url = next_url
            time.sleep(0.5)
        except urllib.error.HTTPError as err:
            raw_bytes = err.read()
            if err.headers.get("Content-Encoding", "").lower() == "gzip":
                raw_bytes = gzip.decompress(raw_bytes)
            body = raw_bytes.decode("utf-8", errors="replace")
            if err.code in (403, 429):
                raise AccessRestrictedError(f"HTTP {err.code} received at {current_url}; stopping respectfully.")
            if 500 <= err.code < 600:
                raise urllib.error.URLError(f"HTTP {err.code} server error")
            return HttpResponse(current_url, err.code, body)

    raise RuntimeError(f"Exceeded max redirects ({max_redirects}) for {url}")


def extract_next_data(html: str) -> dict[str, Any]:
    """Parse Next.js `__NEXT_DATA__` JSON from an HTML page."""
    lowered = html[:4000].lower()
    if any(marker in lowered for marker in ("captcha", "cf-challenge", "verify you are human")):
        raise AccessRestrictedError("Anti-bot/CAPTCHA challenge detected; stopping immediately.")
    soup = BeautifulSoup(html, "html.parser")
    script = soup.find("script", id="__NEXT_DATA__")
    if not script or not script.string:
        return {}
    return json.loads(script.string)


def parse_category_page(html: str) -> tuple[list[dict[str, Any]], int | None]:
    """Extract `newHits` listing summaries and `totalHitsCount` from a category page."""
    data = extract_next_data(html)
    action = data.get("props", {}).get("pageProps", {}).get("searchedListingsAction", {})
    hits = action.get("newHits")
    if not isinstance(hits, list):
        hits = []
    total_count = action.get("totalHitsCount")
    return hits, total_count


def parse_detail_page(
    html: str,
    fallback_summary: dict[str, Any],
    collection_date: str,
    unmapped_labels: set[str],
) -> CarListingRecord | None:
    """Extract a validated non-PII CarListingRecord from an item detail page."""
    data = extract_next_data(html)
    ad_details = data.get("props", {}).get("pageProps", {}).get("adDetails")
    if not isinstance(ad_details, dict) or not ad_details.get("id"):
        return None

    # Ignore deleted ads if flagged
    if ad_details.get("deleted") is True:
        return None

    fields: dict[str, Any] = {}
    for param in ad_details.get("adParams") or []:
        if not isinstance(param, dict):
            continue
        label = str(param.get("label", "")).strip()
        value = param.get("value")
        if label in AD_PARAM_MAP:
            fields[AD_PARAM_MAP[label]] = sanitize_text(value)
        elif label and label not in IGNORED_AD_PARAM_LABELS:
            unmapped_labels.add(label)

    location = ad_details.get("location") or fallback_summary.get("location") or {}
    governorate = sanitize_text(location.get("governorate")) if isinstance(location, dict) else None

    raw_price = ad_details.get("price", fallback_summary.get("price"))
    try:
        price_tnd = float(raw_price) if raw_price is not None else None
    except (TypeError, ValueError):
        price_tnd = None

    return CarListingRecord(
        listing_id=str(ad_details["id"]),
        source="tayara.tn",
        collection_date=collection_date,
        title=sanitize_text(ad_details.get("title") or fallback_summary.get("title")),
        brand=fields.get("brand"),
        model=fields.get("model"),
        year=fields.get("year"),
        mileage_km=fields.get("mileage_km"),
        fuel=fields.get("fuel"),
        transmission=fields.get("transmission"),
        horsepower_cv=fields.get("horsepower_cv"),
        engine_capacity=fields.get("engine_capacity"),
        body_type=fields.get("body_type"),
        condition=fields.get("condition"),
        governorate=governorate,
        price_tnd=price_tnd,
    )


def save_csv(records: list[dict[str, Any]], output_path: Path) -> None:
    """Persist collected rows with fixed column order."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    df = pd.DataFrame(records, columns=SCHEMA_COLUMNS)
    df.to_csv(output_path, index=False, encoding="utf-8-sig")


def save_metadata(
    meta_path: Path,
    *,
    output_path: Path,
    target_count: int | None,
    records: list[dict[str, Any]],
    pages_fetched: int,
    last_page_fetched: int,
    total_hits_reported: int | None,
    errors: list[dict[str, str]],
    unmapped_labels: set[str],
) -> None:
    """Write collection audit metadata and missing-value summary."""
    df = pd.DataFrame(records, columns=SCHEMA_COLUMNS)
    missing_counts = {col: int(df[col].isna().sum()) for col in SCHEMA_COLUMNS} if not df.empty else {}
    metadata = {
        "collection_date": current_utc_date(),
        "source": "tayara.tn",
        "collection_method": "polite_ssr_next_data_fetch",
        "output_file": str(output_path),
        "requested_target_count": target_count if target_count is not None else "all",
        "collected_count": len(records),
        "pages_fetched": pages_fetched,
        "last_page_fetched": last_page_fetched,
        "total_hits_reported_by_site": total_hits_reported,
        "errors_count": len(errors),
        "errors": errors[:200],
        "unmapped_ad_param_labels": sorted(unmapped_labels),
        "missing_value_counts": missing_counts,
    }
    meta_path.parent.mkdir(parents=True, exist_ok=True)
    meta_path.write_text(json.dumps(metadata, indent=2, ensure_ascii=False), encoding="utf-8")


def print_pilot_summary(records: list[dict[str, Any]], unmapped_labels: set[str]) -> None:
    """Display coverage and quality stats to verify the collected sample."""
    df = pd.DataFrame(records, columns=SCHEMA_COLUMNS)
    print("\n=== COLLECTION SUMMARY ===")
    print(f"Total rows collected: {len(df)}")
    if df.empty:
        return
    prices = pd.to_numeric(df["price_tnd"], errors="coerce")
    print(f"Unique listing_ids:   {df['listing_id'].nunique()}")
    print(f"Unique brands:        {df['brand'].dropna().nunique()}")
    print(f"Unique models:        {df['model'].dropna().nunique()}")
    print(f"Unique governorates:  {df['governorate'].dropna().nunique()}")
    print(f"Zero prices (== 0):   {int((prices == 0).sum())}")
    print("\nMissing values per column:")
    print(df.isna().sum().to_string())
    if unmapped_labels:
        print("\nUnmapped adParams labels discovered:", sorted(unmapped_labels))


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Polite Tayara.tn public car listing collector.")
    parser.add_argument(
        "--target-count",
        type=int,
        default=150,
        help="Number of listings to collect (default: 150; ignored if --collect-all is set).",
    )
    parser.add_argument(
        "--collect-all",
        action="store_true",
        help="Collect all available pages until pagination ends.",
    )
    parser.add_argument(
        "--start-page",
        type=int,
        default=None,
        help="Starting category page number (default: 1, or last_page_fetched when using --resume).",
    )
    parser.add_argument(
        "--max-pages",
        type=int,
        default=None,
        help="Safety cap on category pages fetched (default: 20, or 350 with --collect-all).",
    )
    parser.add_argument("--delay", type=float, default=1.5, help="Seconds to wait between requests (min 1.0).")
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("data/raw/used_cars_pilot.csv"),
        help="Output CSV path (default: data/raw/used_cars_pilot.csv).",
    )
    parser.add_argument(
        "--resume",
        action="store_true",
        help="Resume and append new unseen listing_ids to an existing CSV.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    delay = max(args.delay, 1.0)
    target_count: int | None = None if args.collect_all or args.target_count <= 0 else args.target_count
    max_pages = args.max_pages if args.max_pages is not None else (350 if target_count is None else 20)
    output_path: Path = args.output
    meta_path = output_path.with_name(f"{output_path.stem}_metadata.json")

    records: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    errors: list[dict[str, str]] = []
    unmapped_labels: set[str] = set()
    pages_fetched = 0
    last_page_fetched = 0
    total_hits_reported: int | None = None

    if output_path.exists():
        if not args.resume:
            raise FileExistsError(
                f"{output_path} already exists. Refusing to overwrite preserved raw data. "
                "Use --resume to append unseen IDs or choose a new --output path."
            )
        existing_df = pd.read_csv(output_path, dtype=str)
        records = existing_df.to_dict(orient="records")
        seen_ids = set(existing_df["listing_id"].dropna().astype(str))
        if meta_path.exists():
            prev_meta = json.loads(meta_path.read_text(encoding="utf-8"))
            last_page_fetched = int(prev_meta.get("last_page_fetched", 0) or 0)
            pages_fetched = int(prev_meta.get("pages_fetched", 0) or 0)
            total_hits_reported = prev_meta.get("total_hits_reported_by_site")
            errors = list(prev_meta.get("errors", []))
            unmapped_labels = set(prev_meta.get("unmapped_ad_param_labels", []))
        logger.info("Resuming from %s (%d existing listings, last_page=%d).", output_path, len(records), last_page_fetched)

    start_page = args.start_page if args.start_page is not None else (max(1, last_page_fetched) if args.resume and last_page_fetched > 0 else 1)
    collection_date = current_utc_date()

    def target_reached() -> bool:
        return target_count is not None and len(records) >= target_count

    try:
        for page in range(start_page, start_page + max_pages):
            if target_reached():
                break

            page_url = BASE_CATEGORY_URL if page == 1 else f"{BASE_CATEGORY_URL}?page={page}"
            logger.info("Fetching category page %d: %s", page, page_url)
            try:
                cat_resp = safe_get(page_url)
            except AccessRestrictedError:
                raise
            except Exception as exc:
                logger.warning("Failed category page %d: %s", page, exc)
                errors.append({"url": page_url, "error": str(exc)})
                time.sleep(delay)
                continue

            pages_fetched += 1
            last_page_fetched = page
            if cat_resp.status >= 400:
                logger.warning("Category page %d returned HTTP %s", page, cat_resp.status)
                errors.append({"url": page_url, "error": f"HTTP {cat_resp.status}"})
                break

            hits, total_count = parse_category_page(cat_resp.text)
            if total_hits_reported is None and total_count is not None:
                total_hits_reported = int(total_count)
            if not hits:
                logger.info("No more hits on page %d; stopping pagination.", page)
                break

            for summary in hits:
                if target_reached():
                    break
                ad_id = str(summary.get("id", "")).strip()
                if not ad_id or ad_id in seen_ids:
                    continue

                time.sleep(delay)
                detail_url = ITEM_URL_TEMPLATE.format(listing_id=ad_id)
                try:
                    detail_resp = safe_get(detail_url)
                    if detail_resp.status >= 400:
                        errors.append({"url": detail_url, "error": f"HTTP {detail_resp.status}"})
                        continue
                    record = parse_detail_page(
                        detail_resp.text,
                        fallback_summary=summary,
                        collection_date=collection_date,
                        unmapped_labels=unmapped_labels,
                    )
                    if record is None:
                        errors.append({"url": detail_url, "error": "Missing adDetails or deleted listing"})
                        continue
                    records.append(record.to_dict())
                    seen_ids.add(ad_id)
                    if len(records) % 25 == 0:
                        save_csv(records, output_path)
                        save_metadata(
                            meta_path,
                            output_path=output_path,
                            target_count=target_count,
                            records=records,
                            pages_fetched=pages_fetched,
                            last_page_fetched=last_page_fetched,
                            total_hits_reported=total_hits_reported,
                            errors=errors,
                            unmapped_labels=unmapped_labels,
                        )
                        goal_label = str(target_count) if target_count is not None else f"~{total_hits_reported or 'all'}"
                        logger.info("Checkpoint saved: %d / %s listings (page %d)", len(records), goal_label, page)
                except AccessRestrictedError:
                    raise
                except Exception as exc:
                    logger.warning("Error parsing %s: %s", detail_url, exc)
                    errors.append({"url": detail_url, "error": str(exc)})

            time.sleep(delay)

    except AccessRestrictedError as exc:
        logger.error("Collection halted safely: %s", exc)
        errors.append({"url": "halted", "error": str(exc)})
    except KeyboardInterrupt:
        logger.warning("Interrupted by user; saving collected progress so far.")
    finally:
        if records:
            save_csv(records, output_path)
            save_metadata(
                meta_path,
                output_path=output_path,
                target_count=target_count,
                records=records,
                pages_fetched=pages_fetched,
                last_page_fetched=last_page_fetched,
                total_hits_reported=total_hits_reported,
                errors=errors,
                unmapped_labels=unmapped_labels,
            )
            logger.info("Saved %d records to %s and metadata to %s", len(records), output_path, meta_path)
        print_pilot_summary(records, unmapped_labels)


if __name__ == "__main__":
    main()

"""Dataset schema and safety/privacy helpers for Phase 2 collection.

Focuses strictly on useful ML features for Tunisian used-car price prediction
plus minimal audit identifiers required for deduplication and raw data provenance.
No personal or seller contact information is ever retained.
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from typing import Optional

# Core ML features + minimal audit/provenance columns
SCHEMA_COLUMNS = [
    # Minimal audit & deduplication columns (never used directly as ML features)
    "listing_id",
    "source",
    "collection_date",
    # Sanitized headline kept strictly to recover missing brand/model in Phase 4 cleaning
    "title",
    # Core vehicle features for price prediction
    "brand",
    "model",
    "year",
    "mileage_km",
    "fuel",
    "transmission",
    "horsepower_cv",
    "engine_capacity",
    # Optional vehicle/regional features (tested in Phase 5 feature selection)
    "body_type",
    "condition",
    "governorate",
    # Target variable
    "price_tnd",
]

# Patterns for redacting accidental Tunisian phone numbers in titles
_PHONE_PATTERN = re.compile(r"(?:\+?216[\s.-]?)?(?:\d[\s.-]?){8}")


@dataclass
class CarListingRecord:
    """Validated non-PII representation of a public used-car listing."""

    listing_id: str
    source: str
    collection_date: str
    title: Optional[str] = None
    brand: Optional[str] = None
    model: Optional[str] = None
    year: Optional[str] = None
    mileage_km: Optional[str] = None
    fuel: Optional[str] = None
    transmission: Optional[str] = None
    horsepower_cv: Optional[str] = None
    engine_capacity: Optional[str] = None
    body_type: Optional[str] = None
    condition: Optional[str] = None
    governorate: Optional[str] = None
    price_tnd: Optional[float] = None

    def to_dict(self) -> dict:
        """Return a dict matching SCHEMA_COLUMNS."""
        data = asdict(self)
        return {col: data.get(col) for col in SCHEMA_COLUMNS}


def current_utc_date() -> str:
    """Return today's date in ISO-8601 format (YYYY-MM-DD)."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def sanitize_text(value: Optional[str]) -> Optional[str]:
    """Strip extra whitespace and redact any phone-like digit sequences."""
    if value is None:
        return None
    cleaned = _PHONE_PATTERN.sub("[REDACTED]", str(value))
    cleaned = " ".join(cleaned.split())
    return cleaned or None

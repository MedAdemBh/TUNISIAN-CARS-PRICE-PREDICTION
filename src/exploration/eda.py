"""Phase 3 — Exploratory Data Analysis (EDA) for raw Tunisian used-car listings.

Inspects the raw dataset *without modifying it*, diagnoses data-quality issues
(missing values, duplicates, zero/shorthand/outlier prices, malformed years and
mileages, inconsistent brand/model naming), saves Matplotlib/Seaborn charts, and
writes a structured Markdown + JSON report to ``reports/data_exploration/``.
"""

from __future__ import annotations

import argparse
import json
import logging
from datetime import datetime, timezone
from pathlib import Path
import sys
from typing import Any

import matplotlib

matplotlib.use("Agg")  # Non-interactive backend for reliable script execution
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
)
logger = logging.getLogger(__name__)

DEFAULT_RAW_PATH = Path("data/raw/used_cars_raw.csv")
DEFAULT_PILOT_PATH = Path("data/raw/used_cars_pilot.csv")
DEFAULT_OUTPUT_DIR = Path("reports/data_exploration")


def resolve_input_path(explicit_path: Path | None) -> Path:
    """Choose raw dataset path, falling back to pilot data if full scrape is absent."""
    if explicit_path is not None:
        if not explicit_path.exists():
            raise FileNotFoundError(f"Input file not found: {explicit_path}")
        return explicit_path
    if DEFAULT_RAW_PATH.exists():
        return DEFAULT_RAW_PATH
    if DEFAULT_PILOT_PATH.exists():
        logger.info(
            "Full raw dataset not found at %s; using pilot dataset %s.",
            DEFAULT_RAW_PATH,
            DEFAULT_PILOT_PATH,
        )
        return DEFAULT_PILOT_PATH
    raise FileNotFoundError(
        f"Neither {DEFAULT_RAW_PATH} nor {DEFAULT_PILOT_PATH} exists."
    )


def parse_numeric_series(series: pd.Series) -> pd.Series:
    """Coerce a raw string/mixed series to numeric without mutating the source."""
    return pd.to_numeric(series, errors="coerce")


def diagnose_raw_dataset(df: pd.DataFrame) -> dict[str, Any]:
    """Compute comprehensive data-quality diagnostics on the raw DataFrame."""
    total_rows = int(len(df))
    current_year = datetime.now(timezone.utc).year

    # 1. Missing values
    missing_counts = {col: int(df[col].isna().sum()) for col in df.columns}
    missing_pct = {
        col: round(float(df[col].isna().mean() * 100), 2) for col in df.columns
    }

    # 2. Duplicates
    dup_listing_id = (
        int(df["listing_id"].duplicated().sum()) if "listing_id" in df.columns else 0
    )
    dedup_subset = [
        c for c in ["brand", "model", "year", "mileage_km", "price_tnd"] if c in df.columns
    ]
    dup_content = (
        int(df.duplicated(subset=dedup_subset, keep="first").sum())
        if dedup_subset
        else 0
    )

    # 3. Price diagnostics
    prices = parse_numeric_series(df["price_tnd"]) if "price_tnd" in df.columns else pd.Series(dtype=float)
    price_missing = int(prices.isna().sum())
    price_zero = int((prices == 0).sum())
    price_negative = int((prices < 0).sum())
    price_shorthand_low = int(((prices > 0) & (prices < 1000)).sum())
    price_suspicious_low = int(((prices >= 1000) & (prices < 5000)).sum())
    price_suspicious_high = int((prices > 500_000).sum())
    realistic_prices = prices[(prices >= 5000) & (prices <= 500_000)]

    # 4. Year diagnostics
    years_raw = df["year"] if "year" in df.columns else pd.Series(dtype=object)
    years_num = parse_numeric_series(years_raw)
    year_missing = int(years_raw.isna().sum())
    year_non_numeric = int((years_raw.notna() & years_num.isna()).sum())
    year_out_of_range = int(
        ((years_num < 1980) | (years_num > current_year + 1)).sum()
    )
    year_month_format = int(
        years_raw.dropna().astype(str).str.match(r"^\d{1,2}\.\d{4}$").sum()
    )

    # 5. Mileage diagnostics
    mileage_raw = df["mileage_km"] if "mileage_km" in df.columns else pd.Series(dtype=object)
    mileage_num = parse_numeric_series(mileage_raw)
    mileage_missing = int(mileage_raw.isna().sum())
    mileage_non_numeric = int((mileage_raw.notna() & mileage_num.isna()).sum())
    mileage_dot_thousands = int(
        mileage_raw.dropna().astype(str).str.match(r"^\d{1,3}\.\d{3}$").sum()
    )
    mileage_shorthand_low = int(((mileage_num > 0) & (mileage_num < 1000)).sum())
    mileage_extreme_high = int((mileage_num > 600_000).sum())

    # 6. Brand & model consistency
    brand_nunique_raw = int(df["brand"].nunique(dropna=True)) if "brand" in df.columns else 0
    brand_nunique_norm = (
        int(df["brand"].dropna().astype(str).str.strip().str.lower().nunique())
        if "brand" in df.columns
        else 0
    )
    model_nunique_raw = int(df["model"].nunique(dropna=True)) if "model" in df.columns else 0
    model_nunique_norm = (
        int(
            df["model"]
            .dropna()
            .astype(str)
            .str.strip()
            .str.lower()
            .str.replace(r"[\s\-]+", "", regex=True)
            .nunique()
        )
        if "model" in df.columns
        else 0
    )

    # 7. Categorical summaries
    top_brands = (
        df["brand"].dropna().value_counts().head(15).to_dict()
        if "brand" in df.columns
        else {}
    )
    top_models = (
        df["model"].dropna().value_counts().head(15).to_dict()
        if "model" in df.columns
        else {}
    )
    fuel_counts = (
        df["fuel"].fillna("Missing").value_counts().to_dict()
        if "fuel" in df.columns
        else {}
    )
    transmission_counts = (
        df["transmission"].fillna("Missing").value_counts().to_dict()
        if "transmission" in df.columns
        else {}
    )
    governorate_counts = (
        df["governorate"].fillna("Missing").value_counts().to_dict()
        if "governorate" in df.columns
        else {}
    )

    price_stats = {}
    if len(realistic_prices) > 0:
        price_stats = {
            "count_realistic_5k_500k": int(len(realistic_prices)),
            "min_tnd": round(float(realistic_prices.min()), 2),
            "median_tnd": round(float(realistic_prices.median()), 2),
            "mean_tnd": round(float(realistic_prices.mean()), 2),
            "max_tnd": round(float(realistic_prices.max()), 2),
            "std_tnd": round(float(realistic_prices.std()), 2),
        }

    return {
        "total_listings": total_rows,
        "columns": list(df.columns),
        "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "missing_counts": missing_counts,
        "missing_pct": missing_pct,
        "duplicates": {
            "exact_listing_id_duplicates": dup_listing_id,
            "content_duplicates": dup_content,
        },
        "price_issues": {
            "missing": price_missing,
            "zero": price_zero,
            "negative": price_negative,
            "shorthand_under_1000": price_shorthand_low,
            "suspicious_1000_to_4999": price_suspicious_low,
            "suspicious_over_500k": price_suspicious_high,
        },
        "realistic_price_stats": price_stats,
        "year_issues": {
            "missing": year_missing,
            "non_numeric": year_non_numeric,
            "month_dot_year_format": year_month_format,
            "out_of_range_lt1980_or_future": year_out_of_range,
        },
        "mileage_issues": {
            "missing": mileage_missing,
            "non_numeric": mileage_non_numeric,
            "dot_thousands_format": mileage_dot_thousands,
            "shorthand_under_1000": mileage_shorthand_low,
            "extreme_over_600k": mileage_extreme_high,
        },
        "consistency": {
            "brand_unique_raw": brand_nunique_raw,
            "brand_unique_normalized": brand_nunique_norm,
            "model_unique_raw": model_nunique_raw,
            "model_unique_normalized": model_nunique_norm,
        },
        "distributions": {
            "top_brands": top_brands,
            "top_models": top_models,
            "fuel": fuel_counts,
            "transmission": transmission_counts,
            "governorate": governorate_counts,
        },
    }


def generate_charts(df: pd.DataFrame, output_dir: Path) -> list[str]:
    """Create and save Matplotlib/Seaborn EDA charts."""
    sns.set_theme(style="whitegrid", palette="deep")
    saved_files: list[str] = []

    # 1. Missing values chart
    missing_pct = (df.isna().mean() * 100).sort_values(ascending=True)
    fig, ax = plt.subplots(figsize=(9, 5.5))
    colors = ["#d9534f" if v > 0 else "#5cb85c" for v in missing_pct.values]
    missing_pct.plot(kind="barh", ax=ax, color=colors)
    ax.set_title("Missing Values by Column (%) — Raw Dataset", fontsize=13, fontweight="bold")
    ax.set_xlabel("Missing Percentage (%)")
    ax.set_ylabel("Column")
    for idx, val in enumerate(missing_pct.values):
        ax.text(val + 0.3, idx, f"{val:.1f}%", va="center", fontsize=8.5)
    plt.tight_layout()
    p1 = output_dir / "01_missing_values.png"
    fig.savefig(p1, dpi=150)
    plt.close(fig)
    saved_files.append(p1.name)

    # 2. Price distribution (Raw vs Realistic 5k–500k TND)
    prices = parse_numeric_series(df["price_tnd"]).dropna()
    realistic = prices[(prices >= 5000) & (prices <= 500_000)]

    fig, axes = plt.subplots(1, 2, figsize=(12, 4.8))
    sns.histplot(prices, bins=30, ax=axes[0], color="#4c72b0", kde=False)
    axes[0].set_title("Raw Price Distribution (All Non-Null Values)")
    axes[0].set_xlabel("Raw price_tnd")
    axes[0].set_ylabel("Count")

    if len(realistic) > 0:
        sns.histplot(realistic, bins=25, ax=axes[1], color="#2a9d8f", kde=True)
        axes[1].set_title("Price Distribution (5,000 – 500,000 TND)")
        axes[1].set_xlabel("Price (TND)")
        axes[1].set_ylabel("Count")
    else:
        axes[1].text(0.5, 0.5, "No prices in 5k–500k range", ha="center", va="center")
    plt.tight_layout()
    p2 = output_dir / "02_price_distribution.png"
    fig.savefig(p2, dpi=150)
    plt.close(fig)
    saved_files.append(p2.name)

    # 3. Top Brands & Models
    fig, axes = plt.subplots(1, 2, figsize=(13, 5))
    top_brands = df["brand"].dropna().value_counts().head(12)
    sns.barplot(x=top_brands.values, y=top_brands.index, ax=axes[0], color="#3b7ddd")
    axes[0].set_title("Top Car Brands (Raw)")
    axes[0].set_xlabel("Listings")
    axes[0].set_ylabel("Brand")

    top_models = df["model"].dropna().value_counts().head(12)
    sns.barplot(x=top_models.values, y=top_models.index, ax=axes[1], color="#e76f51")
    axes[1].set_title("Top Car Models (Raw)")
    axes[1].set_xlabel("Listings")
    axes[1].set_ylabel("Model")
    plt.tight_layout()
    p3 = output_dir / "03_top_brands_models.png"
    fig.savefig(p3, dpi=150)
    plt.close(fig)
    saved_files.append(p3.name)

    # 4. Year & Mileage distribution (numeric parseable values)
    years = parse_numeric_series(df["year"]).dropna()
    years = years[(years >= 1980) & (years <= datetime.now(timezone.utc).year + 1)]
    mileages = parse_numeric_series(df["mileage_km"]).dropna()
    mileages_realistic = mileages[(mileages >= 1000) & (mileages <= 600_000)]

    fig, axes = plt.subplots(1, 2, figsize=(12, 4.8))
    if len(years) > 0:
        sns.histplot(years, bins=20, ax=axes[0], color="#264653")
    axes[0].set_title("Manufacturing Year Distribution (Numeric 1980+)")
    axes[0].set_xlabel("Year")
    axes[0].set_ylabel("Count")

    if len(mileages_realistic) > 0:
        sns.histplot(mileages_realistic, bins=25, ax=axes[1], color="#f4a261", kde=True)
    axes[1].set_title("Mileage Distribution (1,000 – 600,000 km)")
    axes[1].set_xlabel("Mileage (km)")
    axes[1].set_ylabel("Count")
    plt.tight_layout()
    p4 = output_dir / "04_year_mileage_distribution.png"
    fig.savefig(p4, dpi=150)
    plt.close(fig)
    saved_files.append(p4.name)

    # 5. Fuel, Transmission & Top Governorates
    fig, axes = plt.subplots(1, 3, figsize=(15, 4.8))
    fuel_vc = df["fuel"].fillna("Missing").value_counts()
    sns.barplot(x=fuel_vc.values, y=fuel_vc.index, ax=axes[0], color="#457b9d")
    axes[0].set_title("Fuel Type")
    axes[0].set_xlabel("Listings")

    trans_vc = df["transmission"].fillna("Missing").value_counts()
    sns.barplot(x=trans_vc.values, y=trans_vc.index, ax=axes[1], color="#1d3557")
    axes[1].set_title("Transmission")
    axes[1].set_xlabel("Listings")

    gov_vc = df["governorate"].fillna("Missing").value_counts().head(10)
    sns.barplot(x=gov_vc.values, y=gov_vc.index, ax=axes[2], color="#2a9d8f")
    axes[2].set_title("Top 10 Governorates")
    axes[2].set_xlabel("Listings")
    plt.tight_layout()
    p5 = output_dir / "05_fuel_transmission_governorate.png"
    fig.savefig(p5, dpi=150)
    plt.close(fig)
    saved_files.append(p5.name)

    return saved_files


def write_markdown_report(
    summary: dict[str, Any], input_path: Path, charts: list[str], output_path: Path
) -> None:
    """Write a human-readable Phase 3 EDA report in Markdown."""
    p_iss = summary["price_issues"]
    y_iss = summary["year_issues"]
    m_iss = summary["mileage_issues"]
    dups = summary["duplicates"]
    cons = summary["consistency"]
    r_stats = summary["realistic_price_stats"]

    lines = [
        "# Phase 3 — Raw Dataset Exploration Report",
        "",
        f"- **Source file:** `{input_path.as_posix()}`",
        f"- **Generated (UTC):** {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')}",
        f"- **Total raw listings:** **{summary['total_listings']}**",
        "",
        "## 1. Missing Values & Data Types",
        "",
        "| Column | Raw Dtype | Missing Count | Missing (%) |",
        "|---|---|---:|---:|",
    ]
    for col in summary["columns"]:
        lines.append(
            f"| `{col}` | `{summary['dtypes'][col]}` | "
            f"{summary['missing_counts'][col]} | {summary['missing_pct'][col]:.2f}% |"
        )

    lines.extend(
        [
            "",
            "## 2. Duplicate Analysis",
            "",
            f"- Exact `listing_id` duplicates: **{dups['exact_listing_id_duplicates']}**",
            f"- Potential content duplicates (same brand, model, year, mileage, price): **{dups['content_duplicates']}**",
            "",
            "## 3. Price Quality Issues (`price_tnd`)",
            "",
            f"- Missing prices: **{p_iss['missing']}**",
            f"- Zero prices (`0.0` — typically 'contact seller'): **{p_iss['zero']}**",
            f"- Negative prices: **{p_iss['negative']}**",
            f"- Shorthand prices (`0 < price < 1,000`, e.g., `45` for `45,000 TND`): **{p_iss['shorthand_under_1000']}**",
            f"- Suspiciously low prices (`1,000 <= price < 5,000`): **{p_iss['suspicious_1000_to_4999']}**",
            f"- Suspiciously high prices (`> 500,000 TND`): **{p_iss['suspicious_over_500k']}**",
            "",
        ]
    )

    if r_stats:
        lines.extend(
            [
                "### Realistic Price Summary (5,000 – 500,000 TND)",
                f"- Count: **{r_stats['count_realistic_5k_500k']}**",
                f"- Min: **{r_stats['min_tnd']:,.0f} TND** | Median: **{r_stats['median_tnd']:,.0f} TND** | "
                f"Mean: **{r_stats['mean_tnd']:,.0f} TND** | Max: **{r_stats['max_tnd']:,.0f} TND**",
                "",
            ]
        )

    lines.extend(
        [
            "## 4. Year & Mileage Quality Issues",
            "",
            "### Manufacturing Year (`year`)",
            f"- Missing: **{y_iss['missing']}**",
            f"- Non-numeric entries: **{y_iss['non_numeric']}** (includes `MM.YYYY` format: **{y_iss['month_dot_year_format']}**)",
            f"- Out-of-range (`< 1980` or future): **{y_iss['out_of_range_lt1980_or_future']}**",
            "",
            "### Mileage (`mileage_km`)",
            f"- Missing: **{m_iss['missing']}**",
            f"- Non-numeric entries (e.g., `120.000` dot-thousands): **{m_iss['non_numeric']}** (`MM.DDD` pattern: **{m_iss['dot_thousands_format']}**)",
            f"- Shorthand values (`0 < km < 1,000`, e.g., `160` for `160,000 km`): **{m_iss['shorthand_under_1000']}**",
            f"- Extreme values (`> 600,000 km`): **{m_iss['extreme_over_600k']}**",
            "",
            "## 5. Brand & Model Naming Consistency",
            "",
            f"- Unique raw brands: **{cons['brand_unique_raw']}** (normalized lowercase/trimmed: **{cons['brand_unique_normalized']}**)",
            f"- Unique raw models: **{cons['model_unique_raw']}** (normalized spacing/hyphens: **{cons['model_unique_normalized']}**)",
            "",
            "## 6. Generated Visualizations",
            "",
        ]
    )
    for chart in charts:
        lines.append(f"- `{chart}`")

    output_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def run_eda(input_path: Path | None = None, output_dir: Path = DEFAULT_OUTPUT_DIR) -> dict[str, Any]:
    """Run full Phase 3 EDA on the raw dataset."""
    resolved_input = resolve_input_path(input_path)
    output_dir.mkdir(parents=True, exist_ok=True)

    logger.info("Loading raw dataset from %s (read-only)...", resolved_input)
    df = pd.read_csv(resolved_input)

    summary = diagnose_raw_dataset(df)
    summary["source_file"] = resolved_input.as_posix()

    charts = generate_charts(df, output_dir)
    summary["charts"] = charts

    json_path = output_dir / "eda_summary.json"
    json_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")

    md_path = output_dir / "eda_report.md"
    write_markdown_report(summary, resolved_input, charts, md_path)

    logger.info("EDA complete. Report written to %s", md_path)
    return summary


def main() -> int:
    parser = argparse.ArgumentParser(description="Phase 3: Raw dataset EDA")
    parser.add_argument(
        "--input",
        type=Path,
        default=None,
        help="Path to raw CSV (defaults to data/raw/used_cars_raw.csv or pilot).",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help="Directory for EDA charts and reports.",
    )
    args = parser.parse_args()
    run_eda(args.input, args.output_dir)
    return 0


if __name__ == "__main__":
    sys.exit(main())

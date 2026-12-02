# Phase 3 — Raw Dataset Exploration Report

- **Source file:** `data/raw/used_cars_pilot.csv`
- **Generated (UTC):** 2026-12-02 15:15:06
- **Total raw listings:** **150**

## 1. Missing Values & Data Types

| Column | Raw Dtype | Missing Count | Missing (%) |
|---|---|---:|---:|
| `listing_id` | `str` | 0 | 0.00% |
| `source` | `str` | 0 | 0.00% |
| `collection_date` | `str` | 0 | 0.00% |
| `title` | `str` | 0 | 0.00% |
| `brand` | `str` | 3 | 2.00% |
| `model` | `str` | 10 | 6.67% |
| `year` | `float64` | 4 | 2.67% |
| `mileage_km` | `float64` | 7 | 4.67% |
| `fuel` | `str` | 6 | 4.00% |
| `transmission` | `str` | 0 | 0.00% |
| `horsepower_cv` | `str` | 14 | 9.33% |
| `engine_capacity` | `str` | 12 | 8.00% |
| `body_type` | `str` | 16 | 10.67% |
| `condition` | `str` | 4 | 2.67% |
| `governorate` | `str` | 6 | 4.00% |
| `price_tnd` | `float64` | 0 | 0.00% |

## 2. Duplicate Analysis

- Exact `listing_id` duplicates: **0**
- Potential content duplicates (same brand, model, year, mileage, price): **4**

## 3. Price Quality Issues (`price_tnd`)

- Missing prices: **0**
- Zero prices (`0.0` — typically 'contact seller'): **37**
- Negative prices: **0**
- Shorthand prices (`0 < price < 1,000`, e.g., `45` for `45,000 TND`): **33**
- Suspiciously low prices (`1,000 <= price < 5,000`): **2**
- Suspiciously high prices (`> 500,000 TND`): **1**

### Realistic Price Summary (5,000 – 500,000 TND)
- Count: **77**
- Min: **12,000 TND** | Median: **40,500 TND** | Mean: **47,221 TND** | Max: **269,900 TND**

## 4. Year & Mileage Quality Issues

### Manufacturing Year (`year`)
- Missing: **4**
- Non-numeric entries: **0** (includes `MM.YYYY` format: **1**)
- Out-of-range (`< 1980` or future): **1**

### Mileage (`mileage_km`)
- Missing: **7**
- Non-numeric entries (e.g., `120.000` dot-thousands): **0** (`MM.DDD` pattern: **0**)
- Shorthand values (`0 < km < 1,000`, e.g., `160` for `160,000 km`): **39**
- Extreme values (`> 600,000 km`): **1**

## 5. Brand & Model Naming Consistency

- Unique raw brands: **31** (normalized lowercase/trimmed: **31**)
- Unique raw models: **87** (normalized spacing/hyphens: **87**)

## 6. Generated Visualizations

- `01_missing_values.png`
- `02_price_distribution.png`
- `03_top_brands_models.png`
- `04_year_mileage_distribution.png`
- `05_fuel_transmission_governorate.png`

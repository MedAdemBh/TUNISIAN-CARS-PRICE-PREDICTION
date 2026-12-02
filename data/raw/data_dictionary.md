# Data Dictionary — `data/raw/used_cars_raw.csv`

This schema stores **only useful ML features** and the **minimum audit IDs** needed for deduplication and raw-data provenance. No personal information (seller names, phone numbers, emails, street addresses) is collected.

| Column | Role | Raw Type | Description |
|---|---|---|---|
| `listing_id` | Audit / Dedup | string | Unique listing identifier from `tayara.tn` (used to detect duplicates & prevent train/test leakage; **not** used as an ML feature). |
| `source` | Audit | string | Marketplace source (`tayara.tn`). |
| `collection_date` | Audit | string | UTC date the listing was collected (`YYYY-MM-DD`). |
| `title` | Cleaning Helper | string | Phone-redacted listing title, kept strictly to recover missing `brand`/`model` when sellers omit them in `adParams`. |
| `brand` | Core ML Feature | string | Car manufacturer (`Marque` from `adParams`). |
| `model` | Core ML Feature | string | Car model (`Modèle` from `adParams`). |
| `year` | Core ML Feature | string/int | Manufacturing / registration year (`Année` from `adParams`). |
| `mileage_km` | Core ML Feature | string/float | Odometer reading (`Kilométrage` from `adParams`). Kept raw for Phase 3/4 anomaly inspection. |
| `fuel` | Core ML Feature | string | Fuel type (`Carburant` from `adParams`). |
| `transmission` | Core ML Feature | string | Gearbox type (`Boite` from `adParams`). |
| `horsepower_cv` | Core ML Feature | string/float | Fiscal horsepower (`Puissance fiscale` in CV from `adParams`). |
| `engine_capacity` | Core ML Feature | string | Engine displacement (`Cylindrée` from `adParams`, e.g., `1.6L`). |
| `body_type` | Optional ML Feature | string | Body style (`Type de carrosserie` from `adParams`). |
| `condition` | Optional ML Feature | string | Vehicle condition (`Etat du véhicule` from `adParams`). |
| `governorate` | Optional ML Feature | string | Tunisian governorate (`location.governorate`). Tested in Phase 5 feature selection. |
| `price_tnd` | **Target (`y`)** | float | Raw listed price from Tayara in TND (kept as-is, including `0` or shorthand values like `82`, for Phase 3/4 cleaning analysis). |

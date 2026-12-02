# Tunisian Used-Car Price Prediction & Car Recognition

A machine learning and computer vision project predicting used-car market prices in Tunisia (TND / DT) using real Tunisian marketplace listings.

## Project Structure

```text
tnCarPredection/
├── data/
│   ├── raw/                  # Immutable raw collected dataset & metadata
│   ├── processed/            # Cleaned dataset & cleaning audit logs
│   └── images/               # Vehicle images (if collected with permission)
├── notebooks/                # Exploratory and experimental notebooks
├── src/
│   ├── collection/           # Phase 2: Dataset schema, inspection, & collection
│   ├── cleaning/             # Phase 4: Data cleaning pipeline
│   ├── preprocessing/        # Phase 5: Feature engineering & pipeline
│   ├── models/               # Phases 5-6: Training & hyperparameter tuning
│   ├── evaluation/           # Phases 5-6: Raw vs Cleaned evaluation
│   └── computer_vision/      # Phase 7: YOLO vehicle detection & recognition
├── models/                   # Saved models and preprocessing pipelines
├── reports/
│   ├── data_exploration/     # Phase 3 EDA report & charts
│   └── model_comparison/     # Evaluation tables & comparison plots
├── app/                      # Phase 8: Streamlit web application
├── requirements.txt
└── README.md
```

## Setup

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

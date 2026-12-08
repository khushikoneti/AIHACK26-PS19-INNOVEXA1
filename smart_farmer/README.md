# Sasyantra — AI-Intelligent Crop Price Forecasting & Market Advisory

**Tagline:** Smart Predictions . Better Decisions . Higher Profits.

## Run Locally (Streamlit)

```bash
cd smart_farmer
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
streamlit run app.py
```

## Update Forecasts with New Data

```bash
python3 scripts/update_forecast.py --crop Tomato --mandi Kurnool --horizon 14
```

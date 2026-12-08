import os
import pandas as pd

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRICES_PATH = os.path.join(BASE_DIR, "data", "sample_prices.csv")
TRANSPORT_PATH = os.path.join(BASE_DIR, "data", "transport_costs.csv")


def load_market_data():
    prices = pd.read_csv(PRICES_PATH, parse_dates=["date"])
    transport = pd.read_csv(TRANSPORT_PATH)
    return prices, transport


def append_market_price(
    date_str: str,
    state: str,
    district: str,
    mandi: str,
    crop: str,
    min_price: float,
    max_price: float,
    modal_price: float,
    arrivals_tonnes: float = 250.0,
    rainfall_mm: float = 0.0,
):
    new_row = pd.DataFrame(
        [
            {
                "date": date_str,
                "state": state,
                "district": district,
                "mandi": mandi,
                "crop": crop,
                "min_price": int(min_price),
                "max_price": int(max_price),
                "modal_price": int(modal_price),
                "arrivals_tonnes": int(arrivals_tonnes),
                "rainfall_mm": float(rainfall_mm),
                "data_source": "User Added Market Record",
            }
        ]
    )
    new_row.to_csv(PRICES_PATH, mode="a", header=False, index=False)

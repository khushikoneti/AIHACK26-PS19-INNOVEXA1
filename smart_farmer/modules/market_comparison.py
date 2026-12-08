import pandas as pd
from modules.preprocessing import preprocess_crop_series
from models.forecast_model import train_and_forecast


def compare_mandis(prices_df: pd.DataFrame, transport_df: pd.DataFrame, crop: str, horizon_days: int = 0):
    crop_routes = transport_df[transport_df["crop"] == crop]
    results = []
    for _, route in crop_routes.iterrows():
        mandi = route["mandi"]
        series_df, _, _ = preprocess_crop_series(prices_df, crop, mandi)
        if series_df.empty:
            continue
        latest_price = float(series_df["modal_price"].iloc[-1])
        target_price = latest_price
        if horizon_days > 0 and len(series_df) >= 21:
            fc_df, _ = train_and_forecast(series_df, horizon_days=horizon_days)
            target_price = float(fc_df["predicted_price"].iloc[-1])
        transport_cost = float(route["transport_cost_per_quintal"])
        results.append(
            {
                "mandi": mandi,
                "district": route["district"],
                "state": route["state"],
                "distance_km": int(route["distance_km"]),
                "market_price": round(latest_price),
                "target_price": round(target_price),
                "transport_cost": round(transport_cost),
                "net_price": round(target_price - transport_cost),
            }
        )
    out = pd.DataFrame(results).sort_values("net_price", ascending=False).reset_index(drop=True)
    return out

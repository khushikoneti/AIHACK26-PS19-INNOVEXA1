import numpy as np
import pandas as pd


def preprocess_crop_series(df: pd.DataFrame, crop: str, mandi: str):
    sub = df[(df["crop"] == crop) & (df["mandi"] == mandi)].copy()
    if sub.empty:
        return pd.DataFrame(), 0, 0

    sub = sub.sort_values("date").drop_duplicates(subset=["date"], keep="last")
    full_idx = pd.date_range(sub["date"].min(), sub["date"].max(), freq="D")
    sub = sub.set_index("date").reindex(full_idx)
    sub.index.name = "date"

    missing_filled = int(sub["modal_price"].isna().sum())

    for col in ["modal_price", "min_price", "max_price", "arrivals_tonnes", "rainfall_mm"]:
        sub[col] = sub[col].interpolate(method="linear").bfill().ffill()

    sub["crop"] = crop
    sub["mandi"] = mandi

    # IQR outlier smoothing against 11-day rolling window
    rolling_med = sub["modal_price"].rolling(11, center=True, min_periods=3).median()
    q1 = sub["modal_price"].rolling(11, center=True, min_periods=3).quantile(0.25)
    q3 = sub["modal_price"].rolling(11, center=True, min_periods=3).quantile(0.75)
    iqr = np.maximum(rolling_med * 0.06, q3 - q1)
    outliers = (sub["modal_price"] < q1 - 1.75 * iqr) | (sub["modal_price"] > q3 + 1.75 * iqr)
    outliers_smoothed = int(outliers.sum())
    sub.loc[outliers, "modal_price"] = rolling_med.loc[outliers]

    return sub.reset_index(), missing_filled, outliers_smoothed

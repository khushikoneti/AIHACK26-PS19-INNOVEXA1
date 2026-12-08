import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing


def train_and_forecast(series_df: pd.DataFrame, horizon_days: int = 14):
    values = series_df["modal_price"].astype(float).values
    dates = pd.to_datetime(series_df["date"])

    test_days = min(14, max(7, len(values) // 5))
    train_vals = values[:-test_days]
    test_vals = values[-test_days:]

    model_eval = ExponentialSmoothing(
        train_vals, trend="add", seasonal="add", seasonal_periods=7, damped_trend=True
    ).fit(optimized=True)
    eval_preds = np.maximum(100.0, model_eval.forecast(test_days))

    # Seasonal-naive baseline (7 days prior)
    naive_preds = np.array([values[len(train_vals) + i - 7] for i in range(test_days)])

    mape = float(np.mean(np.abs(test_vals - eval_preds) / np.maximum(1.0, test_vals)) * 100.0)
    baseline_mape = float(
        np.mean(np.abs(test_vals - naive_preds) / np.maximum(1.0, test_vals)) * 100.0
    )

    prev_vals = np.array([values[len(train_vals) + i - 1] for i in range(test_days)])
    dir_acc = float(np.mean((test_vals >= prev_vals) == (eval_preds >= prev_vals)) * 100.0)

    full_fit = ExponentialSmoothing(
        values, trend="add", seasonal="add", seasonal_periods=7, damped_trend=True
    ).fit(optimized=True)
    future_preds = np.maximum(100.0, full_fit.forecast(horizon_days))
    res_std = float(np.std(full_fit.resid))

    last_date = dates.iloc[-1]
    forecast_dates = pd.date_range(last_date + pd.Timedelta(days=1), periods=horizon_days, freq="D")

    rows = []
    for h, (dt, pred) in enumerate(zip(forecast_dates, future_preds), start=1):
        margin = max(pred * 0.025, 1.28 * res_std * np.sqrt(1 + h / 14.0))
        rows.append(
            {
                "date": dt,
                "predicted_price": round(float(pred)),
                "lower_bound": round(max(100.0, float(pred - margin))),
                "upper_bound": round(float(pred + margin)),
            }
        )

    confidence = "High" if mape <= 6.5 else ("Moderate" if mape <= 12.0 else "Low")
    metrics = {
        "mape": round(mape, 1),
        "baseline_mape": round(baseline_mape, 1),
        "direction_accuracy": round(dir_acc),
        "confidence": confidence,
    }
    return pd.DataFrame(rows), metrics

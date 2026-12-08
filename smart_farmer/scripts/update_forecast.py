import argparse
from modules.data_collection import load_market_data
from modules.preprocessing import preprocess_crop_series
from models.forecast_model import train_and_forecast


def main():
    parser = argparse.ArgumentParser(description="Update Sasyantra crop price forecasts from latest CSV data.")
    parser.add_argument("--crop", default="Tomato")
    parser.add_argument("--mandi", default="Kurnool")
    parser.add_argument("--horizon", type=int, default=14)
    args = parser.parse_args()

    prices_df, _ = load_market_data()
    series_df, missing, outliers = preprocess_crop_series(prices_df, args.crop, args.mandi)
    fc_df, metrics = train_and_forecast(series_df, horizon_days=args.horizon)
    print(f"Updated {args.crop} @ {args.mandi}: missing_filled={missing}, outliers_smoothed={outliers}")
    print(f"Metrics: {metrics}")
    print(fc_df.tail(5).to_string(index=False))


if __name__ == "__main__":
    main()

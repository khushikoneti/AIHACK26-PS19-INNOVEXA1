import streamlit as st
import plotly.graph_objects as go
from modules.preprocessing import preprocess_crop_series
from models.forecast_model import train_and_forecast
from modules.market_comparison import compare_mandis
from modules.recommendation import generate_recommendation


LONG_TERM_CROPS = ["Rice", "Wheat", "Cotton", "Groundnut", "Chilli", "Maize", "Turmeric"]


def render_longterm_portal(prices_df, transport_df, lang_code: str):
    st.subheader("Long-Term Portal — Future Price Prediction")
    available = sorted(transport_df["crop"].unique().tolist())
    crops = [c for c in LONG_TERM_CROPS if c in available]
    crop = st.selectbox("Select Crop", crops, key="lt_crop")
    mandis = sorted(transport_df[transport_df["crop"] == crop]["mandi"].unique().tolist())
    mandi = st.selectbox("Select Mandi", mandis, key="lt_mandi")
    horizon = st.radio("Forecast Period (Days)", [14, 21, 28], horizontal=True)

    series_df, missing_filled, outliers_smoothed = preprocess_crop_series(prices_df, crop, mandi)
    fc_df, metrics = train_and_forecast(series_df, horizon_days=horizon)
    comp_df = compare_mandis(prices_df, transport_df, crop, horizon_days=horizon)

    current_price = float(series_df["modal_price"].iloc[-1])
    predicted_price = float(fc_df["predicted_price"].iloc[-1])
    best_row = comp_df.iloc[0]
    sel_row = comp_df[comp_df["mandi"] == mandi].iloc[0]
    advice, reason = generate_recommendation(
        current_price, predicted_price, best_row["mandi"], mandi, best_row["net_price"] - sel_row["net_price"]
    )

    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Current Price", f"₹{int(current_price):,}")
    c2.metric(f"Predicted ({horizon}d)", f"₹{int(predicted_price):,}")
    c3.metric("Advice", advice, metrics["confidence"] + " Confidence")
    c4.metric("MAPE / Naive", f"{metrics['mape']}%", f"Baseline {metrics['baseline_mape']}%")

    hist = series_df.tail(45)
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=hist["date"], y=hist["modal_price"], mode="lines", name="Actual Price"))
    fig.add_trace(go.Scatter(x=fc_df["date"], y=fc_df["predicted_price"], mode="lines+markers", line=dict(dash="dash"), name="Predicted Price"))
    fig.update_layout(title=f"{crop} Price – {mandi} Mandi", xaxis_title="Date", yaxis_title="₹ / Quintal")
    st.plotly_chart(fig, use_container_width=True)
    st.success(reason)
    st.caption(f"Preprocessing: {missing_filled} missing days interpolated, {outliers_smoothed} outliers smoothed.")
    st.dataframe(comp_df, use_container_width=True)

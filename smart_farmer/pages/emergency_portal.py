import streamlit as st
import plotly.graph_objects as go
from modules.preprocessing import preprocess_crop_series
from modules.market_comparison import compare_mandis
from modules.voice_assistant import text_to_speech_bytes


SHORT_TERM_CROPS = ["Tomato", "Onion", "Potato", "Brinjal", "Banana", "Mango"]


def render_emergency_portal(prices_df, transport_df, lang_code: str):
    st.subheader("Short-Term Portal — Immediate Market Decisions (Vegetables & Fruits)")
    available = sorted(transport_df["crop"].unique().tolist())
    crops = [c for c in SHORT_TERM_CROPS if c in available]
    crop = st.selectbox("Select Crop", crops)
    mandis = sorted(transport_df[transport_df["crop"] == crop]["mandi"].unique().tolist())
    mandi = st.selectbox("Select Mandi", mandis)

    series_df, _, _ = preprocess_crop_series(prices_df, crop, mandi)
    comp_df = compare_mandis(prices_df, transport_df, crop, horizon_days=0)

    latest = series_df.iloc[-1]
    best_row = comp_df.iloc[0]

    c1, c2, c3 = st.columns(3)
    c1.metric("Latest Modal Price", f"₹{int(latest['modal_price']):,}/qtl", str(latest["date"])[:10])
    c2.metric("Min – Max", f"₹{int(latest['min_price']):,} – ₹{int(latest['max_price']):,}")
    c3.metric("Best Net Mandi", best_row["mandi"], f"₹{int(best_row['net_price']):,}/qtl net")

    st.dataframe(comp_df, use_container_width=True)

    fig = go.Figure()
    recent = series_df.tail(21)
    fig.add_trace(go.Scatter(x=recent["date"], y=recent["modal_price"], mode="lines+markers", name="Actual Price"))
    fig.update_layout(title=f"{crop} Price – {mandi} Mandi", xaxis_title="Date", yaxis_title="₹ / Quintal")
    st.plotly_chart(fig, use_container_width=True)

    summary = f"Your {crop} price in {mandi} is ₹{int(latest['modal_price']):,} per quintal. {best_row['mandi']} gives the best net price at ₹{int(best_row['net_price']):,}."
    st.info(summary)
    if st.button("Listen Aloud"):
        audio = text_to_speech_bytes(summary, lang_code)
        if audio:
            st.audio(audio, format="audio/mp3")

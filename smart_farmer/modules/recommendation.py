def generate_recommendation(current_price: float, predicted_price: float, best_mandi: str, selected_mandi: str, net_gain_other: float):
    change_pct = ((predicted_price - current_price) / max(1.0, current_price)) * 100.0
    if best_mandi != selected_mandi and net_gain_other >= 140:
        return "Consider Another Mandi", f"{best_mandi} offers ₹{int(net_gain_other)}/qtl higher net price after transport."
    if change_pct >= 3.0:
        return "Wait", f"Prices are projected to rise by ~{change_pct:.1f}% over the forecast horizon."
    return "Sell Now", "Current prices are favourable compared to the short-term forecast."

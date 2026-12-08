LANGUAGES = {
    "English": "en",
    "తెలుగు (Telugu)": "te",
    "हिन्दी (Hindi)": "hi",
    "தமிழ் (Tamil)": "ta",
    "ಕನ್ನಡ (Kannada)": "kn",
    "മലയാളം (Malayalam)": "ml",
    "मराठी (Marathi)": "mr",
    "বাংলা (Bengali)": "bn",
    "ਪੰਜਾਬੀ (Punjabi)": "pa",
    "ગુજરાતી (Gujarati)": "gu",
    "ଓଡ଼ିଆ (Odia)": "or",
}

UI_TEXT = {
    "en": {
        "title": "Sasyantra",
        "tagline": "Smart Predictions . Better Decisions . Higher Profits.",
        "emergency": "Short-Term Portal — Immediate Decisions",
        "longterm": "Long-Term Portal — Future Price Prediction",
        "sell_now": "Sell Now",
        "wait": "Wait",
    },
    "te": {
        "title": "సస్యంత్ర (Sasyantra)",
        "tagline": "తెలివైన అంచనాలు . మెరుగైన నిర్ణయాలు . అధిక లాభాలు.",
        "emergency": "స్వల్పకాలిక పోర్టల్ — తక్షణ నిర్ణయాలు",
        "longterm": "దీర్ఘకాలిక పోర్టల్ — భవిష్యత్ ధర అంచనా",
        "sell_now": "ఇప్పుడే అమ్మండి",
        "wait": "వేచి ఉండండి",
    },
    "hi": {
        "title": "सस्यंत्र (Sasyantra)",
        "tagline": "स्मार्ट अनुमान . बेहतर निर्णय . अधिक मुनाफा.",
        "emergency": "अल्पकालिक पोर्टल — तुरंत मंडी निर्णय",
        "longterm": "दीर्घकालिक पोर्टल — भविष्य के भाव का अनुमान",
        "sell_now": "अभी बेचें",
        "wait": "रुकें",
    },
}


def tr(lang_code: str, key: str) -> str:
    return UI_TEXT.get(lang_code, UI_TEXT["en"]).get(key, UI_TEXT["en"].get(key, key))

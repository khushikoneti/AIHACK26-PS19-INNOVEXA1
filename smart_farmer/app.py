import streamlit as st
from modules.data_collection import load_market_data
from modules.language_support import LANGUAGES, tr
from pages.emergency_portal import render_emergency_portal
from pages.longterm_portal import render_longterm_portal

st.set_page_config(page_title="Sasyantra", page_icon="🌾", layout="wide")

if "farmer" not in st.session_state:
    st.session_state.farmer = None
if "lang" not in st.session_state:
    st.session_state.lang = None
if "portal" not in st.session_state:
    st.session_state.portal = None

if st.session_state.farmer is None:
    st.title("🌾 Sasyantra")
    st.caption("Smart Predictions . Better Decisions . Higher Profits.")
    st.subheader("Farmer Login & Registration")

    login_choice = st.radio(
        "Choose Method",
        ["Mobile Number", "Aadhaar Number", "Face Recognition"],
        horizontal=True,
    )

    with st.form("farmer_login_form"):
        farmer_name = st.text_input("Farmer Name", placeholder="Enter your name")
        if login_choice == "Mobile Number":
            id_value = st.text_input("Mobile Number (10 digits)", placeholder="10-digit mobile number", max_chars=10)
            pin = st.text_input("4-Digit PIN", type="password", placeholder="4-digit PIN", max_chars=4)
            face_img = None
        elif login_choice == "Aadhaar Number":
            id_value = st.text_input("Aadhaar Number (12 digits)", placeholder="12-digit Aadhaar number", max_chars=12)
            pin = st.text_input("4-Digit PIN", type="password", placeholder="4-digit PIN", max_chars=4)
            face_img = None
        else:
            id_value = ""
            pin = ""
            face_img = st.camera_input("Capture Face for Recognition")

        submitted = st.form_submit_button("Continue to Sasyantra")
        if submitted:
            if login_choice == "Mobile Number":
                if len(id_value.strip()) == 10 and id_value.strip().isdigit() and len(pin.strip()) == 4 and pin.strip().isdigit():
                    st.session_state.farmer = {"name": farmer_name.strip() or "Farmer", "id": id_value.strip()}
                    st.rerun()
                else:
                    st.error("Please enter a valid 10-digit mobile number and 4-digit PIN.")
            elif login_choice == "Aadhaar Number":
                if len(id_value.strip()) == 12 and id_value.strip().isdigit() and len(pin.strip()) == 4 and pin.strip().isdigit():
                    st.session_state.farmer = {"name": farmer_name.strip() or "Farmer", "id": "XXXX-XXXX-" + id_value.strip()[-4:]}
                    st.rerun()
                else:
                    st.error("Please enter a valid 12-digit Aadhaar number and 4-digit PIN.")
            else:
                if face_img is not None:
                    st.session_state.farmer = {"name": farmer_name.strip() or "Farmer", "id": "Face ID"}
                    st.rerun()
                else:
                    st.error("Please capture your face photo using the camera.")
elif st.session_state.lang is None:
    st.title("🌾 Sasyantra")
    st.caption("Smart Predictions . Better Decisions . Higher Profits.")
    st.write(f"Welcome, {st.session_state.farmer['name']}")
    choice = st.selectbox("Select Your Language", list(LANGUAGES.keys()))
    if st.button("Continue"):
        st.session_state.lang = LANGUAGES[choice]
        st.rerun()
else:
    lang = st.session_state.lang
    st.title(tr(lang, "title"))
    st.caption(f"{tr(lang, 'tagline')} | {st.session_state.farmer['name']}")

    col1, col2, col3, col4 = st.columns([2, 2, 1, 1])
    if col1.button(tr(lang, "emergency"), use_container_width=True):
        st.session_state.portal = "emergency"
    if col2.button(tr(lang, "longterm"), use_container_width=True):
        st.session_state.portal = "longterm"
    if col3.button("Language"):
        st.session_state.lang = None
        st.rerun()
    if col4.button("Logout"):
        st.session_state.farmer = None
        st.session_state.lang = None
        st.session_state.portal = None
        st.rerun()

    prices_df, transport_df = load_market_data()
    if st.session_state.portal == "emergency":
        render_emergency_portal(prices_df, transport_df, lang)
    elif st.session_state.portal == "longterm":
        render_longterm_portal(prices_df, transport_df, lang)

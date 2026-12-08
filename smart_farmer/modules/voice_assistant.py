from io import BytesIO
from gtts import gTTS


def text_to_speech_bytes(text: str, lang_code: str = "en"):
    try:
        tts = gTTS(text=text, lang=lang_code, slow=False)
        buf = BytesIO()
        tts.write_to_fp(buf)
        buf.seek(0)
        return buf.read()
    except Exception:
        return None

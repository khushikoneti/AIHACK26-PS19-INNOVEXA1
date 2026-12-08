import { useEffect, useState } from 'react';
import { Mic, MicOff, Send, Volume2, Square } from 'lucide-react';
import {
  getCropDisplayName,
  LANGUAGES,
  UI_STRINGS,
} from '../i18n/translations';
import type { CropName, LanguageCode } from '../types/market';

export interface VoiceContextData {
  crop: CropName;
  mandi: string;
  latestDate: string;
  currentPrice: number;
  netPrice: number;
  bestMandi: string;
  bestNetPrice: number;
  nextWeekPrice?: number;
  recommendation: 'SELL_NOW' | 'WAIT' | 'WAIT_IF_POSSIBLE' | 'CONSIDER_OTHER_MANDI';
}

export function speakLocalizedText(text: string, lang: LanguageCode, onDone?: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onDone?.();
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const langMeta = LANGUAGES.find((l) => l.code === lang);
  const targetLocale = langMeta?.speechLocale || 'en-IN';
  utterance.lang = targetLocale;
  utterance.rate = 0.95;

  const voices = window.speechSynthesis.getVoices();
  const matchedVoice =
    voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(lang));
  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }

  utterance.onend = () => onDone?.();
  utterance.onerror = () => onDone?.();
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function answerFarmerQuestion(
  question: string,
  lang: LanguageCode,
  ctx: VoiceContextData
): string {
  const q = question.toLowerCase();
  const cropLabel = getCropDisplayName(lang, ctx.crop);
  const cur = ctx.currentPrice.toLocaleString('en-IN');
  const net = ctx.netPrice.toLocaleString('en-IN');
  const bestNet = ctx.bestNetPrice.toLocaleString('en-IN');
  const nxt = (ctx.nextWeekPrice ?? ctx.currentPrice).toLocaleString('en-IN');

  const asksBestMandi =
    /best|which mandi|where|better|मंडी|मंडीत|మండీ|சந்தை|ಮಂಡಿ|മണ്ടി|মান্ডি|ਮੰਡੀ|યાર્ડ|ମଣ୍ଡି/.test(q);
  const asksNextWeek =
    /next week|future|forecast|coming|अगले|पुढच्या|వచ్చే|அடுத்த|ಮುಂದಿನ|അടുത്ത|আগামী|ਅਗਲੇ|આવતા|ଆସନ୍ତା/.test(q);
  const asksSellWait =
    /sell|wait|hold|should i|बेच|रुक|विकू|अम्मा|వிற்க|மಾರ|വിൽ|বিক্রি|ਵੇਚ|વેચ|ବିକ୍ରି/.test(q);

  if (asksBestMandi) {
    const map: Record<LanguageCode, string> = {
      en: `${ctx.bestMandi} currently gives the highest estimated net price for ${cropLabel} at ₹${bestNet} per quintal after transport costs.`,
      te: `రవాణా ఖర్చు తర్వాత ${cropLabel} కోసం ${ctx.bestMandi} మండీలో క్వింటాల్‌కు ₹${bestNet} అత్యధిక నికర ధర వస్తోంది.`,
      hi: `परिवहन खर्च के बाद ${cropLabel} के लिए ${ctx.bestMandi} मंडी में सबसे अच्छा ₹${bestNet} प्रति क्विंटल शुद्ध भाव मिल रहा है।`,
      ta: `போக்குவரத்து செலவுக்குப் பின் ${cropLabel}-க்கு ${ctx.bestMandi} சந்தையில் குவிண்டாலுக்கு ₹${bestNet} சிறந்த விலை கிடைக்கிறது.`,
      kn: `ಸಾಗಣೆ ವೆಚ್ಚದ ನಂತರ ${cropLabel} ಗೆ ${ctx.bestMandi} ಮಂಡಿಯಲ್ಲಿ ಕ್ವಿಂಟಾಲ್‌ಗೆ ₹${bestNet} ಉತ್ತಮ ನಿವ್ವಳ ಬೆಲೆ ಸಿಗುತ್ತದೆ.`,
      ml: `യാത്രാച്ചെലവിന് ശേഷം ${cropLabel} ഇപ്പോൾ ${ctx.bestMandi} മണ്ടിയിൽ ക്വിന്റലിന് ₹${bestNet} എന്ന മികച്ച വില നൽകുന്നു.`,
      mr: `वाहतूक खर्चानंतर ${cropLabel} साठी ${ctx.bestMandi} बाजारात ₹${bestNet} प्रति क्विंटल सर्वोत्तम भाव मिळत आहे.`,
      bn: `পরিবহন খরচের পর ${cropLabel}-এর জন্য ${ctx.bestMandi} মান্ডিতে কুইন্টাল প্রতি ₹${bestNet} সেরা নিট দাম মিলছে।`,
      pa: `ਕਿਰਾਏ ਤੋਂ ਬਾਅਦ ${cropLabel} ਲਈ ${ctx.bestMandi} ਮੰਡੀ ਵਿੱਚ ₹${bestNet} ਪ੍ਰਤੀ ਕੁਇੰਟਲ ਸਭ ਤੋਂ ਵਧੀਆ ਭਾਅ ਮਿਲ ਰਿਹਾ ਹੈ।`,
      gu: `ભાડા પછી ${cropLabel} માટે ${ctx.bestMandi} યાર્ડમાં ₹${bestNet} પ્રતિ ક્વિન્ટલ શ્રેષ્ઠ ચોખ્ખો ભાવ મળે છે.`,
      or: `ପରିବହନ ପରେ ${cropLabel} ପାଇଁ ${ctx.bestMandi} ମଣ୍ଡିରେ କ୍ୱିଣ୍ଟାଲ ପ୍ରତି ₹${bestNet} ଶ୍ରେଷ୍ଠ ନିଟ୍ ଦର ମିଳୁଛି।`,
    };
    return map[lang];
  }

  if (asksNextWeek) {
    const map: Record<LanguageCode, string> = {
      en: `The estimated ${cropLabel} price in ${ctx.mandi} next week is around ₹${nxt} per quintal, compared to ₹${cur} today.`,
      te: `${ctx.mandi}లో వచ్చే వారం ${cropLabel} అంచనా ధర క్వింటాల్‌కు సుమారు ₹${nxt} ఉండవచ్చు (ఈరోజు ₹${cur}).`,
      hi: `अगले सप्ताह ${ctx.mandi} में ${cropLabel} का अनुमानित भाव लगभग ₹${nxt} प्रति क्विंटल रह सकता है (आज ₹${cur})।`,
      ta: `அடுத்த வாரம் ${ctx.mandi} சந்தையில் ${cropLabel} விலை சுமார் ₹${nxt} ஆக இருக்கலாம் (இன்று ₹${cur}).`,
      kn: `ಮುಂದಿನ ವಾರ ${ctx.mandi}ಯಲ್ಲಿ ${cropLabel} ಅಂದಾಜು ಬೆಲೆ ಸುಮಾರು ₹${nxt} ಆಗಿರಬಹುದು (ಇಂದು ₹${cur}).`,
      ml: `അടുത്ത ആഴ്ച ${ctx.mandi}യിൽ ${cropLabel} വില ഏകദേശം ₹${nxt} ആകാൻ സാധ്യതയുണ്ട് (ഇന്ന് ₹${cur}).`,
      mr: `पुढील आठवड्यात ${ctx.mandi} मध्ये ${cropLabel} चा अंदाजित भाव सुमारे ₹${nxt} प्रति क्विंटल राहू शकतो (आज ₹${cur}).`,
      bn: `আগামী সপ্তাহে ${ctx.mandi}-তে ${cropLabel}-এর সম্ভাব্য দাম কুইন্টাল প্রতি প্রায় ₹${nxt} হতে পারে (আজ ₹${cur})।`,
      pa: `ਅਗਲੇ ਹਫ਼ਤੇ ${ctx.mandi} ਵਿੱਚ ${cropLabel} ਦਾ ਅੰਦਾਜ਼ਨ ਭਾਅ ਲਗਭਗ ₹${nxt} ਪ੍ਰਤੀ ਕੁਇੰਟਲ ਹੋ ਸਕਦਾ ਹੈ (ਅੱਜ ₹${cur})।`,
      gu: `આવતા અઠવાડિયે ${ctx.mandi}માં ${cropLabel}નો અંદાજિત ભાવ ₹${nxt} પ્રતિ ક્વિન્ટલ રહી શકે છે (આજે ₹${cur}).`,
      or: `ଆସନ୍ତା ସପ୍ତାହରେ ${ctx.mandi}ରେ ${cropLabel}ର ଅନୁମାନିତ ଦର ପ୍ରାୟ ₹${nxt} ହୋଇପାରେ (ଆଜି ₹${cur})।`,
    };
    return map[lang];
  }

  if (asksSellWait) {
    const t = UI_STRINGS[lang];
    const adviceText =
      ctx.recommendation === 'WAIT'
        ? t.waitAdvice
        : ctx.recommendation === 'WAIT_IF_POSSIBLE'
        ? t.waitIfPossible
        : ctx.recommendation === 'CONSIDER_OTHER_MANDI'
        ? `${t.considerOtherMandi} (${ctx.bestMandi})`
        : t.sellNow;
    const map: Record<LanguageCode, string> = {
      en: `Advice for ${cropLabel} in ${ctx.mandi}: ${adviceText}. Today's net price is ₹${net}/qtl, and ${ctx.bestMandi} offers ₹${bestNet}/qtl net.`,
      te: `${ctx.mandi}లో ${cropLabel} సలహా: ${adviceText}. ఈరోజు నికర ధర ₹${net}/క్విం., ${ctx.bestMandi}లో ₹${bestNet}/క్విం. వస్తోంది.`,
      hi: `${ctx.mandi} में ${cropLabel} सलाह: ${adviceText}। आज शुद्ध भाव ₹${net}/क्विंटल है और ${ctx.bestMandi} में ₹${bestNet}/क्विंटल है।`,
      ta: `${ctx.mandi} ${cropLabel} ஆலோசனை: ${adviceText}. இன்றைய நிகர விலை ₹${net}/குவி.`,
      kn: `${ctx.mandi} ${cropLabel} ಸಲಹೆ: ${adviceText}. ಇಂದಿನ ನಿವ್ವಳ ಬೆಲೆ ₹${net}/ಕ್ವಿಂ.`,
      ml: `${ctx.mandi} ${cropLabel} നിർദ്ദേശം: ${adviceText}. ഇന്നത്തെ അറ്റ വില ₹${net}/ക്വി.`,
      mr: `${ctx.mandi} ${cropLabel} सल्ला: ${adviceText}. आजचा निव्वळ भाव ₹${net}/क्विं. आहे.`,
      bn: `${ctx.mandi} ${cropLabel} পরামর্শ: ${adviceText}। আজকের নিট দাম ₹${net}/কুই.`,
      pa: `${ctx.mandi} ${cropLabel} ਸਲਾਹ: ${adviceText}। ਅੱਜ ਸ਼ੁੱਧ ਭਾਅ ₹${net}/ਕੁਇੰ. ਹੈ।`,
      gu: `${ctx.mandi} ${cropLabel} સલાહ: ${adviceText}. આજનો ચોખ્ખો ભાવ ₹${net}/ક્વિ. છે.`,
      or: `${ctx.mandi} ${cropLabel} ପରାମର୍ଶ: ${adviceText}। ଆଜିର ନିଟ୍ ଦର ₹${net}/କ୍ୱି.।`,
    };
    return map[lang];
  }

  // Default: Today's price
  const map: Record<LanguageCode, string> = {
    en: `As of ${ctx.latestDate}, ${cropLabel} modal price in ${ctx.mandi} is ₹${cur} per quintal (₹${net}/qtl net after transport).`,
    te: `${ctx.latestDate} నాటికి ${ctx.mandi}లో ${cropLabel} ధర క్వింటాల్‌కు ₹${cur} (రవాణా తర్వాత నికర ధర ₹${net}).`,
    hi: `${ctx.latestDate} तक ${ctx.mandi} में ${cropLabel} का मंडी भाव ₹${cur} प्रति क्विंटल है (भाड़ा घटाकर शुद्ध ₹${net})।`,
    ta: `${ctx.latestDate} நிலவரப்படி ${ctx.mandi} சந்தையில் ${cropLabel} விலை குவிண்டாலுக்கு ₹${cur} (நிகர விலை ₹${net}).`,
    kn: `${ctx.latestDate} ರಂದು ${ctx.mandi}ಯಲ್ಲಿ ${cropLabel} ಬೆಲೆ ಕ್ವಿಂಟಾಲ್‌ಗೆ ₹${cur} (ನಿವ್ವಳ ₹${net}).`,
    ml: `${ctx.latestDate} പ്രകാരം ${ctx.mandi}യിൽ ${cropLabel} വില ക്വിന്റലിന് ₹${cur} (അറ്റ വില ₹${net}).`,
    mr: `${ctx.latestDate} रोजी ${ctx.mandi} येथे ${cropLabel} भाव ₹${cur} प्रति क्विंटल आहे (निव्वळ ₹${net}).`,
    bn: `${ctx.latestDate} তারিখে ${ctx.mandi}-তে ${cropLabel}-এর দাম কুইন্টাল প্রতি ₹${cur} (নিট ₹${net})।`,
    pa: `${ctx.latestDate} ਨੂੰ ${ctx.mandi} ਵਿੱਚ ${cropLabel} ਦਾ ਭਾਅ ₹${cur} ਪ੍ਰਤੀ ਕੁਇੰਟਲ ਹੈ (ਸ਼ੁੱਧ ₹${net})।`,
    gu: `${ctx.latestDate} ના રોજ ${ctx.mandi}માં ${cropLabel}નો ભાવ ₹${cur} પ્રતિ ક્વિન્ટલ છે (ચોખ્ખો ₹${net}).`,
    or: `${ctx.latestDate} ସୁଦ୍ଧା ${ctx.mandi}ରେ ${cropLabel} ଦର କ୍ୱିଣ୍ଟାଲ ପ୍ରତି ₹${cur} (ନିଟ୍ ₹${net})।`,
  };
  return map[lang];
}

interface VoiceAssistantProps {
  lang: LanguageCode;
  context: VoiceContextData;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceAssistant({ lang, context }: VoiceAssistantProps) {
  const t = UI_STRINGS[lang];
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [micSupported, setMicSupported] = useState(true);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    setMicSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, []);

  // Refresh answer when crop/mandi/language changes if an answer is already displayed
  useEffect(() => {
    if (question.trim()) {
      setAnswer(answerFarmerQuestion(question, lang, context));
    }
  }, [lang, context.crop, context.mandi, context.currentPrice]);

  const submitQuestion = (qText: string, autoSpeak = true) => {
    const trimmed = qText.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    const reply = answerFarmerQuestion(trimmed, lang, context);
    setAnswer(reply);
    if (autoSpeak) {
      setIsSpeaking(true);
      speakLocalizedText(reply, lang, () => setIsSpeaking(false));
    }
  };

  const handleMicClick = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicSupported(false);
      return;
    }

    const recognition = new SpeechRec();
    const langMeta = LANGUAGES.find((l) => l.code === lang);
    recognition.lang = langMeta?.speechLocale || 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setIsListening(false);
      if (transcript) {
        submitQuestion(transcript, true);
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleToggleSpeak = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    if (!answer) return;
    setIsSpeaking(true);
    speakLocalizedText(answer, lang, () => setIsSpeaking(false));
  };

  const quickQuestions = [
    t.qTodayPrice,
    t.qBestMandi,
    t.qNextWeek,
    t.qSellOrWait,
  ];

  return (
    <section
      id="voice-assistant"
      className="bg-white border border-[#DCE6DD] rounded-xl p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-lg font-semibold text-[#112217]">
            {t.voiceAssistantTitle}
          </h3>
          <p className="text-xs text-[#526658] mt-0.5">
            {getCropDisplayName(lang, context.crop)} · {context.mandi}
          </p>
        </div>

        <button
          type="button"
          onClick={handleMicClick}
          disabled={!micSupported}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            isListening
              ? 'bg-[#DC2626] text-white'
              : 'bg-[#15803D] text-white hover:bg-[#166534]'
          }`}
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4 shrink-0" />
              <span>{t.listeningText}</span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4 shrink-0" />
              <span>{t.micBtn}</span>
            </>
          )}
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(question, true);
        }}
        className="flex flex-col sm:flex-row gap-2.5"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t.voiceInputPlaceholder}
          className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm text-[#112217] placeholder:text-[#6B7F71] focus:outline-none focus:border-[#15803D]"
        />
        <button
          type="submit"
          className="min-h-[44px] px-5 py-2 rounded-lg bg-[#112217] text-white text-sm font-semibold hover:bg-[#1F3A28] transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4 shrink-0" />
          <span>{t.askBtn}</span>
        </button>
      </form>

      <div className="mt-3">
        <div className="text-xs font-medium text-[#526658] mb-2">
          {t.sampleQuestionsLabel}
        </div>
        <div className="flex flex-wrap gap-2">
          {quickQuestions.map((qItem) => (
            <button
              key={qItem}
              type="button"
              onClick={() => submitQuestion(qItem, true)}
              className="px-3 py-1.5 rounded-lg bg-[#F1F6F1] hover:bg-[#E1EDE2] text-xs font-medium text-[#14532D] transition-colors cursor-pointer text-left"
            >
              {qItem}
            </button>
          ))}
        </div>
      </div>

      {answer && (
        <div className="mt-4 pt-4 border-t border-[#E8EFE9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm md:text-base text-[#112217] font-medium leading-relaxed">
            {answer}
          </p>
          <button
            type="button"
            onClick={handleToggleSpeak}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-[#CBD8CD] bg-[#F8FAF8] hover:bg-[#ECF3EC] text-xs font-semibold text-[#14532D] flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            {isSpeaking ? (
              <>
                <Square className="w-3.5 h-3.5 shrink-0" />
                <span>{t.stopSpeaking}</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>{t.repeatAudio}</span>
              </>
            )}
          </button>
        </div>
      )}

      {!micSupported && (
        <p className="mt-2 text-xs text-[#6B7F71]">
          Browser microphone speech recognition is unavailable here; type or tap any quick question above and click Listen/Repeat for audio output.
        </p>
      )}
    </section>
  );
}

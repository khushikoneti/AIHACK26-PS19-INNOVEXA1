import { useState } from 'react';
import { Check, Copy, Volume2, Square } from 'lucide-react';
import { UI_STRINGS } from '../i18n/translations';
import type { LanguageCode } from '../types/market';
import { speakLocalizedText, stopSpeaking } from './VoiceAssistant';

interface SmsSummaryCardProps {
  lang: LanguageCode;
  message: string;
}

export function SmsSummaryCard({ lang, message }: SmsSummaryCardProps) {
  const t = UI_STRINGS[lang];
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speakLocalizedText(message, lang, () => setSpeaking(false));
  };

  return (
    <section className="bg-white border border-[#DCE6DD] rounded-xl p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h3 className="text-base font-semibold text-[#112217]">
          {t.smsSummaryTitle}
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSpeak}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {speaking ? (
              <>
                <Square className="w-3.5 h-3.5 shrink-0" />
                <span>{t.stopSpeaking}</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>{t.listenAloud}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#CBD8CD] bg-[#F8FAF8] hover:bg-[#ECF3EC] text-[#14532D] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{t.copiedSms}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>{t.copySms}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <p className="text-sm md:text-base text-[#1E3325] bg-[#F5F9F5] border border-[#E2ECE3] rounded-lg p-4 leading-relaxed">
        {message}
      </p>
    </section>
  );
}

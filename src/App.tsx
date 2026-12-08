import { useEffect, useState } from 'react';
import { ArrowRight, Clock, ShieldAlert, Globe } from 'lucide-react';
import { LOGIN_STRINGS } from './i18n/loginStrings';
import { LANGUAGES, UI_STRINGS } from './i18n/translations';
import type { FarmerProfile, LanguageCode, MetaCatalog } from './types/market';
import { BRAND_EMBLEM_URL } from './components/CropMedia';
import { EmergencyPortal } from './components/EmergencyPortal';
import { FarmerLogin } from './components/FarmerLogin';
import { LongTermPortal } from './components/LongTermPortal';

type AppStep = 'login' | 'language' | 'portals' | 'emergency' | 'longterm';

const SESSION_KEY = 'sasyantra_farmer_session';

export default function App() {
  const [farmer, setFarmer] = useState<FarmerProfile | null>(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as FarmerProfile) : null;
    } catch {
      return null;
    }
  });

  const [lang, setLang] = useState<LanguageCode>(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as FarmerProfile;
        if (parsed.preferredLanguage) {
          return parsed.preferredLanguage as LanguageCode;
        }
      }
    } catch {
      // ignore
    }
    return 'en';
  });

  const [step, setStep] = useState<AppStep>(() => (farmer ? 'portals' : 'login'));
  const [catalog, setCatalog] = useState<MetaCatalog | null>(null);
  const [refreshSignal, setRefreshSignal] = useState(0);

  const t = UI_STRINGS[lang];
  const lt = LOGIN_STRINGS[lang];

  useEffect(() => {
    fetch('/api/meta')
      .then((res) => res.json())
      .then((json: MetaCatalog) => setCatalog(json))
      .catch(() => {});
  }, [refreshSignal]);

  const handleAuthenticated = (profile: FarmerProfile) => {
    setFarmer(profile);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
    setStep('language');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLanguagePick = (code: LanguageCode) => {
    setLang(code);
    if (farmer) {
      const updated = { ...farmer, preferredLanguage: code };
      setFarmer(updated);
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      fetch('/api/farmer/language', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ farmerId: farmer.farmerId, mobile: farmer.mobile, language: code }),
      }).catch(() => {});
    }
    setStep('portals');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setFarmer(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    setStep('login');
  };

  const scrollToVoice = () => {
    if (step === 'portals') {
      setStep('emergency');
      setTimeout(() => {
        document.getElementById('voice-assistant')?.scrollIntoView({ behavior: 'smooth' });
      }, 250);
      return;
    }
    document.getElementById('voice-assistant')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Step 1: Farmer Login Page with Sasyantra App Name & Icon
  if (step === 'login' || !farmer) {
    return (
      <FarmerLogin
        lang={lang}
        onChangeLang={setLang}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  // Step 2: Indian Language Selection Screen
  if (step === 'language') {
    return (
      <div className="min-h-screen bg-[#F8FAF8] flex flex-col justify-center py-10 px-4 sm:px-6">
        <main className="max-w-4xl w-full mx-auto bg-white border border-[#DCE6DD] rounded-2xl p-6 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <img
              src={BRAND_EMBLEM_URL}
              alt="Sasyantra Emblem"
              referrerPolicy="no-referrer"
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-[#DCE6DD]"
            />
            <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#112217]">
              Sasyantra
            </h1>
            <p className="mt-1.5 text-sm sm:text-base font-medium text-[#15803D]">
              {t.tagline}
            </p>
            <p className="mt-2 text-xs sm:text-sm text-[#4A5E50]">
              {lt.welcomePrefix}, {farmer.name}
            </p>
          </div>

          <div className="mt-8 pt-7 border-t border-[#E8EFE9]">
            <div className="text-center mb-6">
              <h2 className="text-xl sm:text-2xl font-semibold text-[#112217] text-balance">
                {t.chooseLanguageTitle}
              </h2>
              <p className="mt-1 text-sm text-[#4A5E50]">
                {t.chooseLanguageSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {LANGUAGES.map((item) => {
                const isSelected = item.code === lang;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handleLanguagePick(item.code)}
                    className={`min-h-[72px] p-3.5 rounded-xl border text-left transition-colors flex flex-col justify-between cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] ${
                      isSelected
                        ? 'border-[#15803D] bg-[#F1F8F2] text-[#112217]'
                        : 'border-[#DCE6DD] bg-[#FBFDFB] hover:border-[#15803D] hover:bg-[#F5FAF5] text-[#112217]'
                    }`}
                  >
                    <span className="text-lg font-bold leading-tight">
                      {item.nativeName}
                    </span>
                    <span className="text-xs text-[#526658] mt-1">
                      {item.englishName} · {item.regionHint}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setStep('portals')}
                className="min-h-[44px] px-7 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>{t.continueBtn}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAF8] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-[#DCE6DD] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setStep('portals')}
            className="text-xl font-bold tracking-tight text-[#112217] font-display whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sasyantra
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A5E50]">
            <button
              type="button"
              onClick={() => setStep('portals')}
              className={`hover:text-[#112217] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                step === 'portals' ? 'text-[#15803D] font-semibold' : ''
              }`}
            >
              {t.navHome}
            </button>
            <button
              type="button"
              onClick={() => setStep('emergency')}
              className={`hover:text-[#112217] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                step === 'emergency' ? 'text-[#15803D] font-semibold' : ''
              }`}
            >
              {t.navEmergency}
            </button>
            <button
              type="button"
              onClick={() => setStep('longterm')}
              className={`hover:text-[#112217] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                step === 'longterm' ? 'text-[#15803D] font-semibold' : ''
              }`}
            >
              {t.navLongTerm}
            </button>
            <button
              type="button"
              onClick={scrollToVoice}
              className="hover:text-[#112217] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navVoice}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="hover:text-[#DC2626] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lt.logoutBtn}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action (Language Switch) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setStep('language')}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>
                {LANGUAGES.find((l) => l.code === lang)?.nativeName || t.changeLanguage}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 md:py-10">
        {step === 'portals' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-[#DCE6DD] pb-6">
              <img
                src={BRAND_EMBLEM_URL}
                alt="Sasyantra"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover border border-[#DCE6DD] shrink-0"
              />
              <div>
                <p className="text-xs font-semibold text-[#15803D]">
                  Sasyantra · {t.tagline} · {lt.welcomePrefix}, {farmer.name} ({farmer.state})
                </p>
                <h1 className="mt-1 text-2xl md:text-3xl font-bold text-[#112217] text-balance">
                  {t.portalSelectionTitle}
                </h1>
                <p className="mt-1 text-sm md:text-base text-[#4A5E50]">
                  {t.portalSelectionSubtitle}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="bg-white border border-[#DCE6DD] rounded-2xl p-6 md:p-8 flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center text-[#DC2626] mb-5">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-[#112217] text-balance">
                    {t.emergencyTitle}
                  </h2>
                  <p className="mt-3 text-sm md:text-base text-[#4A5E50] leading-relaxed">
                    {t.emergencyDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('emergency')}
                  className="mt-8 w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm md:text-base font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{t.emergencyCta}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>

              <div className="bg-white border border-[#DCE6DD] rounded-2xl p-6 md:p-8 flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[#F1F8F2] border border-[#BBDAC1] flex items-center justify-center text-[#15803D] mb-5">
                    <Clock className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-[#112217] text-balance">
                    {t.longTermTitle}
                  </h2>
                  <p className="mt-3 text-sm md:text-base text-[#4A5E50] leading-relaxed">
                    {t.longTermDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('longterm')}
                  className="mt-8 w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#112217] hover:bg-[#1F3A28] text-white text-sm md:text-base font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{t.longTermCta}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>

            {catalog && (
              <p className="text-xs text-[#526658] tabular-nums">
                {t.sampleDataNotice} ({catalog.totalRecords.toLocaleString('en-IN')} market rows · latest date {catalog.latestDate})
              </p>
            )}
          </div>
        )}

        {step === 'emergency' && catalog && (
          <EmergencyPortal
            lang={lang}
            catalog={catalog}
            refreshSignal={refreshSignal}
          />
        )}

        {step === 'longterm' && catalog && (
          <LongTermPortal
            lang={lang}
            catalog={catalog}
            refreshSignal={refreshSignal}
            onDataUpdated={() => setRefreshSignal((s) => s + 1)}
          />
        )}
      </main>

      {/* Mobile Quick Switch Bar */}
      <div className="md:hidden bg-white border-t border-[#DCE6DD] px-4 py-2 flex items-center justify-around">
        <button
          type="button"
          onClick={() => setStep('portals')}
          className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
            step === 'portals' ? 'text-[#15803D]' : 'text-[#4A5E50]'
          }`}
        >
          {t.navHome}
        </button>
        <button
          type="button"
          onClick={() => setStep('emergency')}
          className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
            step === 'emergency' ? 'text-[#15803D]' : 'text-[#4A5E50]'
          }`}
        >
          {t.navEmergency}
        </button>
        <button
          type="button"
          onClick={() => setStep('longterm')}
          className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
            step === 'longterm' ? 'text-[#15803D]' : 'text-[#4A5E50]'
          }`}
        >
          {t.navLongTerm}
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="px-3 py-1.5 text-xs font-semibold text-[#DC2626] cursor-pointer"
        >
          {lt.logoutBtn}
        </button>
      </div>
    </div>
  );
}

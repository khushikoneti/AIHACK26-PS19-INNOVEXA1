import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  CreditCard,
  Globe,
  KeyRound,
  Phone,
  RotateCcw,
  ScanFace,
  User,
} from 'lucide-react';
import { LOGIN_STRINGS } from '../i18n/loginStrings';
import { LANGUAGES, UI_STRINGS } from '../i18n/translations';
import type { FarmerProfile, LanguageCode } from '../types/market';
import { extractFaceDescriptorFromSource } from '../utils/faceDescriptor';
import { BRAND_EMBLEM_URL } from './CropMedia';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Telangana',
  'Karnataka',
  'Maharashtra',
  'Tamil Nadu',
  'Gujarat',
  'Madhya Pradesh',
  'Punjab',
  'Uttar Pradesh',
  'West Bengal',
  'Bihar',
  'Odisha',
  'Kerala',
];

interface FarmerLoginProps {
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  onAuthenticated: (farmer: FarmerProfile) => void;
}

export function FarmerLogin({
  lang,
  onChangeLang,
  onAuthenticated,
}: FarmerLoginProps) {
  const t = UI_STRINGS[lang];
  const lt = LOGIN_STRINGS[lang];

  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [signInMethod, setSignInMethod] = useState<'mobile' | 'aadhaar' | 'face'>('mobile');
  const [regChoice, setRegChoice] = useState<'mobile' | 'aadhaar'>('mobile');

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [pin, setPin] = useState('');
  const [homeState, setHomeState] = useState('Andhra Pradesh');

  // Face recognition state
  const [enrollFace, setEnrollFace] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [faceDescriptor, setFaceDescriptor] = useState<number[] | null>(null);
  const [facePreviewUrl, setFacePreviewUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access is unavailable in this browser. Please allow camera access or sign in with Mobile/Aadhaar.');
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setError('Camera permission denied or unavailable. Please allow camera access or sign in with Mobile/Aadhaar.');
    }
  };

  const handleCaptureFace = async (): Promise<number[] | null> => {
    if (!videoRef.current) return null;
    try {
      const { descriptor, previewDataUrl } = await extractFaceDescriptorFromSource(
        videoRef.current
      );
      setFaceDescriptor(descriptor);
      setFacePreviewUrl(previewDataUrl);
      stopCamera();
      return descriptor;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to capture face.');
      return null;
    }
  };

  const resetFaceState = () => {
    setFaceDescriptor(null);
    setFacePreviewUrl(null);
    stopCamera();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      if (mode === 'signin') {
        let activeDesc = faceDescriptor;
        if (signInMethod === 'face' && !activeDesc) {
          if (cameraActive) {
            activeDesc = await handleCaptureFace();
          }
          if (!activeDesc) {
            throw new Error('Please capture your face using the camera first.');
          }
        }

        const res = await fetch('/api/farmer/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: signInMethod,
            mobile: signInMethod === 'mobile' ? mobile : undefined,
            aadhaar: signInMethod === 'aadhaar' ? aadhaar : undefined,
            pin: signInMethod !== 'face' ? pin : undefined,
            faceDescriptor: signInMethod === 'face' ? activeDesc : undefined,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Authentication failed');
        stopCamera();
        onAuthenticated(json.farmer as FarmerProfile);
      } else {
        const res = await fetch('/api/farmer/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            registrationType: regChoice,
            mobile: mobile || undefined,
            aadhaar: regChoice === 'aadhaar' ? aadhaar : undefined,
            pin,
            faceDescriptor: enrollFace ? faceDescriptor : null,
            state: homeState,
            preferredLanguage: lang,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Registration failed');
        stopCamera();
        onAuthenticated(json.farmer as FarmerProfile);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to proceed');
    } finally {
      setSubmitting(false);
    }
  };

  const renderFaceCaptureBox = () => (
    <div className="rounded-xl border border-[#DCE6DD] bg-[#F8FAF8] p-4 space-y-3">
      {facePreviewUrl ? (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={facePreviewUrl}
              alt="Captured face preview"
              className="w-16 h-16 rounded-xl object-cover border border-[#15803D]"
            />
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{lt.faceCapturedOk}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={resetFaceState}
            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#CBD8CD] bg-white text-xs font-semibold text-[#3C5042] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lt.retakeFaceBtn}</span>
          </button>
        </div>
      ) : (
        <>
          {cameraActive ? (
            <div className="space-y-3">
              <div className="relative rounded-xl overflow-hidden bg-[#112217] aspect-[4/3] max-h-[220px] mx-auto">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-32 h-40 rounded-full border-2 border-dashed border-white/80" />
                </div>
              </div>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={handleCaptureFace}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>{lt.captureFaceBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="min-h-[40px] px-3 py-2 rounded-lg border border-[#CBD8CD] bg-white text-xs font-semibold text-[#3C5042] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={startCamera}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>{lt.startCameraBtn}</span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAF8] flex flex-col justify-center py-8 px-4 sm:px-6">
      <main className="max-w-lg w-full mx-auto bg-white border border-[#DCE6DD] rounded-2xl p-6 sm:p-8">
        {/* Top language picker */}
        <div className="flex justify-end mb-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A5E50]">
            <Globe className="w-3.5 h-3.5 text-[#15803D]" />
            <select
              aria-label={t.changeLanguage}
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as LanguageCode)}
              className="bg-[#F8FAF8] border border-[#CBD8CD] rounded-md px-2.5 py-1 text-xs font-semibold text-[#112217] focus:outline-none focus:border-[#15803D]"
            >
              {LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.nativeName}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Sasyantra App Icon, App Name, and Tagline */}
        <div className="flex flex-col items-center text-center">
          <img
            src={BRAND_EMBLEM_URL}
            alt="Sasyantra App Icon"
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-2xl object-cover border border-[#DCE6DD]"
          />
          <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#112217] font-display">
            Sasyantra
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-medium text-[#15803D]">
            {t.tagline}
          </p>
        </div>

        <div className="mt-6 pt-6 border-t border-[#E8EFE9]">
          <div className="text-center mb-5">
            <h2 className="text-xl font-semibold text-[#112217]">{lt.pageTitle}</h2>
            <p className="mt-1 text-xs sm:text-sm text-[#4A5E50]">
              {lt.pageSubtitle}
            </p>
          </div>

          {/* Primary Sign In / New Farmer tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F6F1] rounded-lg mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                resetFaceState();
              }}
              className={`min-h-[40px] rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'bg-white text-[#112217] shadow-xs'
                  : 'text-[#4A5E50] hover:text-[#112217]'
              }`}
            >
              {lt.signInTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                resetFaceState();
              }}
              className={`min-h-[40px] rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#112217] shadow-xs'
                  : 'text-[#4A5E50] hover:text-[#112217]'
              }`}
            >
              {lt.registerTab}
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs sm:text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signin' ? (
              <>
                {/* 3-Choice Sign In Method: Mobile | Aadhaar | Face Recognition */}
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F8FAF8] border border-[#DCE6DD] rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setSignInMethod('mobile');
                      setError(null);
                      stopCamera();
                    }}
                    className={`min-h-[38px] px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      signInMethod === 'mobile'
                        ? 'bg-[#15803D] text-white'
                        : 'text-[#3C5042] hover:bg-[#ECF3EC]'
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{lt.methodMobile}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSignInMethod('aadhaar');
                      setError(null);
                      stopCamera();
                    }}
                    className={`min-h-[38px] px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      signInMethod === 'aadhaar'
                        ? 'bg-[#15803D] text-white'
                        : 'text-[#3C5042] hover:bg-[#ECF3EC]'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5 shrink-0" />
                    <span>{lt.methodAadhaar}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSignInMethod('face');
                      setError(null);
                    }}
                    className={`min-h-[38px] px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      signInMethod === 'face'
                        ? 'bg-[#15803D] text-white'
                        : 'text-[#3C5042] hover:bg-[#ECF3EC]'
                    }`}
                  >
                    <ScanFace className="w-3.5 h-3.5 shrink-0" />
                    <span>{lt.methodFace}</span>
                  </button>
                </div>

                {signInMethod === 'mobile' && (
                  <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
                    <span>{lt.mobileLabel}</span>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#6B7F71] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder={lt.mobilePlaceholder}
                        className="w-full min-h-[44px] pl-9 pr-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm font-mono tabular-nums text-[#112217] focus:outline-none focus:border-[#15803D]"
                      />
                    </div>
                  </label>
                )}

                {signInMethod === 'aadhaar' && (
                  <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
                    <span>{lt.aadhaarLabel}</span>
                    <div className="relative">
                      <CreditCard className="w-4 h-4 text-[#6B7F71] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={12}
                        required
                        value={aadhaar}
                        onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))}
                        placeholder={lt.aadhaarPlaceholder}
                        className="w-full min-h-[44px] pl-9 pr-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm font-mono tabular-nums text-[#112217] focus:outline-none focus:border-[#15803D]"
                      />
                    </div>
                  </label>
                )}

                {signInMethod === 'face' ? (
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#4A5E50]">{lt.faceSignInHint}</p>
                    {renderFaceCaptureBox()}
                  </div>
                ) : (
                  <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
                    <span>{lt.pinLabel}</span>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#6B7F71] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder={lt.pinPlaceholder}
                        className="w-full min-h-[44px] pl-9 pr-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm font-mono tabular-nums tracking-widest text-[#112217] focus:outline-none focus:border-[#15803D]"
                      />
                    </div>
                  </label>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span>{signInMethod === 'face' ? lt.signInFaceBtn : lt.signInBtn}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </>
            ) : (
              <>
                {/* Registration Choice: Mobile Number vs Aadhaar Number */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#3C5042]">
                    {lt.registerChoiceLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F8FAF8] border border-[#DCE6DD] rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setRegChoice('mobile');
                        setError(null);
                      }}
                      className={`min-h-[38px] px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        regChoice === 'mobile'
                          ? 'bg-[#15803D] text-white'
                          : 'text-[#3C5042] hover:bg-[#ECF3EC]'
                      }`}
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span>{lt.methodMobile}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRegChoice('aadhaar');
                        setError(null);
                      }}
                      className={`min-h-[38px] px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        regChoice === 'aadhaar'
                          ? 'bg-[#15803D] text-white'
                          : 'text-[#3C5042] hover:bg-[#ECF3EC]'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5 shrink-0" />
                      <span>{lt.methodAadhaar}</span>
                    </button>
                  </div>
                </div>

                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
                  <span>{lt.fullNameLabel}</span>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6B7F71] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={lt.fullNamePlaceholder}
                      className="w-full min-h-[44px] pl-9 pr-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm text-[#112217] focus:outline-none focus:border-[#15803D]"
                    />
                  </div>
                </label>

                {regChoice === 'aadhaar' && (
                  <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
                    <span>{lt.aadhaarLabel}</span>
                    <div className="relative">
                      <CreditCard className="w-4 h-4 text-[#6B7F71] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={12}
                        required
                        value={aadhaar}
                        onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))}
                        placeholder={lt.aadhaarPlaceholder}
                        className="w-full min-h-[44px] pl-9 pr-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm font-mono tabular-nums text-[#112217] focus:outline-none focus:border-[#15803D]"
                      />
                    </div>
                  </label>
                )}

                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
                  <span>
                    {lt.mobileLabel}
                    {regChoice === 'aadhaar' ? ' (Optional)' : ''}
                  </span>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#6B7F71] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required={regChoice === 'mobile'}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder={lt.mobilePlaceholder}
                      className="w-full min-h-[44px] pl-9 pr-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm font-mono tabular-nums text-[#112217] focus:outline-none focus:border-[#15803D]"
                    />
                  </div>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
                    <span>{lt.pinLabel}</span>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#6B7F71] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder={lt.pinPlaceholder}
                        className="w-full min-h-[44px] pl-9 pr-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm font-mono tabular-nums tracking-widest text-[#112217] focus:outline-none focus:border-[#15803D]"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
                    <span>{lt.stateLabel}</span>
                    <select
                      value={homeState}
                      onChange={(e) => setHomeState(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm text-[#112217] focus:outline-none focus:border-[#15803D]"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Optional Face Recognition Enrollment */}
                <label className="flex items-center gap-2.5 text-xs font-semibold text-[#14532D] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={enrollFace}
                    onChange={(e) => {
                      setEnrollFace(e.target.checked);
                      if (!e.target.checked) resetFaceState();
                    }}
                    className="w-4 h-4 accent-[#15803D]"
                  />
                  <ScanFace className="w-4 h-4 text-[#15803D] shrink-0" />
                  <span>{lt.enrollFaceLabel}</span>
                </label>

                {enrollFace && renderFaceCaptureBox()}

                {regChoice === 'aadhaar' && (
                  <p className="text-xs text-[#526658] leading-relaxed">
                    {lt.aadhaarPrivacyNote}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span>{lt.registerBtn}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}

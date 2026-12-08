import { useState } from 'react';
import type { CropName } from '../types/market';

export const BRAND_EMBLEM_URL = '/src/assets/images/sasyantra_brand_emblem_1796721197487.jpg';

const CROP_PHOTO_MAP: Partial<Record<CropName, string>> = {
  Tomato: '/src/assets/images/crop_tomato_1796721196438.jpg',
  Onion: '/src/assets/images/crop_onion_1796721196755.jpg',
  Potato: '/src/assets/images/crop_potato_1796721198226.jpg',
  Brinjal: '/src/assets/images/crop_brinjal_1796721758190.jpg',
  Banana: '/src/assets/images/crop_banana_1796721759820.jpg',
  Mango: '/src/assets/images/crop_mango_1796721759339.jpg',
  Rice: '/src/assets/images/crop_rice_1796721198714.jpg',
  Wheat: '/src/assets/images/crop_wheat_1796721198400.jpg',
};

function BotanicalCropIllustration({ crop }: { crop: CropName }) {
  switch (crop) {
    case 'Cotton':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="cottonBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF6EE" />
              <stop offset="100%" stopColor="#DCE8DA" />
            </linearGradient>
          </defs>
          <rect width="240" height="180" fill="url(#cottonBg)" />
          <path d="M120 165 Q122 120 118 84" stroke="#4D6B4A" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M119 130 Q90 112 72 122 Q86 142 119 134 Z" fill="#5F8459" />
          <path d="M120 114 Q152 94 170 108 Q154 128 120 118 Z" fill="#4C7046" />
          {/* Cotton boll */}
          <path d="M96 92 L120 105 L144 92 L134 114 L106 114 Z" fill="#5A4634" />
          <circle cx="102" cy="74" r="21" fill="#FFFFFF" stroke="#E5EAE3" strokeWidth="2" />
          <circle cx="136" cy="74" r="21" fill="#FFFFFF" stroke="#E5EAE3" strokeWidth="2" />
          <circle cx="120" cy="54" r="23" fill="#FFFFFF" stroke="#E5EAE3" strokeWidth="2" />
          <circle cx="118" cy="78" r="18" fill="#FAFDF9" />
          {/* Smaller side boll */}
          <circle cx="72" cy="86" r="13" fill="#FFFFFF" stroke="#E5EAE3" strokeWidth="1.5" />
          <circle cx="84" cy="92" r="11" fill="#FAFDF9" stroke="#E5EAE3" strokeWidth="1.5" />
          <path d="M68 98 L82 106 L90 96 Z" fill="#5A4634" />
        </svg>
      );
    case 'Groundnut':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="gnBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F9F4E8" />
              <stop offset="100%" stopColor="#EDE2CB" />
            </linearGradient>
          </defs>
          <rect width="240" height="180" fill="url(#gnBg)" />
          <ellipse cx="120" cy="140" rx="76" ry="14" fill="#DDD0B4" />
          {/* Whole peanut pods */}
          <g transform="translate(68 78) rotate(-18)">
            <path d="M0 16 C0 2, 24 0, 32 10 C40 0, 68 2, 68 18 C68 34, 42 36, 33 27 C24 36, 0 32, 0 16 Z" fill="#D5A66A" stroke="#9E6E37" strokeWidth="2.5" />
            <path d="M10 14 L56 14 M12 22 L54 22" stroke="#B68247" strokeWidth="1.5" strokeDasharray="4 3" />
          </g>
          <g transform="translate(115 92) rotate(14)">
            <path d="M0 16 C0 2, 24 0, 32 10 C40 0, 68 2, 68 18 C68 34, 42 36, 33 27 C24 36, 0 32, 0 16 Z" fill="#DDA968" stroke="#9E6E37" strokeWidth="2.5" />
            <path d="M12 13 L56 13 M14 21 L54 21" stroke="#B68247" strokeWidth="1.5" strokeDasharray="4 3" />
          </g>
          {/* Shelled kernels */}
          <ellipse cx="106" cy="128" rx="14" ry="10" fill="#B85C3A" stroke="#853B21" strokeWidth="2" />
          <ellipse cx="134" cy="130" rx="13" ry="9" fill="#C46642" stroke="#853B21" strokeWidth="2" />
          <ellipse cx="120" cy="60" rx="14" ry="10" fill="#B85C3A" stroke="#853B21" strokeWidth="2" />
        </svg>
      );
    case 'Chilli':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="chilliBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDF3F1" />
              <stop offset="100%" stopColor="#F5DFDA" />
            </linearGradient>
          </defs>
          <rect width="240" height="180" fill="url(#chilliBg)" />
          {/* Chilli 1 */}
          <path d="M68 48 C90 46, 108 70, 102 102 C97 125, 76 142, 62 146 C68 132, 74 114, 72 95 C70 76, 62 60, 68 48 Z" fill="#C92A2A" stroke="#941B1B" strokeWidth="2" />
          <path d="M68 48 C65 36, 58 32, 52 30" stroke="#3B7A3E" strokeWidth="4" fill="none" strokeLinecap="round" />
          {/* Chilli 2 */}
          <path d="M116 40 C142 42, 160 72, 150 108 C142 132, 118 150, 102 152 C110 135, 118 112, 116 90 C114 68, 108 52, 116 40 Z" fill="#DF332B" stroke="#991B1B" strokeWidth="2" />
          <path d="M118 40 C116 28, 112 22, 104 20" stroke="#3B7A3E" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          {/* Chilli 3 */}
          <path d="M164 56 C184 60, 194 86, 184 114 C176 132, 158 144, 144 146 C152 130, 158 112, 156 92 C154 76, 154 64, 164 56 Z" fill="#B91C1C" stroke="#881313" strokeWidth="2" />
          <path d="M164 56 C164 44, 160 38, 154 36" stroke="#3B7A3E" strokeWidth="4" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'Maize':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="maizeBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5F8EC" />
              <stop offset="100%" stopColor="#E4ECD3" />
            </linearGradient>
          </defs>
          <rect width="240" height="180" fill="url(#maizeBg)" />
          {/* Cob */}
          <g transform="translate(120 88) rotate(-15)">
            <ellipse cx="0" cy="-6" rx="24" ry="52" fill="#F4B41A" stroke="#C98A09" strokeWidth="2.5" />
            <path d="M-12 -46 L-12 34 M0 -54 L0 42 M12 -46 L12 34" stroke="#D9980B" strokeWidth="1.5" />
            <path d="M-21 -28 L21 -28 M-23 -12 L23 -12 M-23 4 L23 4 M-21 20 L21 20" stroke="#D9980B" strokeWidth="1.5" />
            {/* Green husks */}
            <path d="M-26 6 C-42 28, -32 54, 0 58 C-14 42, -16 20, -26 6 Z" fill="#4E8D44" stroke="#366A2E" strokeWidth="2" />
            <path d="M26 6 C42 28, 32 54, 0 58 C14 42, 16 20, 26 6 Z" fill="#5DA152" stroke="#366A2E" strokeWidth="2" />
            <path d="M-12 34 Q0 62 12 34 Z" fill="#3D7834" />
          </g>
        </svg>
      );
    case 'Turmeric':
    default:
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="turmBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDF6E4" />
              <stop offset="100%" stopColor="#F5E5BF" />
            </linearGradient>
          </defs>
          <rect width="240" height="180" fill="url(#turmBg)" />
          {/* Rhizome */}
          <path d="M56 105 C60 88, 84 82, 108 90 C128 96, 152 84, 174 96 C186 102, 184 120, 168 124 C144 130, 122 118, 96 122 C74 126, 54 120, 56 105 Z" fill="#C97B22" stroke="#92520F" strokeWidth="2.5" />
          <path d="M108 90 C112 72, 126 60, 140 66 C148 70, 146 86, 134 92" fill="#D5872B" stroke="#92520F" strokeWidth="2" />
          {/* Ring lines on rhizome */}
          <path d="M78 88 Q82 104 78 120 M98 89 Q102 105 98 120 M144 91 Q148 108 144 123" stroke="#9E5B13" strokeWidth="1.5" fill="none" />
          {/* Turmeric spice mound */}
          <path d="M84 146 Q120 112 158 146 Z" fill="#E69A00" stroke="#BD7800" strokeWidth="1.5" />
        </svg>
      );
  }
}

export function CropVisual({
  crop,
  alt,
  className = '',
}: {
  crop: CropName;
  alt: string;
  className?: string;
}) {
  const photoUrl = CROP_PHOTO_MAP[crop];
  const [imgFailed, setImgFailed] = useState(false);

  if (!photoUrl || imgFailed) {
    return (
      <div className={`overflow-hidden bg-[#F1F6F1] ${className}`}>
        <BotanicalCropIllustration crop={crop} />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#EEF3EE] ${className}`}>
      <img
        src={photoUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

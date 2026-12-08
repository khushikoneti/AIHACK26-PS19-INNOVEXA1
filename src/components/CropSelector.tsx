import { Check } from 'lucide-react';
import { getCropDisplayName, UI_STRINGS } from '../i18n/translations';
import type { CropName, LanguageCode } from '../types/market';
import { CropVisual } from './CropMedia';

interface CropSelectorProps {
  lang: LanguageCode;
  crops: CropName[];
  selectedCrop: CropName;
  onSelect: (crop: CropName) => void;
}

export function CropSelector({ lang, crops, selectedCrop, onSelect }: CropSelectorProps) {
  const t = UI_STRINGS[lang];

  return (
    <section aria-labelledby="crop-selector-heading">
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <h2 id="crop-selector-heading" className="text-lg font-semibold text-[#112217]">
          {t.selectCropTitle}
        </h2>
        <span className="text-xs text-[#526658]">
          {getCropDisplayName(lang, selectedCrop)} ({selectedCrop})
        </span>
      </div>

      <div
        className={`grid gap-3 md:gap-4 ${
          crops.length === 7
            ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7'
            : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
        }`}
      >
        {crops.map((crop) => {
          const isSelected = crop === selectedCrop;
          const localizedName = getCropDisplayName(lang, crop);
          return (
            <div
              key={crop}
              className={`group flex flex-col bg-white rounded-xl border transition-colors overflow-hidden ${
                isSelected
                  ? 'border-[#15803D] ring-2 ring-[#15803D]/20'
                  : 'border-[#DCE6DD] hover:border-[#94B59A]'
              }`}
            >
              <CropVisual
                crop={crop}
                alt={`${localizedName} (${crop})`}
                className="aspect-[4/3] w-full"
              />
              <div className="p-3 flex flex-col flex-1 justify-between gap-2.5">
                <div>
                  <div className="text-sm font-semibold text-[#112217] leading-snug truncate">
                    {localizedName}
                  </div>
                  {lang !== 'en' && (
                    <div className="text-xs text-[#5E7264] truncate">{crop}</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onSelect(crop)}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] ${
                    isSelected
                      ? 'bg-[#15803D] text-white'
                      : 'bg-[#F1F6F1] text-[#14532D] hover:bg-[#E1EDE2]'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span>{isSelected ? t.selectedLabel : t.selectBtn}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

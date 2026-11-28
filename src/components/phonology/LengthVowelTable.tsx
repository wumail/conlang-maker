/**
 * LengthVowelTable — 元音修饰与双元音表格
 *
 * 显示当前已选基础元音的长度（ː / ˑ / ◌̆）、鼻化（◌̃ / ◌̃ː）、儿化（˞）
 * 及发声态（◌̤ / ◌̰ / ◌̥）修饰变体，并附带独立儿化元音与常见双元音快捷切换区。
 */
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  ALL_BASE_VOWELS,
  COMMON_DIPHTHONGS,
  RHOTIC_VOWELS,
  VOWEL_MODIFIERS,
  applyVowelModifier,
} from "../../data/ipa_data";
import { useVowelModifierLabels } from "../../lib/labelMaps";
import { hasIpaAudio } from "../../utils/ipaAudio";
import { BTN_GHOST } from "../../lib/ui";

interface LengthVowelTableProps {
  selectedVowels: Set<string>;
  onToggle: (phoneme: string) => void;
  onPlay?: (e: React.MouseEvent, phoneme: string) => void;
}

export const LengthVowelTable: React.FC<LengthVowelTableProps> = ({
  selectedVowels,
  onToggle,
  onPlay,
}) => {
  const { t } = useTranslation();
  const modLabels = useVowelModifierLabels();

  const selectedBaseVowels = useMemo(
    () => ALL_BASE_VOWELS.filter((base) => selectedVowels.has(base)),
    [selectedVowels],
  );

  const hasSelectedExtended = useMemo(() => {
    const extended = VOWEL_MODIFIERS.filter((m) => m.tier === "extended");
    return selectedBaseVowels.some((base) =>
      extended.some((m) => selectedVowels.has(applyVowelModifier(base, m.id))),
    );
  }, [selectedBaseVowels, selectedVowels]);

  const [showExtended, setShowExtended] = useState(false);
  const extendedVisible = showExtended || hasSelectedExtended;

  const visibleModifiers = useMemo(
    () =>
      VOWEL_MODIFIERS.filter(
        (m) => m.tier === "core" || extendedVisible,
      ),
    [extendedVisible],
  );

  return (
    <div className="mt-8 space-y-6">
      {/* Vowel Modifiers Matrix */}
      {selectedBaseVowels.length > 0 && (
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="text-sm font-semibold text-base-content/70">
              {t("phonology.inventory.vowelModifiers")}
            </h3>
            <button
              type="button"
              onClick={() => setShowExtended((prev) => !prev)}
              className={BTN_GHOST}
            >
              {extendedVisible ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              {extendedVisible
                ? t("phonology.inventory.hideExtendedModifiers")
                : t("phonology.inventory.showExtendedModifiers")}
            </button>
          </div>
          <p className="text-xs text-base-content/50 mb-3">
            {t("phonology.inventory.vowelModifiersHint")}
          </p>

          <div className="overflow-x-auto">
            <table className="table table-sm table-zebra border border-base-300 bg-base-100">
              <thead>
                <tr className="text-xs">
                  <th className="w-28" />
                  {selectedBaseVowels.map((base) => (
                    <th
                      key={base}
                      className="text-center ipa-char text-base font-normal"
                    >
                      {base}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleModifiers.map((mod) => (
                  <tr key={mod.id}>
                    <td className="text-xs font-medium text-base-content/70 whitespace-nowrap">
                      {modLabels[mod.id] ?? mod.id}{" "}
                      <span className="ipa-char text-base-content/50">
                        ({mod.symbol})
                      </span>
                    </td>
                    {selectedBaseVowels.map((base) => {
                      const variant = applyVowelModifier(base, mod.id);
                      const sel = selectedVowels.has(variant);
                      return (
                        <td key={`${mod.id}-${base}`} className="text-center">
                          <span
                            onClick={() => onToggle(variant)}
                            className={`ipa-char group relative inline-flex items-center justify-center text-base min-w-[32px] h-[26px] px-1 rounded cursor-pointer transition-colors ${
                              sel
                                ? "text-white bg-primary"
                                : "text-primary hover:bg-base-300"
                            }`}
                            title={t("phonology.inventory.toggleModifierVariant", {
                              symbol: variant,
                            })}
                          >
                            {variant}
                            {onPlay && hasIpaAudio(variant) && (
                              <span
                                className="absolute -top-1.5 -right-2 p-1 text-[10px] leading-none opacity-0 group-hover:opacity-60 hover:!opacity-100 hover:scale-125 hover:text-primary transition-all select-none"
                                title={t("phonology.inventory.playAudio", {
                                  symbol: variant,
                                })}
                                onClick={(e) => onPlay(e, variant)}
                              >
                                ▶
                              </span>
                            )}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Rhotic vowels & Common diphthongs */}
      <div className="border-t border-base-300 pt-4">
        <h3 className="text-sm font-semibold text-base-content/70 mb-2">
          {t("phonology.inventory.rhoticAndDiphthongs")}
        </h3>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-base-content/60 mr-1">
              {t("phonology.inventory.rhoticVowels")}:
            </span>
            {RHOTIC_VOWELS.map((v) => {
              const sel = selectedVowels.has(v);
              return (
                <span
                  key={v}
                  onClick={() => onToggle(v)}
                  className={`ipa-char group relative inline-flex items-center justify-center text-base min-w-[30px] h-[26px] px-1.5 rounded cursor-pointer transition-colors ${
                    sel
                      ? "text-white bg-primary"
                      : "text-primary bg-base-100 hover:bg-base-300 border border-base-300"
                  }`}
                  title={t("phonology.inventory.toggleModifierVariant", {
                    symbol: v,
                  })}
                >
                  {v}
                  {onPlay && hasIpaAudio(v) && (
                    <span
                      className="absolute -top-1.5 -right-2 p-1 text-[10px] leading-none opacity-0 group-hover:opacity-60 hover:!opacity-100 hover:scale-125 hover:text-primary transition-all select-none"
                      title={t("phonology.inventory.playAudio", { symbol: v })}
                      onClick={(e) => onPlay(e, v)}
                    >
                      ▶
                    </span>
                  )}
                </span>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-base-content/60 mr-1">
              {t("phonology.inventory.diphthongs")}:
            </span>
            {COMMON_DIPHTHONGS.map((d) => {
              const sel = selectedVowels.has(d);
              return (
                <span
                  key={d}
                  onClick={() => onToggle(d)}
                  className={`ipa-char group relative inline-flex items-center justify-center text-sm min-w-[32px] h-[26px] px-1.5 rounded cursor-pointer transition-colors ${
                    sel
                      ? "text-white bg-primary"
                      : "text-primary bg-base-100 hover:bg-base-300 border border-base-300"
                  }`}
                  title={t("phonology.inventory.toggleModifierVariant", {
                    symbol: d,
                  })}
                >
                  {d}
                  {onPlay && hasIpaAudio(d) && (
                    <span
                      className="absolute -top-1.5 -right-2 p-1 text-[10px] leading-none opacity-0 group-hover:opacity-60 hover:!opacity-100 hover:scale-125 hover:text-primary transition-all select-none"
                      title={t("phonology.inventory.playAudio", { symbol: d })}
                      onClick={(e) => onPlay(e, d)}
                    >
                      ▶
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * ConsonantModifiersTable — 辅音修饰变体表格
 *
 * 显示当前已选基础辅音的送气 (ʰ)、腭化 (ʲ)、唇化 (ʷ)、咽化 (ˤ)、长辅音 (ː)、挤喉 (ʼ)
 * 及扩展变体（浊气声 ʱ、软腭化 ˠ、前鼻化 ᵐ/ⁿ/ᵑ、成音节 ◌̩、齿音化 ◌̪、唯闭 ◌̚）。
 */
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  ALL_BASE_CONSONANTS,
  CONSONANT_MODIFIERS,
  applyConsonantModifier,
} from "../../data/ipa_data";
import { useConsonantModifierLabels } from "../../lib/labelMaps";
import { hasIpaAudio } from "../../utils/ipaAudio";
import { BTN_GHOST } from "../../lib/ui";

interface ConsonantModifiersTableProps {
  selectedConsonants: Set<string>;
  onToggle: (phoneme: string) => void;
  onPlay?: (e: React.MouseEvent, phoneme: string) => void;
}

export const ConsonantModifiersTable: React.FC<ConsonantModifiersTableProps> = ({
  selectedConsonants,
  onToggle,
  onPlay,
}) => {
  const { t } = useTranslation();
  const modLabels = useConsonantModifierLabels();

  const selectedBaseConsonants = useMemo(
    () =>
      ALL_BASE_CONSONANTS.filter(
        (base) => selectedConsonants.has(base) && !base.endsWith("ʼ"),
      ),
    [selectedConsonants],
  );

  const hasSelectedExtended = useMemo(() => {
    const extended = CONSONANT_MODIFIERS.filter((m) => m.tier === "extended");
    return selectedBaseConsonants.some((base) =>
      extended.some((m) =>
        selectedConsonants.has(applyConsonantModifier(base, m.id)),
      ),
    );
  }, [selectedBaseConsonants, selectedConsonants]);

  const [showExtended, setShowExtended] = useState(false);
  const extendedVisible = showExtended || hasSelectedExtended;

  const visibleModifiers = useMemo(
    () =>
      CONSONANT_MODIFIERS.filter(
        (m) => m.tier === "core" || extendedVisible,
      ),
    [extendedVisible],
  );

  if (selectedBaseConsonants.length === 0) return null;

  return (
    <div className="border border-base-300 rounded-lg bg-base-100 p-4">
      <div className="flex items-center justify-between gap-2 mb-1">
        <h3 className="text-sm font-semibold text-base-content/70">
          {t("phonology.inventory.consonantModifiers")}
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
        {t("phonology.inventory.consonantModifiersHint")}
      </p>

      <div className="overflow-x-auto">
        <table className="table table-sm table-zebra border border-base-200">
          <thead>
            <tr className="text-xs">
              <th className="w-32 sticky left-0 bg-base-100 z-10" />
              {selectedBaseConsonants.map((base) => (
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
                <td className="text-xs font-medium text-base-content/70 whitespace-nowrap sticky left-0 bg-base-100 z-10">
                  {modLabels[mod.id] ?? mod.id}{" "}
                  <span className="ipa-char text-base-content/50">
                    ({mod.symbol})
                  </span>
                </td>
                {selectedBaseConsonants.map((base) => {
                  const variant = applyConsonantModifier(base, mod.id);
                  const sel = selectedConsonants.has(variant);
                  return (
                    <td key={`${mod.id}-${base}`} className="text-center">
                      <span
                        onClick={() => onToggle(variant)}
                        className={`ipa-char group relative inline-flex items-center justify-center text-base min-w-[34px] h-[26px] px-1 rounded cursor-pointer transition-colors ${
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
  );
};

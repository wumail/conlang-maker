import React, { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { usePhonoStore } from "../../store/phonoStore";
import { hasIpaAudio, playIpaAudio } from "../../utils/ipaAudio";
import { PHONOLOGY_PRESETS } from "../../data/phonology_presets";
import {
  getImbalanceWarnings,
  getNaturalPair,
  getPhonemeFeatures,
  ImbalanceWarning,
} from "../../data/ipa_features";
import { AlertTriangle, Plus, X } from "lucide-react";
import {
  BADGE,
  BTN_GHOST,
  BTN_OUTLINE_ERROR,
  BTN_PRIMARY,
  INPUT_MONO,
  SECTION_HEADER,
  SELECT,
} from "../../lib/ui";
import { ConsonantCharts } from "./ConsonantCharts";
import { VowelChart } from "./VowelChart";

export const IPAPanel: React.FC = () => {
  const { t } = useTranslation();
  const { config, togglePhoneme, setPhonemeInventory } = usePhonoStore();
  const selectedConsonants = useMemo(
    () => new Set(config.phoneme_inventory.consonants),
    [config.phoneme_inventory.consonants],
  );
  const selectedVowels = useMemo(
    () => new Set(config.phoneme_inventory.vowels),
    [config.phoneme_inventory.vowels],
  );

  const [activeTab, setActiveTab] = useState<"consonants" | "vowels">(
    "consonants",
  );
  const [hoveredPhoneme, setHoveredPhoneme] = useState<string | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>("");
  const [customInput, setCustomInput] = useState<string>("");

  // Imbalance warnings
  const warnings = useMemo<ImbalanceWarning[]>(
    () =>
      getImbalanceWarnings(
        config.phoneme_inventory.consonants,
        config.phoneme_inventory.vowels,
      ),
    [config.phoneme_inventory.consonants, config.phoneme_inventory.vowels],
  );

  // Natural pair highlight
  const highlightPair = hoveredPhoneme ? getNaturalPair(hoveredPhoneme) : undefined;

  // Apply preset
  const handlePreset = (presetId: string) => {
    const preset = PHONOLOGY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(presetId);
    setPhonemeInventory({
      consonants: [...preset.consonants],
      vowels: [...preset.vowels],
    });
  };

  // Clear all selected phonemes
  const handleClearAll = () => {
    setSelectedPresetId("");
    setPhonemeInventory({ consonants: [], vowels: [] });
  };

  const isConsonantSelected = (p: string) => selectedConsonants.has(p);
  const isVowelSelected = (p: string) => selectedVowels.has(p);

  const handleConsonantClick = (phoneme: string) => {
    if (!phoneme) return;
    togglePhoneme(phoneme.normalize("NFC"), "consonants");
  };

  const handleVowelClick = (phoneme: string) => {
    if (!phoneme) return;
    togglePhoneme(phoneme.normalize("NFC"), "vowels");
  };

  const handlePlayAudio = (e: React.MouseEvent, phoneme: string) => {
    e.stopPropagation();
    playIpaAudio(phoneme);
  };

  const normalizedCustom = customInput.trim().normalize("NFC");
  const customFeatures = useMemo(
    () => (normalizedCustom ? getPhonemeFeatures(normalizedCustom) : null),
    [normalizedCustom],
  );

  const handleAddCustom = (target: "consonants" | "vowels") => {
    if (!normalizedCustom) return;
    const exists =
      target === "consonants"
        ? selectedConsonants.has(normalizedCustom)
        : selectedVowels.has(normalizedCustom);
    if (!exists) {
      togglePhoneme(normalizedCustom, target);
    }
    setCustomInput("");
  };

  return (
    <div className="bg-base-100 p-6 min-w-[900px] flex-1">
      {/* Presets bar */}
      <div className="mb-4 flex items-center gap-3">
        <span className="text-sm font-medium text-base-content/70">
          {t("phonology.presets.label")}:
        </span>
        <select
          value={selectedPresetId}
          onChange={(e) => handlePreset(e.target.value)}
          className={`${SELECT}`}
        >
          <option value="" disabled>
            {t("phonology.presets.select")}
          </option>
          {PHONOLOGY_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {t(p.nameKey)} ({p.consonants.length}C + {p.vowels.length}V)
            </option>
          ))}
        </select>
        {selectedPresetId && (
          <button
            onClick={() => setSelectedPresetId("")}
            className={BTN_GHOST}
            title={t("common.close")}
          >
            <X size={12} /> {t("phonology.presets.deselect")}
          </button>
        )}
        <button
          onClick={handleClearAll}
          className={`ml-auto ${BTN_OUTLINE_ERROR}`}
        >
          {t("phonology.presets.clearAll")}
        </button>
      </div>

      {/* Imbalance warnings */}
      {warnings.length > 0 && (
        <div role="alert" className="alert alert-warning alert-soft mb-4">
          <AlertTriangle size={16} />
          <div>
            <span className="text-sm font-medium">
              {t("phonology.imbalance.title")}
            </span>
            <ul className="text-xs list-disc list-inside space-y-0.5">
              {warnings.map((w, i) => (
                <li key={i}>
                  {t(w.key, w.values as Record<string, string | number>)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Selected inventory summary */}
      <div className="mb-4 p-4 bg-base-200/50 rounded-lg border border-base-300 space-y-2">
        <h3 className={SECTION_HEADER}>{t("phonology.inventory.selected")}</h3>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-base-content/60 mr-1">
              {t("phonology.inventory.consonants")} ({selectedConsonants.size}):
            </span>
            {config.phoneme_inventory.consonants.length > 0 ? (
              config.phoneme_inventory.consonants.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleConsonantClick(c)}
                  title={t("phonology.inventory.removePhoneme", { symbol: c })}
                  className="ipa-char text-sm px-1.5 py-0.5 rounded bg-base-100 border border-base-300 text-primary hover:bg-error/15 hover:text-error hover:border-error/40 cursor-pointer transition-colors"
                >
                  {c}
                </button>
              ))
            ) : (
              <span className="text-sm text-base-content/50 italic">
                {t("phonology.inventory.clickToSelect")}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-base-content/60 mr-1">
              {t("phonology.inventory.vowels")} ({selectedVowels.size}):
            </span>
            {config.phoneme_inventory.vowels.length > 0 ? (
              config.phoneme_inventory.vowels.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => handleVowelClick(v)}
                  title={t("phonology.inventory.removePhoneme", { symbol: v })}
                  className="ipa-char text-sm px-1.5 py-0.5 rounded bg-base-100 border border-base-300 text-primary hover:bg-error/15 hover:text-error hover:border-error/40 cursor-pointer transition-colors"
                >
                  {v}
                </button>
              ))
            ) : (
              <span className="text-sm text-base-content/50 italic">
                {t("phonology.inventory.clickToSelect")}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Custom IPA phoneme entry bar */}
      <div className="mb-6 p-3 bg-base-200/30 rounded-lg border border-base-300 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-base-content/70">
          {t("phonology.inventory.customIpa")}:
        </span>
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && normalizedCustom) {
              e.preventDefault();
              handleAddCustom(activeTab);
            }
          }}
          placeholder={t("phonology.inventory.customIpaPlaceholder")}
          className={`${INPUT_MONO} input-sm w-56 ipa-char`}
        />
        <button
          type="button"
          disabled={!normalizedCustom}
          onClick={() => handleAddCustom("consonants")}
          className={BTN_PRIMARY}
        >
          <Plus size={13} />
          {t("phonology.inventory.addToConsonants")}
        </button>
        <button
          type="button"
          disabled={!normalizedCustom}
          onClick={() => handleAddCustom("vowels")}
          className={BTN_PRIMARY}
        >
          <Plus size={13} />
          {t("phonology.inventory.addToVowels")}
        </button>
        {normalizedCustom && hasIpaAudio(normalizedCustom) && (
          <button
            type="button"
            onClick={(e) => handlePlayAudio(e, normalizedCustom)}
            className={BTN_GHOST}
            title={t("phonology.inventory.playAudio", { symbol: normalizedCustom })}
          >
            ▶
          </button>
        )}
        {normalizedCustom && (
          <div className="flex flex-wrap items-center gap-1 ml-1 text-xs text-base-content/60">
            {customFeatures ? (
              <>
                <span>{t("phonology.inventory.recognizedFeatures")}:</span>
                {customFeatures.map((f) => (
                  <span key={f} className={`${BADGE} font-mono`}>
                    +{f}
                  </span>
                ))}
              </>
            ) : (
              <span className="italic">
                {t("phonology.inventory.customPhonemeUnmapped")}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Tabs Layout */}
      <div role="tablist" className="tabs tabs-border mb-6">
        <button
          role="tab"
          className={`tab ${activeTab === "consonants" ? "tab-active" : ""}`}
          onClick={() => setActiveTab("consonants")}
        >
          {t("phonology.inventory.tabs.consonants")}
        </button>
        <button
          role="tab"
          className={`tab ${activeTab === "vowels" ? "tab-active" : ""}`}
          onClick={() => setActiveTab("vowels")}
        >
          {t("phonology.inventory.tabs.vowels")}
        </button>
      </div>

      {activeTab === "consonants" && (
        <ConsonantCharts
          selectedConsonants={selectedConsonants}
          isConsonantSelected={isConsonantSelected}
          handleConsonantClick={handleConsonantClick}
          handlePlayAudio={handlePlayAudio}
          setHoveredPhoneme={setHoveredPhoneme}
          highlightPair={highlightPair}
        />
      )}

      {activeTab === "vowels" && (
        <VowelChart
          selectedVowels={selectedVowels}
          isVowelSelected={isVowelSelected}
          handleVowelClick={handleVowelClick}
          handlePlayAudio={handlePlayAudio}
        />
      )}
    </div>
  );
};

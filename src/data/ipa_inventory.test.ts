import { describe, expect, test } from "bun:test";
import {
  ALL_BASE_CONSONANTS,
  ALL_BASE_VOWELS,
  CO_ARTICULATED_DATA,
  CONSONANT_DATA,
  CONSONANT_MODIFIERS,
  NON_PULMONIC_DATA,
  RHOTIC_VOWELS,
  VOWELS_EXACT,
  VOWEL_MODIFIERS,
  applyConsonantModifier,
  applyVowelModifier,
} from "./ipa_data";
import {
  PHONEME_FEATURES,
  composePhonemeFromFeatures,
  getAllDistinctiveFeatures,
  getNaturalPair,
  getPhonemeFeatures,
} from "./ipa_features";
import { PHONOLOGY_PRESETS } from "./phonology_presets";
import { tokenizePhonemes } from "../core/engines/phonemeTokenizer";
import { basePhoneme, formatSyllables, syllabify } from "../core/engines/syllabifier";
import {
  applyFeatureReplacement,
  applySoundChanges,
  matchesFeatures,
  parseFeatureExpression,
} from "../core/engines/scaEngine";
import { phonemeDistance } from "../core/engines/ipaSearch";
import { generateIPA } from "../core/engines/ipaGenerator";
import { applyMorphophonology } from "../core/engines/morphophonology";
import type { MorphophonologyRule, PhonologyConfig, SCARuleSet } from "../types";

describe("IPA catalog & distinctive features completeness", () => {
  test("every non-empty symbol in ipa_data tables resolves distinctive features", () => {
    const missing: string[] = [];
    for (const p of [...ALL_BASE_CONSONANTS, ...ALL_BASE_VOWELS, ...RHOTIC_VOWELS]) {
      if (!getPhonemeFeatures(p)) missing.push(p);
    }
    expect(missing).toEqual([]);
  });

  test("every symbol in all built-in phonology presets is NFC and resolves features", () => {
    const unmapped: string[] = [];
    const nonNfc: string[] = [];
    for (const preset of PHONOLOGY_PRESETS) {
      for (const p of [...preset.consonants, ...preset.vowels]) {
        if (p !== p.normalize("NFC")) nonNfc.push(`${preset.id}:${p}`);
        if (!getPhonemeFeatures(p)) unmapped.push(`${preset.id}:${p}`);
      }
    }
    expect(nonNfc).toEqual([]);
    expect(unmapped).toEqual([]);
    expect(PHONOLOGY_PRESETS.map((p) => p.id)).toContain("french");
    expect(PHONOLOGY_PRESETS.map((p) => p.id)).toContain("yoruba");
    expect(PHONOLOGY_PRESETS.map((p) => p.id)).toContain("quechua");
    expect(PHONOLOGY_PRESETS.map((p) => p.id)).toContain("xhosa");
  });

  test("click series includes plain, voiceless, voiced, and nasal rows", () => {
    const clickSubcats = NON_PULMONIC_DATA.filter((r) => r.category === "click").map(
      (r) => r.subcategory,
    );
    expect(clickSubcats).toEqual(["plain", "voiceless", "voiced", "nasal"]);
    expect(CONSONANT_DATA.some((r) => r.row.some((c) => c?.[0] === "tʃ"))).toBe(true);
    expect(CO_ARTICULATED_DATA[0]?.phonemes).toContain("d͡b");
    expect(VOWELS_EXACT.length).toBe(19);
  });

  test("all vowel modifiers produce NFC phonemes with resolved features", () => {
    const sampleBases = ["a", "e", "i", "o", "u", "ɛ", "ɔ", "ə", "ɜ", "ø", "ä", "e̞"];
    for (const base of sampleBases) {
      for (const mod of VOWEL_MODIFIERS) {
        const variant = applyVowelModifier(base, mod.id);
        expect(variant).toBe(variant.normalize("NFC"));
        const feats = getPhonemeFeatures(variant);
        expect(feats).not.toBeNull();
        expect(feats).toContain("vowel");
      }
    }
    expect(applyVowelModifier("a", "nasalized")).toBe("ã");
    expect(applyVowelModifier("a", "nasalizedLong")).toBe("ãː");
    expect(applyVowelModifier("ə", "rhotacized")).toBe("ɚ");
    expect(applyVowelModifier("ɜ", "rhotacized")).toBe("ɝ");
    expect(getPhonemeFeatures("a\u0303")).toEqual(getPhonemeFeatures("ã"));
    expect(getPhonemeFeatures("ø̃ː")).toEqual(
      expect.arrayContaining(["vowel", "close_mid", "front", "rounded", "nasalized", "long"]),
    );
    expect(getPhonemeFeatures("äː")).toEqual(
      expect.arrayContaining(["vowel", "open", "central", "unrounded", "long"]),
    );
    // Diphthongs (plain, non-syllabic glide ◌̯, rising, nasalized)
    expect(getPhonemeFeatures("ei̯")).toEqual(
      expect.arrayContaining(["vowel", "diphthong", "close_mid", "front", "unrounded"]),
    );
    expect(getPhonemeFeatures("ou̯")).toEqual(
      expect.arrayContaining(["vowel", "diphthong", "close_mid", "back", "rounded"]),
    );
    expect(getPhonemeFeatures("aɪ")).toEqual(
      expect.arrayContaining(["vowel", "diphthong", "open", "front", "unrounded"]),
    );
    expect(getPhonemeFeatures("i̯a")).toEqual(
      expect.arrayContaining(["vowel", "diphthong", "open", "front", "unrounded"]),
    );
    expect(getPhonemeFeatures("ãĩ")).toEqual(
      expect.arrayContaining(["vowel", "diphthong", "open", "front", "unrounded", "nasalized"]),
    );
  });

  test("all consonant modifiers produce NFC phonemes with resolved features and homorganic prenasalization", () => {
    const sampleBases = ["p", "b", "t", "d", "ʈ", "c", "k", "ɡ", "q", "s", "tʃ", "m", "n", "l", "r"];
    for (const base of sampleBases) {
      for (const mod of CONSONANT_MODIFIERS) {
        const variant = applyConsonantModifier(base, mod.id);
        expect(variant).toBe(variant.normalize("NFC"));
        const feats = getPhonemeFeatures(variant);
        expect(feats).not.toBeNull();
        expect(feats).toContain("consonant");
      }
    }
    expect(applyConsonantModifier("b", "prenasalized")).toBe("ᵐb");
    expect(applyConsonantModifier("d", "prenasalized")).toBe("ⁿd");
    expect(applyConsonantModifier("ɖ", "prenasalized")).toBe("ᶯɖ");
    expect(applyConsonantModifier("ɟ", "prenasalized")).toBe("ᶮɟ");
    expect(applyConsonantModifier("ɡ", "prenasalized")).toBe("ᵑɡ");
    expect(applyConsonantModifier("q", "prenasalized")).toBe("ᶰq");
    expect(getPhonemeFeatures("qʼʷ")).toEqual(
      expect.arrayContaining(["consonant", "stop", "uvular", "voiceless", "ejective", "labialized"]),
    );
    expect(getPhonemeFeatures("tˤː")).toEqual(
      expect.arrayContaining(["consonant", "stop", "alveolar", "voiceless", "pharyngealized", "geminate"]),
    );
    expect(getPhonemeFeatures("xyz_unknown")).toBeNull();
  });

  test("feature catalog and natural pairs include expanded dimensions", () => {
    const allFeats = getAllDistinctiveFeatures();
    for (const expected of [
      "nasalized",
      "long",
      "half_long",
      "extra_short",
      "rhotacized",
      "breathy",
      "creaky",
      "aspirated",
      "ejective",
      "implosive",
      "click",
      "palatalized",
      "labialized",
      "pharyngealized",
      "velarized",
      "prenasalized",
      "syllabic",
      "geminate",
      "unreleased",
    ]) {
      expect(allFeats).toContain(expected);
    }
    expect(Object.keys(PHONEME_FEATURES).length).toBeGreaterThan(250);
    expect(getNaturalPair("tʃ")).toBe("dʒ");
    expect(getNaturalPair("k͡p")).toBe("ɡ͡b");
    expect(getNaturalPair("tˤ")).toBe("dˤ");
  });
});

describe("Compositional SCA feature rules & synthesis", () => {
  test("composePhonemeFromFeatures synthesizes unseen combinations cleanly", () => {
    expect(
      composePhonemeFromFeatures(
        new Set(["vowel", "close_mid", "front", "rounded", "nasalized", "long"]),
      ),
    ).toBe("ø̃ː");
    expect(
      composePhonemeFromFeatures(
        new Set(["consonant", "stop", "uvular", "voiceless", "ejective", "labialized"]),
      ),
    ).toBe("qʼʷ");
    expect(
      composePhonemeFromFeatures(
        new Set(["consonant", "stop", "alveolar", "voiceless", "pharyngealized", "geminate"]),
      ),
    ).toBe("tˤː");
  });

  test("applyFeatureReplacement handles nasalization, denasalization, aspiration, pharyngealization, ejectives, and voicing", () => {
    expect(applyFeatureReplacement("a", { set_features: ["nasalized"], remove_features: [] })).toBe("ã");
    expect(applyFeatureReplacement("ɛ", { set_features: ["nasalized", "long"], remove_features: [] })).toBe("ɛ̃ː");
    expect(applyFeatureReplacement("ã", { set_features: [], remove_features: ["nasalized"] })).toBe("a");
    expect(applyFeatureReplacement("ɔ̃ː", { set_features: [], remove_features: ["long"] })).toBe("ɔ̃");
    expect(applyFeatureReplacement("p", { set_features: ["aspirated"], remove_features: [] })).toBe("pʰ");
    expect(applyFeatureReplacement("pʰ", { set_features: [], remove_features: ["aspirated"] })).toBe("p");
    expect(applyFeatureReplacement("t", { set_features: ["pharyngealized"], remove_features: [] })).toBe("tˤ");
    expect(applyFeatureReplacement("k", { set_features: ["ejective"], remove_features: [] })).toBe("kʼ");
    expect(applyFeatureReplacement("qʼ", { set_features: ["labialized"], remove_features: [] })).toBe("qʼʷ");
    expect(applyFeatureReplacement("qʼʷ", { set_features: [], remove_features: ["labialized"] })).toBe("qʼ");
    expect(applyFeatureReplacement("p", { set_features: ["voiced"], remove_features: [] })).toBe("b");
    expect(applyFeatureReplacement("i", { set_features: ["rounded"], remove_features: [] })).toBe("y");
    expect(applyFeatureReplacement("n", { set_features: ["syllabic"], remove_features: [] })).toBe("n̩");
  });

  test("applySoundChanges nasalizes vowels before nasals via feature rules", () => {
    const ruleSets: SCARuleSet[] = [
      {
        ruleset_id: "rs_nasal",
        name: "Nasalization",
        order: 1,
        rules: [
          {
            rule_id: "r1",
            description: "V > Ṽ / _N",
            target: "",
            replacement: "",
            context_before: "",
            context_after: "",
            exceptions: [],
            feature_mode: true,
            target_features: parseFeatureExpression("[+vowel, -nasalized]"),
            replacement_features: { set_features: ["nasalized"], remove_features: [] },
            context_before_features: null,
            context_after_features: parseFeatureExpression("[+nasal]"),
          },
        ],
      },
    ];
    const res = applySoundChanges("panta", ruleSets, {}, ["p", "t", "n", "a", "ã"]);
    expect(res.result).toBe("pãnta");
    expect(matchesFeatures("ø̃ː", parseFeatureExpression("[+vowel, +nasalized, +long]"))).toBe(true);
  });
});

describe("Tokenizer, syllabifier, stress, morphophonology & IPA distance on extended phonemes", () => {
  test("basePhoneme normalizes NFC nasalized/extra-short vowels and modified consonants", () => {
    expect(basePhoneme("ã")).toBe("a");
    expect(basePhoneme("ãː")).toBe("a");
    expect(basePhoneme("ɛ̃ː")).toBe("ɛ");
    expect(basePhoneme("ă")).toBe("a");
    expect(basePhoneme("ᵐb")).toBe("b");
    expect(basePhoneme("tˤ")).toBe("t");
    expect(basePhoneme("n̩")).toBe("n");
  });

  test("tokenizePhonemes never splits combining diacritics from their base character", () => {
    expect(tokenizePhonemes("pɛ̃ta", ["p", "ɛ", "t", "a"])).toEqual(["p", "ɛ̃", "t", "a"]);
    expect(tokenizePhonemes("pɛ̃ːta", ["p", "ɛ̃ː", "t", "a"])).toEqual(["p", "ɛ̃ː", "t", "a"]);
    expect(tokenizePhonemes("kʼʷãːtˤa", ["kʼʷ", "ãː", "tˤ", "a"])).toEqual(["kʼʷ", "ãː", "tˤ", "a"]);
  });

  test("syllabify supports nasalized vowels, length fallback on nasalized vowels, ejectives, and syllabic sonorants", () => {
    const pt = {
      macros: {},
      syllable_structure: "(C)V(C)",
      blacklist_patterns: [],
      vowel_harmony: { enabled: false, group_a: [], group_b: [] },
      tone_system: { enabled: false, tones: [] },
      stress: null,
    };
    const inv = {
      consonants: ["p", "tˤ", "kʼ", "n"],
      vowels: ["a", "ã", "ɔ̃"],
    };

    // ãː falls back to ã in slot while staying heavy
    const nasalLong = syllabify(["kʼ", "ãː", "tˤ", "ɔ̃"], pt, inv);
    expect(nasalLong.valid).toBe(true);
    expect(formatSyllables(nasalLong.syllables)).toBe("kʼãː.tˤɔ̃");
    expect(nasalLong.syllables[0]?.weight).toBe("heavy");
    expect(nasalLong.syllables[1]?.weight).toBe("light");

    // Syllabic sonorant nucleus via macro
    const syllabicPt = {
      ...pt,
      macros: { N: ["a", "n̩", "l̩"] },
      syllable_structure: "(C)N",
    };
    const syllabicInv = { consonants: ["p", "t", "n̩", "l̩"], vowels: ["a"] };
    const sylRes = syllabify(["p", "a", "t", "n̩"], syllabicPt, syllabicInv);
    expect(sylRes.valid).toBe(true);
    expect(formatSyllables(sylRes.syllables)).toBe("pa.tn̩");
    expect(sylRes.syllables[1]?.nucleus).toEqual(["n̩"]);
  });

  test("generateIPA places penultimate stress accurately with multi-char consonants and nasalized vowels", () => {
    const config: PhonologyConfig = {
      language_id: "lang_ext_stress",
      phoneme_inventory: {
        consonants: ["p", "tʃ", "kʼ", "tˤ", "n"],
        vowels: ["a", "ã", "ãː", "i"],
      },
      romanization_maps: [
        {
          map_id: "m1",
          name: "Default",
          is_default: true,
          rules: [
            { rule_id: "r1", input: "ch", output_phoneme: "tʃ", context_before: "", context_after: "" },
            { rule_id: "r2", input: "k'", output_phoneme: "kʼ", context_before: "", context_after: "" },
            { rule_id: "r3", input: "T", output_phoneme: "tˤ", context_before: "", context_after: "" },
            { rule_id: "r4", input: "ã:", output_phoneme: "ãː", context_before: "", context_after: "" },
            { rule_id: "r5", input: "ã", output_phoneme: "ã", context_before: "", context_after: "" },
            { rule_id: "r6", input: "a", output_phoneme: "a", context_before: "", context_after: "" },
            { rule_id: "r7", input: "i", output_phoneme: "i", context_before: "", context_after: "" },
            { rule_id: "r8", input: "p", output_phoneme: "p", context_before: "", context_after: "" },
            { rule_id: "r9", input: "n", output_phoneme: "n", context_before: "", context_after: "" },
          ],
        },
      ],
      phonotactics: {
        macros: {},
        syllable_structure: "(C)V(C)",
        blacklist_patterns: [],
        vowel_harmony: { enabled: false, group_a: [], group_b: [] },
        tone_system: { enabled: false, tones: [] },
        stress: { position: "penultimate", domain: "word" },
      },
      allophony_rules: [],
    };
    // 3 syllables: pa . kʼãː . tʃi → penultimate stress falls before kʼ
    expect(generateIPA("pak'ã:chi", config).phonemic).toBe("/paˈkʼãːtʃi/");
  });

  test("applyMorphophonology respects negative modifier features like [-nasalized]", () => {
    const config: PhonologyConfig = {
      language_id: "lang_mph_nasal",
      phoneme_inventory: { consonants: ["p", "t", "n"], vowels: ["a", "ã", "e", "ẽ"] },
      romanization_maps: [],
      phonotactics: {
        macros: {},
        syllable_structure: "(C)V(C)",
        blacklist_patterns: [],
        vowel_harmony: { enabled: false, group_a: [], group_b: [] },
        tone_system: { enabled: false, tones: [] },
      },
      allophony_rules: [],
    };
    const rule: MorphophonologyRule = {
      rule_id: "r_oral_only",
      description: "raise oral a only (not nasal ã)",
      priority: 0,
      target: "[+vowel, +open, -nasalized]",
      replacement: "[-open, +close_mid]",
      context_before: "",
      context_after: "+ t",
      feature_mode: true,
      target_features: null,
      replacement_features: null,
      context_before_features: null,
      context_after_features: null,
    };
    expect(applyMorphophonology("pa+ta", [rule], config).surface).toBe("peta");
    expect(applyMorphophonology("pã+ta", [rule], config).surface).toBe("pãta");
  });

  test("phonemeDistance grades vowel height/backness/nasalization and consonant modifiers sensibly", () => {
    expect(phonemeDistance("a", "ã")).toBeGreaterThan(0);
    expect(phonemeDistance("a", "ã")).toBeLessThan(phonemeDistance("a", "i"));
    expect(phonemeDistance("a", "aː")).toBeLessThan(phonemeDistance("a", "u"));
    expect(phonemeDistance("i", "e")).toBeLessThan(phonemeDistance("i", "ɑ"));
    expect(phonemeDistance("t", "tʰ")).toBeLessThan(phonemeDistance("t", "k"));
    expect(phonemeDistance("t", "tˤ")).toBeLessThan(phonemeDistance("t", "m"));
    expect(phonemeDistance("k", "kʼ")).toBeLessThan(phonemeDistance("k", "s"));
    expect(phonemeDistance("a", "t")).toBe(1);
  });
});

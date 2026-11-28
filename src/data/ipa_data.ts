export const PLACES = [
  "Bilabial", "Labiodental", "Linguolabial", "Dental", "Alveolar", "Postalveolar",
  "Retroflex", "(Alveolo-)palatal", "Velar", "Uvular", "Pharyngeal/epiglottal", "Glottal"
];

export const CONSONANT_DATA = [
  {
    manner: "Nasal",
    row: [["m̥", "m"], ["ɱ̊", "ɱ"], ["", "n̼"], ["n̪̊", "n̪"], ["n̥", "n"], ["n̠̊", "n̠"], ["ɳ̊", "ɳ"], ["ɲ̊", "ɲ"], ["ŋ̊", "ŋ"], ["ɴ̥", "ɴ"], null, null]
  },
  {
    manner: "Plosive",
    row: [["p", "b"], ["p̪", "b̪"], ["t̼", "d̼"], ["t̪", "d̪"], ["t", "d"], [], ["ʈ", "ɖ"], ["c", "ɟ"], ["k", "ɡ"], ["q", "ɢ"], ["ʡ", ""], ["ʔ", ""]]
  },
  {
    manner: "Sibilant affricate",
    row: [null, null, null, ["t̪s̪", "d̪z̪"], ["ts", "dz"], ["tʃ", "dʒ"], ["tʂ", "dʐ"], ["tɕ", "dʑ"], null, null, null, null]
  },
  {
    manner: "Non-sibilant affricate",
    row: [["pɸ", "bβ"], ["p̪f", "b̪v"], [], ["t̪θ", "d̪ð"], ["tɹ̝̊", "dɹ̝"], ["t̠ɹ̠̊˔", "d̠ɹ̠˔"], [], ["cç", "ɟʝ"], ["kx", "ɡɣ"], ["qχ", "ɢʁ"], ["ʡʜ", "ʡʢ"], ["ʔh", ""]]
  },
  {
    manner: "Sibilant fricative",
    row: [null, null, null, ["s̪", "z̪"], ["s", "z"], ["ʃ", "ʒ"], ["ʂ", "ʐ"], ["ɕ", "ʑ"], null, null, null, null]
  },
  {
    manner: "Non-sibilant fricative",
    row: [["ɸ", "β"], ["f", "v"], ["θ̼", "ð̼"], ["θ", "ð"], ["θ̠", "ð̠"], ["ɹ̠̊˔", "ɹ̠˔"], ["ɻ̊˔", "ɻ˔"], ["ç", "ʝ"], ["x", "ɣ"], ["χ", "ʁ"], ["ħ", "ʕ"], ["h", "ɦ"]]
  },
  {
    manner: "Approximant",
    row: [["", "β̞"], ["", "ʋ"], [], ["", "ð̞"], ["", "ɹ"], ["", "ɹ̠"], ["", "ɻ"], ["", "j"], ["", "ɰ"], [], [], ["", "˷"]]
  },
  {
    manner: "Tap/flap",
    row: [["", "ⱱ̟"], ["", "ⱱ"], [], [], ["ɾ̥", "ɾ"], [], ["ɽ̊", "ɽ"], [], null, ["", "ɢ̆"], ["", "ʡ̮"], null]
  },
  {
    manner: "Trill",
    row: [["ʙ̥", "ʙ"], [], [], [], ["r̥", "r"], ["", "r̠"], ["ɽ̊r̥", "ɽr"], [], null, ["ʀ̥", "ʀ"], ["ʜ", "ʢ"], null]
  },
  {
    manner: "Lateral affricate",
    row: [null, null, [], [], ["tɬ", "dɮ"], [], ["tꞎ", "d𝼅"], ["c𝼆", "ɟʎ̝"], ["k𝼄", "ɡʟ̝"], [], null, null]
  },
  {
    manner: "Lateral fricative",
    row: [null, null, [], ["ɬ̪", ""], ["ɬ", "ɮ"], [], ["ꞎ", "𝼅"], ["𝼆", "ʎ̝"], ["𝼄", "ʟ̝"], [], null, null]
  },
  {
    manner: "Lateral approximant",
    row: [null, null, [], ["", "l̪"], ["l̥", "l"], ["", "l̠"], ["ɭ̊", "ɭ"], ["ʎ̥", "ʎ"], ["ʟ̥", "ʟ"], ["", "ʟ̠"], null, null]
  },
  {
    manner: "Lateral tap/flap",
    row: [null, null, [], [], ["ɺ̥", "ɺ"], [], ["𝼈̊", "𝼈"], ["", "ʎ̮"], ["", "ʟ̆"], [], null, null]
  }
];

export const NON_PULMONIC_DATA = [
  { category: "implosive", subcategory: "voiced", phonemes: ["ɓ", "ɗ", "ᶑ", "ʄ", "ɠ", "ʛ"] },
  { category: "implosive", subcategory: "voiceless", phonemes: ["ɓ̥", "ɗ̥", "ᶑ̊", "ʄ̊", "ɠ̊", "ʛ̥"] },
  { category: "ejective", subcategory: "stop", phonemes: ["pʼ", "tʼ", "ʈʼ", "cʼ", "kʼ", "qʼ"] },
  { category: "ejective", subcategory: "fricative", phonemes: ["fʼ", "sʼ", "ʂʼ", "ɕʼ", "xʼ", "χʼ", "ɸʼ", "θʼ", "ʃʼ"] },
  { category: "ejective", subcategory: "affricate", phonemes: ["p̪fʼ", "t̪θʼ", "tsʼ", "tʃʼ", "tʂʼ", "tɕʼ", "kxʼ", "qχʼ"] },
  { category: "ejective", subcategory: "lateral", phonemes: ["", "ɬʼ", "tɬʼ", "c𝼆ʼ", "k𝼄ʼ"] },
  { category: "click", subcategory: "plain", phonemes: ["ʘ", "ǀ", "ǃ", "ǁ", "𝼊", "ǂ"] },
  { category: "click", subcategory: "voiceless", phonemes: ["kʘ", "kǀ", "kǃ", "kǁ", "k𝼊", "kǂ"] },
  { category: "click", subcategory: "voiced", phonemes: ["ɡʘ", "ɡǀ", "ɡǃ", "ɡǁ", "ɡ𝼊", "ɡǂ"] },
  { category: "click", subcategory: "nasal", phonemes: ["ŋʘ", "ŋǀ", "ŋǃ", "ŋǁ", "ŋ𝼊", "ŋǂ"] },
];

export const CO_ARTICULATED_DATA = [
  { category: "plosive", subcategory: "", phonemes: ["t͡p", "d͡b", "k͡p", "ɡ͡b", "q͡p"] },
  { category: "nasal", subcategory: "", phonemes: ["ŋ͡m"] },
  { category: "fricativeApproximant", subcategory: "", phonemes: ["ʍ", "w", "ɥ", "ɧ", "ɫ"] },
  { category: "implosive", subcategory: "", phonemes: ["ɠ̊͜ɓ̥", "ɠ͡ɓ"] },
];

export const VOWELS_EXACT = [
  { phonemes: ["i", "y"], x: 0, y: 0 },
  { phonemes: ["ɨ", "ʉ"], x: 200, y: 0 },
  { phonemes: ["ɯ", "u"], x: 400, y: 0 },
  { phonemes: ["ɪ", "ʏ"], x: 100, y: 50 },
  { phonemes: ["", "ʊ"], x: 360, y: 50 },
  { phonemes: ["e", "ø"], x: 66, y: 100 },
  { phonemes: ["ɘ", "ɵ"], x: 233, y: 100 },
  { phonemes: ["ɤ", "o"], x: 400, y: 100 },
  { phonemes: ["e̞", "ø̞"], x: 100, y: 150 },
  { phonemes: ["ə", ""], x: 250, y: 150 },
  { phonemes: ["ɤ̞", "o̞"], x: 400, y: 150 },
  { phonemes: ["ɛ", "œ"], x: 133, y: 200 },
  { phonemes: ["ɜ", "ɞ"], x: 266, y: 200 },
  { phonemes: ["ʌ", "ɔ"], x: 400, y: 200 },
  { phonemes: ["æ", ""], x: 166, y: 250 },
  { phonemes: ["ɐ", ""], x: 283, y: 250 },
  { phonemes: ["a", "ɶ"], x: 200, y: 300 },
  { phonemes: ["ä", ""], x: 300, y: 300 },
  { phonemes: ["ɑ", "ɒ"], x: 400, y: 300 },
];

/** 独立儿化元音符号 */
export const RHOTIC_VOWELS: readonly string[] = ["ɚ", "ɝ"];

/** 常见双元音快捷集合 */
export const COMMON_DIPHTHONGS: readonly string[] = [
  "ai", "au", "ei", "eu", "oi", "ou", "ui", "iu",
  "ia", "ie", "io", "ua", "ue", "uo",
  "aɪ", "eɪ", "ɔɪ", "aʊ", "oʊ", "əʊ", "ɪə", "ɛə", "ʊə",
];

/** 所有基础元音列表（含梯形图全部 33 个非空基础元音） */
export const ALL_BASE_VOWELS: readonly string[] = VOWELS_EXACT.flatMap((v) =>
  v.phonemes.filter((p) => p !== ""),
);

/** 所有基础辅音列表（去重，覆盖肺音、非肺音、协同发音表） */
export const ALL_BASE_CONSONANTS: readonly string[] = Array.from(
  new Set([
    ...CONSONANT_DATA.flatMap((row) =>
      row.row.flatMap((cell) => (cell ? cell.filter((p) => p !== "") : [])),
    ),
    ...NON_PULMONIC_DATA.flatMap((row) => row.phonemes.filter((p) => p !== "")),
    ...CO_ARTICULATED_DATA.flatMap((row) => row.phonemes.filter((p) => p !== "")),
  ]),
);

// ── 元音修饰定义 ─────────────────────────────────────────────────────────────

export type VowelModifierId =
  | "long"
  | "halfLong"
  | "nasalized"
  | "nasalizedLong"
  | "extraShort"
  | "rhotacized"
  | "breathy"
  | "creaky"
  | "voiceless";

export interface VowelModifierDef {
  id: VowelModifierId;
  symbol: string;
  tier: "core" | "extended";
}

export const VOWEL_MODIFIERS: readonly VowelModifierDef[] = [
  { id: "long", symbol: "ː", tier: "core" },
  { id: "halfLong", symbol: "ˑ", tier: "core" },
  { id: "nasalized", symbol: "◌̃", tier: "core" },
  { id: "nasalizedLong", symbol: "◌̃ː", tier: "core" },
  { id: "extraShort", symbol: "◌̆", tier: "extended" },
  { id: "rhotacized", symbol: "˞", tier: "extended" },
  { id: "breathy", symbol: "◌̤", tier: "extended" },
  { id: "creaky", symbol: "◌̰", tier: "extended" },
  { id: "voiceless", symbol: "◌̥", tier: "extended" },
];

/** 对基础元音应用 IPA 修饰符，统一返回 NFC 规范化结果 */
export function applyVowelModifier(base: string, modifierId: VowelModifierId): string {
  switch (modifierId) {
    case "long":
      return `${base}ː`.normalize("NFC");
    case "halfLong":
      return `${base}ˑ`.normalize("NFC");
    case "nasalized":
      return `${base}\u0303`.normalize("NFC");
    case "nasalizedLong":
      return `${`${base}\u0303`.normalize("NFC")}ː`;
    case "extraShort":
      return `${base}\u0306`.normalize("NFC");
    case "rhotacized":
      if (base === "ə") return "ɚ";
      if (base === "ɜ") return "ɝ";
      return `${base}˞`.normalize("NFC");
    case "breathy":
      return `${base}\u0324`.normalize("NFC");
    case "creaky":
      return `${base}\u0330`.normalize("NFC");
    case "voiceless":
      return `${base}\u0325`.normalize("NFC");
  }
}

// ── 辅音修饰定义 ─────────────────────────────────────────────────────────────

export type ConsonantModifierId =
  | "aspirated"
  | "palatalized"
  | "labialized"
  | "pharyngealized"
  | "geminate"
  | "ejective"
  | "breathy"
  | "velarized"
  | "prenasalized"
  | "syllabic"
  | "dental"
  | "unreleased";

export interface ConsonantModifierDef {
  id: ConsonantModifierId;
  symbol: string;
  tier: "core" | "extended";
}

export const CONSONANT_MODIFIERS: readonly ConsonantModifierDef[] = [
  { id: "aspirated", symbol: "ʰ", tier: "core" },
  { id: "palatalized", symbol: "ʲ", tier: "core" },
  { id: "labialized", symbol: "ʷ", tier: "core" },
  { id: "pharyngealized", symbol: "ˤ", tier: "core" },
  { id: "geminate", symbol: "ː", tier: "core" },
  { id: "ejective", symbol: "ʼ", tier: "core" },
  { id: "breathy", symbol: "ʱ", tier: "extended" },
  { id: "velarized", symbol: "ˠ", tier: "extended" },
  { id: "prenasalized", symbol: "ᵐ/ⁿ/ᵑ", tier: "extended" },
  { id: "syllabic", symbol: "◌̩", tier: "extended" },
  { id: "dental", symbol: "◌̪", tier: "extended" },
  { id: "unreleased", symbol: "̚", tier: "extended" },
];

const BILABIAL_LABIODENTAL_BASES = new Set(["p", "b", "ɸ", "β", "f", "v", "ɓ", "pɸ", "bβ", "p̪", "b̪", "p̪f", "b̪v"]);
const RETROFLEX_BASES = new Set(["ʈ", "ɖ", "ʂ", "ʐ", "tʂ", "dʐ", "ᶑ", "ɽ", "ɻ", "ɭ"]);
const PALATAL_BASES = new Set(["c", "ɟ", "ç", "ʝ", "ɕ", "ʑ", "tɕ", "dʑ", "ʄ", "cç", "ɟʝ"]);
const VELAR_BASES = new Set(["k", "ɡ", "g", "x", "ɣ", "kx", "ɡɣ", "ɠ", "k͡p", "ɡ͡b"]);
const UVULAR_BASES = new Set(["q", "ɢ", "χ", "ʁ", "qχ", "ɢʁ", "ʛ", "q͡p"]);

/** 根据基础辅音发音部位选择同部位前鼻化前缀（ᵐ / ⁿ / ᶯ / ᶮ / ᵑ / ᶰ） */
export function prenasalPrefixFor(base: string): string {
  if (BILABIAL_LABIODENTAL_BASES.has(base)) return "ᵐ";
  if (RETROFLEX_BASES.has(base)) return "ᶯ";
  if (PALATAL_BASES.has(base)) return "ᶮ";
  if (VELAR_BASES.has(base)) return "ᵑ";
  if (UVULAR_BASES.has(base)) return "ᶰ";
  return "ⁿ";
}

/** 对基础辅音应用 IPA 修饰符，统一返回 NFC 规范化结果 */
export function applyConsonantModifier(base: string, modifierId: ConsonantModifierId): string {
  switch (modifierId) {
    case "aspirated":
      return `${base}ʰ`.normalize("NFC");
    case "breathy":
      return `${base}ʱ`.normalize("NFC");
    case "palatalized":
      return `${base}ʲ`.normalize("NFC");
    case "labialized":
      return `${base}ʷ`.normalize("NFC");
    case "pharyngealized":
      return `${base}ˤ`.normalize("NFC");
    case "velarized":
      return `${base}ˠ`.normalize("NFC");
    case "geminate":
      return `${base}ː`.normalize("NFC");
    case "ejective":
      return base.endsWith("ʼ") ? base : `${base}ʼ`.normalize("NFC");
    case "prenasalized":
      return `${prenasalPrefixFor(base)}${base}`.normalize("NFC");
    case "syllabic":
      return `${base}\u0329`.normalize("NFC");
    case "dental":
      return `${base}\u032A`.normalize("NFC");
    case "unreleased":
      return `${base}\u031A`.normalize("NFC");
  }
}

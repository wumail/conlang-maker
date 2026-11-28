/**
 * 音素区分特征标注 (Distinctive Features) 与组合式特征解析引擎
 *
 * 1. 静态内置覆盖 ipa_data.ts 中全部肺音、非肺音、协同发音、元音、儿化元音及高频修饰音素；
 * 2. 提供纯函数 `getPhonemeFeatures(phoneme)`，可对任意合法 IPA 修饰组合（如 ɔ̃ː、qʼʷ、tˤː、pʰʲ、m̩）
 *    按附加符号动态解析完整区分特征；
 * 3. 提供 `composePhonemeFromFeatures(features)`，供 SCA 与形态音位引擎进行组合式音变合成。
 */
import { applyVowelModifier, prenasalPrefixFor } from "./ipa_data";

export const PHONEME_FEATURES: Record<string, string[]> = {
  // ── 塞音 (Plosives) ───────────────────────────────────────────────────────
  "p": ["consonant", "stop", "bilabial", "voiceless"],
  "b": ["consonant", "stop", "bilabial", "voiced"],
  "p̪": ["consonant", "stop", "labiodental", "voiceless"],
  "b̪": ["consonant", "stop", "labiodental", "voiced"],
  "t̼": ["consonant", "stop", "linguolabial", "voiceless"],
  "d̼": ["consonant", "stop", "linguolabial", "voiced"],
  "t̪": ["consonant", "stop", "dental", "voiceless"],
  "d̪": ["consonant", "stop", "dental", "voiced"],
  "t": ["consonant", "stop", "alveolar", "voiceless"],
  "d": ["consonant", "stop", "alveolar", "voiced"],
  "ʈ": ["consonant", "stop", "retroflex", "voiceless"],
  "ɖ": ["consonant", "stop", "retroflex", "voiced"],
  "c": ["consonant", "stop", "palatal", "voiceless"],
  "ɟ": ["consonant", "stop", "palatal", "voiced"],
  "k": ["consonant", "stop", "velar", "voiceless"],
  "ɡ": ["consonant", "stop", "velar", "voiced"],
  "g": ["consonant", "stop", "velar", "voiced"],
  "q": ["consonant", "stop", "uvular", "voiceless"],
  "ɢ": ["consonant", "stop", "uvular", "voiced"],
  "ʡ": ["consonant", "stop", "epiglottal", "voiceless"],
  "ʔ": ["consonant", "stop", "glottal", "voiceless"],

  // ── 鼻音 (Nasals) ─────────────────────────────────────────────────────────
  "m": ["consonant", "nasal", "bilabial", "voiced"],
  "m̥": ["consonant", "nasal", "bilabial", "voiceless"],
  "ɱ": ["consonant", "nasal", "labiodental", "voiced"],
  "ɱ̊": ["consonant", "nasal", "labiodental", "voiceless"],
  "n̼": ["consonant", "nasal", "linguolabial", "voiced"],
  "n̪": ["consonant", "nasal", "dental", "voiced"],
  "n̪̊": ["consonant", "nasal", "dental", "voiceless"],
  "n": ["consonant", "nasal", "alveolar", "voiced"],
  "n̥": ["consonant", "nasal", "alveolar", "voiceless"],
  "n̠": ["consonant", "nasal", "postalveolar", "voiced"],
  "n̠̊": ["consonant", "nasal", "postalveolar", "voiceless"],
  "ɳ": ["consonant", "nasal", "retroflex", "voiced"],
  "ɳ̊": ["consonant", "nasal", "retroflex", "voiceless"],
  "ɲ": ["consonant", "nasal", "palatal", "voiced"],
  "ɲ̊": ["consonant", "nasal", "palatal", "voiceless"],
  "ŋ": ["consonant", "nasal", "velar", "voiced"],
  "ŋ̊": ["consonant", "nasal", "velar", "voiceless"],
  "ɴ": ["consonant", "nasal", "uvular", "voiced"],
  "ɴ̥": ["consonant", "nasal", "uvular", "voiceless"],

  // ── 颤音 (Trills) ─────────────────────────────────────────────────────────
  "ʙ": ["consonant", "trill", "bilabial", "voiced"],
  "ʙ̥": ["consonant", "trill", "bilabial", "voiceless"],
  "r": ["consonant", "trill", "alveolar", "voiced"],
  "r̥": ["consonant", "trill", "alveolar", "voiceless"],
  "r̠": ["consonant", "trill", "postalveolar", "voiced"],
  "ɽr": ["consonant", "trill", "retroflex", "voiced"],
  "ɽ̊r̥": ["consonant", "trill", "retroflex", "voiceless"],
  "ʀ": ["consonant", "trill", "uvular", "voiced"],
  "ʀ̥": ["consonant", "trill", "uvular", "voiceless"],
  "ʜ": ["consonant", "trill", "epiglottal", "voiceless"],
  "ʢ": ["consonant", "trill", "epiglottal", "voiced"],

  // ── 闪音 / 弹音 (Taps & Flaps) ────────────────────────────────────────────
  "ⱱ̟": ["consonant", "tap", "bilabial", "voiced"],
  "ⱱ": ["consonant", "tap", "labiodental", "voiced"],
  "ɾ": ["consonant", "tap", "alveolar", "voiced"],
  "ɾ̥": ["consonant", "tap", "alveolar", "voiceless"],
  "ɽ": ["consonant", "tap", "retroflex", "voiced"],
  "ɽ̊": ["consonant", "tap", "retroflex", "voiceless"],
  "ɢ̆": ["consonant", "tap", "uvular", "voiced"],
  "ʡ̮": ["consonant", "tap", "epiglottal", "voiced"],

  // ── 擦音 (Fricatives) ─────────────────────────────────────────────────────
  "ɸ": ["consonant", "fricative", "bilabial", "voiceless"],
  "β": ["consonant", "fricative", "bilabial", "voiced"],
  "f": ["consonant", "fricative", "labiodental", "voiceless"],
  "v": ["consonant", "fricative", "labiodental", "voiced"],
  "θ̼": ["consonant", "fricative", "linguolabial", "voiceless"],
  "ð̼": ["consonant", "fricative", "linguolabial", "voiced"],
  "θ": ["consonant", "fricative", "dental", "voiceless"],
  "ð": ["consonant", "fricative", "dental", "voiced"],
  "s̪": ["consonant", "fricative", "dental", "voiceless", "sibilant"],
  "z̪": ["consonant", "fricative", "dental", "voiced", "sibilant"],
  "θ̠": ["consonant", "fricative", "alveolar", "voiceless"],
  "ð̠": ["consonant", "fricative", "alveolar", "voiced"],
  "s": ["consonant", "fricative", "alveolar", "voiceless", "sibilant"],
  "z": ["consonant", "fricative", "alveolar", "voiced", "sibilant"],
  "ʃ": ["consonant", "fricative", "postalveolar", "voiceless", "sibilant"],
  "ʒ": ["consonant", "fricative", "postalveolar", "voiced", "sibilant"],
  "ɹ̠̊˔": ["consonant", "fricative", "postalveolar", "voiceless"],
  "ɹ̠˔": ["consonant", "fricative", "postalveolar", "voiced"],
  "ʂ": ["consonant", "fricative", "retroflex", "voiceless", "sibilant"],
  "ʐ": ["consonant", "fricative", "retroflex", "voiced", "sibilant"],
  "ɻ̊˔": ["consonant", "fricative", "retroflex", "voiceless"],
  "ɻ˔": ["consonant", "fricative", "retroflex", "voiced"],
  "ɕ": ["consonant", "fricative", "alveolopalatal", "voiceless", "sibilant"],
  "ʑ": ["consonant", "fricative", "alveolopalatal", "voiced", "sibilant"],
  "ç": ["consonant", "fricative", "palatal", "voiceless"],
  "ʝ": ["consonant", "fricative", "palatal", "voiced"],
  "x": ["consonant", "fricative", "velar", "voiceless"],
  "ɣ": ["consonant", "fricative", "velar", "voiced"],
  "χ": ["consonant", "fricative", "uvular", "voiceless"],
  "ʁ": ["consonant", "fricative", "uvular", "voiced"],
  "ħ": ["consonant", "fricative", "pharyngeal", "voiceless"],
  "ʕ": ["consonant", "fricative", "pharyngeal", "voiced"],
  "h": ["consonant", "fricative", "glottal", "voiceless"],
  "ɦ": ["consonant", "fricative", "glottal", "voiced"],

  // ── 近音 (Approximants) ───────────────────────────────────────────────────
  "β̞": ["consonant", "approximant", "bilabial", "voiced"],
  "ʋ": ["consonant", "approximant", "labiodental", "voiced"],
  "ð̞": ["consonant", "approximant", "dental", "voiced"],
  "ɹ": ["consonant", "approximant", "alveolar", "voiced"],
  "ɹ̠": ["consonant", "approximant", "postalveolar", "voiced"],
  "ɻ": ["consonant", "approximant", "retroflex", "voiced"],
  "j": ["consonant", "approximant", "palatal", "voiced"],
  "ɰ": ["consonant", "approximant", "velar", "voiced"],
  "w": ["consonant", "approximant", "labiovelar", "voiced"],
  "ɥ": ["consonant", "approximant", "labiopalatal", "voiced"],
  "˷": ["consonant", "approximant", "glottal", "voiced", "creaky"],

  // ── 边音 (Lateral approximants, fricatives, affricates, taps) ─────────────
  "l̪": ["consonant", "lateral", "dental", "voiced"],
  "l": ["consonant", "lateral", "alveolar", "voiced"],
  "l̥": ["consonant", "lateral", "alveolar", "voiceless"],
  "l̠": ["consonant", "lateral", "postalveolar", "voiced"],
  "ɭ": ["consonant", "lateral", "retroflex", "voiced"],
  "ɭ̊": ["consonant", "lateral", "retroflex", "voiceless"],
  "ʎ": ["consonant", "lateral", "palatal", "voiced"],
  "ʎ̥": ["consonant", "lateral", "palatal", "voiceless"],
  "ʟ": ["consonant", "lateral", "velar", "voiced"],
  "ʟ̥": ["consonant", "lateral", "velar", "voiceless"],
  "ʟ̠": ["consonant", "lateral", "uvular", "voiced"],
  "ɫ": ["consonant", "lateral", "alveolar", "voiced", "velarized"],

  "ɬ̪": ["consonant", "lateral_fricative", "dental", "voiceless"],
  "ɬ": ["consonant", "lateral_fricative", "alveolar", "voiceless"],
  "ɮ": ["consonant", "lateral_fricative", "alveolar", "voiced"],
  "ꞎ": ["consonant", "lateral_fricative", "retroflex", "voiceless"],
  "𝼅": ["consonant", "lateral_fricative", "retroflex", "voiced"],
  "𝼆": ["consonant", "lateral_fricative", "palatal", "voiceless"],
  "ʎ̝": ["consonant", "lateral_fricative", "palatal", "voiced"],
  "𝼄": ["consonant", "lateral_fricative", "velar", "voiceless"],
  "ʟ̝": ["consonant", "lateral_fricative", "velar", "voiced"],

  "tɬ": ["consonant", "lateral_affricate", "alveolar", "voiceless"],
  "dɮ": ["consonant", "lateral_affricate", "alveolar", "voiced"],
  "tꞎ": ["consonant", "lateral_affricate", "retroflex", "voiceless"],
  "d𝼅": ["consonant", "lateral_affricate", "retroflex", "voiced"],
  "c𝼆": ["consonant", "lateral_affricate", "palatal", "voiceless"],
  "ɟʎ̝": ["consonant", "lateral_affricate", "palatal", "voiced"],
  "k𝼄": ["consonant", "lateral_affricate", "velar", "voiceless"],
  "ɡʟ̝": ["consonant", "lateral_affricate", "velar", "voiced"],

  "ɺ": ["consonant", "lateral_tap", "alveolar", "voiced"],
  "ɺ̥": ["consonant", "lateral_tap", "alveolar", "voiceless"],
  "𝼈": ["consonant", "lateral_tap", "retroflex", "voiced"],
  "𝼈̊": ["consonant", "lateral_tap", "retroflex", "voiceless"],
  "ʎ̮": ["consonant", "lateral_tap", "palatal", "voiced"],
  "ʟ̆": ["consonant", "lateral_tap", "velar", "voiced"],

  // ── 塞擦音 (Affricates) ───────────────────────────────────────────────────
  "t̪s̪": ["consonant", "affricate", "dental", "voiceless", "sibilant"],
  "d̪z̪": ["consonant", "affricate", "dental", "voiced", "sibilant"],
  "ts": ["consonant", "affricate", "alveolar", "voiceless", "sibilant"],
  "dz": ["consonant", "affricate", "alveolar", "voiced", "sibilant"],
  "tʃ": ["consonant", "affricate", "postalveolar", "voiceless", "sibilant"],
  "dʒ": ["consonant", "affricate", "postalveolar", "voiced", "sibilant"],
  "t̠ʃ": ["consonant", "affricate", "postalveolar", "voiceless", "sibilant"],
  "d̠ʒ": ["consonant", "affricate", "postalveolar", "voiced", "sibilant"],
  "tʂ": ["consonant", "affricate", "retroflex", "voiceless", "sibilant"],
  "dʐ": ["consonant", "affricate", "retroflex", "voiced", "sibilant"],
  "tɕ": ["consonant", "affricate", "alveolopalatal", "voiceless", "sibilant"],
  "dʑ": ["consonant", "affricate", "alveolopalatal", "voiced", "sibilant"],
  "pɸ": ["consonant", "affricate", "bilabial", "voiceless"],
  "bβ": ["consonant", "affricate", "bilabial", "voiced"],
  "p̪f": ["consonant", "affricate", "labiodental", "voiceless"],
  "b̪v": ["consonant", "affricate", "labiodental", "voiced"],
  "t̪θ": ["consonant", "affricate", "dental", "voiceless"],
  "d̪ð": ["consonant", "affricate", "dental", "voiced"],
  "tɹ̝̊": ["consonant", "affricate", "alveolar", "voiceless"],
  "dɹ̝": ["consonant", "affricate", "alveolar", "voiced"],
  "t̠ɹ̠̊˔": ["consonant", "affricate", "postalveolar", "voiceless"],
  "d̠ɹ̠˔": ["consonant", "affricate", "postalveolar", "voiced"],
  "cç": ["consonant", "affricate", "palatal", "voiceless"],
  "ɟʝ": ["consonant", "affricate", "palatal", "voiced"],
  "kx": ["consonant", "affricate", "velar", "voiceless"],
  "ɡɣ": ["consonant", "affricate", "velar", "voiced"],
  "qχ": ["consonant", "affricate", "uvular", "voiceless"],
  "ɢʁ": ["consonant", "affricate", "uvular", "voiced"],
  "ʡʜ": ["consonant", "affricate", "epiglottal", "voiceless"],
  "ʡʢ": ["consonant", "affricate", "epiglottal", "voiced"],
  "ʔh": ["consonant", "affricate", "glottal", "voiceless"],

  // ── 协同发音辅音 (Co-articulated consonants) ──────────────────────────────
  "t͡p": ["consonant", "stop", "labioalveolar", "voiceless"],
  "d͡b": ["consonant", "stop", "labioalveolar", "voiced"],
  "k͡p": ["consonant", "stop", "labiovelar", "voiceless"],
  "ɡ͡b": ["consonant", "stop", "labiovelar", "voiced"],
  "q͡p": ["consonant", "stop", "labiouvular", "voiceless"],
  "ŋ͡m": ["consonant", "nasal", "labiovelar", "voiced"],
  "ʍ": ["consonant", "fricative", "labiovelar", "voiceless"],
  "ɧ": ["consonant", "fricative", "velar", "postalveolar", "voiceless"],
  "ɠ͡ɓ": ["consonant", "implosive", "labiovelar", "voiced"],
  "ɠ̊͜ɓ̥": ["consonant", "implosive", "labiovelar", "voiceless"],

  // ── 非肺音：内爆音 (Implosives) ───────────────────────────────────────────
  "ɓ": ["consonant", "implosive", "bilabial", "voiced"],
  "ɗ": ["consonant", "implosive", "alveolar", "voiced"],
  "ᶑ": ["consonant", "implosive", "retroflex", "voiced"],
  "ʄ": ["consonant", "implosive", "palatal", "voiced"],
  "ɠ": ["consonant", "implosive", "velar", "voiced"],
  "ʛ": ["consonant", "implosive", "uvular", "voiced"],
  "ɓ̥": ["consonant", "implosive", "bilabial", "voiceless"],
  "ɗ̥": ["consonant", "implosive", "alveolar", "voiceless"],
  "ᶑ̊": ["consonant", "implosive", "retroflex", "voiceless"],
  "ʄ̊": ["consonant", "implosive", "palatal", "voiceless"],
  "ɠ̊": ["consonant", "implosive", "velar", "voiceless"],
  "ʛ̥": ["consonant", "implosive", "uvular", "voiceless"],

  // ── 非肺音：挤喉音 (Ejectives) ────────────────────────────────────────────
  "pʼ": ["consonant", "stop", "bilabial", "voiceless", "ejective"],
  "tʼ": ["consonant", "stop", "alveolar", "voiceless", "ejective"],
  "ʈʼ": ["consonant", "stop", "retroflex", "voiceless", "ejective"],
  "cʼ": ["consonant", "stop", "palatal", "voiceless", "ejective"],
  "kʼ": ["consonant", "stop", "velar", "voiceless", "ejective"],
  "qʼ": ["consonant", "stop", "uvular", "voiceless", "ejective"],
  "ɸʼ": ["consonant", "fricative", "bilabial", "voiceless", "ejective"],
  "fʼ": ["consonant", "fricative", "labiodental", "voiceless", "ejective"],
  "θʼ": ["consonant", "fricative", "dental", "voiceless", "ejective"],
  "sʼ": ["consonant", "fricative", "alveolar", "voiceless", "sibilant", "ejective"],
  "ʃʼ": ["consonant", "fricative", "postalveolar", "voiceless", "sibilant", "ejective"],
  "ʂʼ": ["consonant", "fricative", "retroflex", "voiceless", "sibilant", "ejective"],
  "ɕʼ": ["consonant", "fricative", "alveolopalatal", "voiceless", "sibilant", "ejective"],
  "xʼ": ["consonant", "fricative", "velar", "voiceless", "ejective"],
  "χʼ": ["consonant", "fricative", "uvular", "voiceless", "ejective"],
  "p̪fʼ": ["consonant", "affricate", "labiodental", "voiceless", "ejective"],
  "t̪θʼ": ["consonant", "affricate", "dental", "voiceless", "ejective"],
  "tsʼ": ["consonant", "affricate", "alveolar", "voiceless", "sibilant", "ejective"],
  "tʃʼ": ["consonant", "affricate", "postalveolar", "voiceless", "sibilant", "ejective"],
  "t̠ʃʼ": ["consonant", "affricate", "postalveolar", "voiceless", "sibilant", "ejective"],
  "tʂʼ": ["consonant", "affricate", "retroflex", "voiceless", "sibilant", "ejective"],
  "ʈʂʼ": ["consonant", "affricate", "retroflex", "voiceless", "sibilant", "ejective"],
  "tɕʼ": ["consonant", "affricate", "alveolopalatal", "voiceless", "sibilant", "ejective"],
  "kxʼ": ["consonant", "affricate", "velar", "voiceless", "ejective"],
  "qχʼ": ["consonant", "affricate", "uvular", "voiceless", "ejective"],
  "ɬʼ": ["consonant", "lateral_fricative", "alveolar", "voiceless", "ejective"],
  "tɬʼ": ["consonant", "lateral_affricate", "alveolar", "voiceless", "ejective"],
  "c𝼆ʼ": ["consonant", "lateral_affricate", "palatal", "voiceless", "ejective"],
  "k𝼄ʼ": ["consonant", "lateral_affricate", "velar", "voiceless", "ejective"],

  // ── 非肺音：搭嘴音 (Clicks) ───────────────────────────────────────────────
  "ʘ": ["consonant", "click", "bilabial", "voiceless"],
  "ǀ": ["consonant", "click", "dental", "voiceless"],
  "ǃ": ["consonant", "click", "alveolar", "voiceless"],
  "ǁ": ["consonant", "click", "alveolar", "lateral", "voiceless"],
  "𝼊": ["consonant", "click", "retroflex", "voiceless"],
  "ǂ": ["consonant", "click", "palatal", "voiceless"],
  "kʘ": ["consonant", "click", "bilabial", "voiceless"],
  "kǀ": ["consonant", "click", "dental", "voiceless"],
  "kǃ": ["consonant", "click", "alveolar", "voiceless"],
  "kǁ": ["consonant", "click", "alveolar", "lateral", "voiceless"],
  "k𝼊": ["consonant", "click", "retroflex", "voiceless"],
  "kǂ": ["consonant", "click", "palatal", "voiceless"],
  "ɡʘ": ["consonant", "click", "bilabial", "voiced"],
  "ɡǀ": ["consonant", "click", "dental", "voiced"],
  "ɡǃ": ["consonant", "click", "alveolar", "voiced"],
  "ɡǁ": ["consonant", "click", "alveolar", "lateral", "voiced"],
  "ɡ𝼊": ["consonant", "click", "retroflex", "voiced"],
  "ɡǂ": ["consonant", "click", "palatal", "voiced"],
  "ŋʘ": ["consonant", "click", "nasal", "bilabial", "voiced"],
  "ŋǀ": ["consonant", "click", "nasal", "dental", "voiced"],
  "ŋǃ": ["consonant", "click", "nasal", "alveolar", "voiced"],
  "ŋǁ": ["consonant", "click", "nasal", "alveolar", "lateral", "voiced"],
  "ŋ𝼊": ["consonant", "click", "nasal", "retroflex", "voiced"],
  "ŋǂ": ["consonant", "click", "nasal", "palatal", "voiced"],

  // ── 高频修饰辅音：送气 / 浊气声 / 腭化 / 唇化 / 咽化 / 前鼻化 / 成音节 / 长辅音 ─
  "pʰ": ["consonant", "stop", "bilabial", "voiceless", "aspirated"],
  "tʰ": ["consonant", "stop", "alveolar", "voiceless", "aspirated"],
  "ʈʰ": ["consonant", "stop", "retroflex", "voiceless", "aspirated"],
  "cʰ": ["consonant", "stop", "palatal", "voiceless", "aspirated"],
  "kʰ": ["consonant", "stop", "velar", "voiceless", "aspirated"],
  "qʰ": ["consonant", "stop", "uvular", "voiceless", "aspirated"],
  "tsʰ": ["consonant", "affricate", "alveolar", "voiceless", "sibilant", "aspirated"],
  "tʃʰ": ["consonant", "affricate", "postalveolar", "voiceless", "sibilant", "aspirated"],
  "tʂʰ": ["consonant", "affricate", "retroflex", "voiceless", "sibilant", "aspirated"],
  "tɕʰ": ["consonant", "affricate", "alveolopalatal", "voiceless", "sibilant", "aspirated"],
  "tɬʰ": ["consonant", "lateral_affricate", "alveolar", "voiceless", "aspirated"],

  "bʱ": ["consonant", "stop", "bilabial", "voiced", "breathy"],
  "dʱ": ["consonant", "stop", "alveolar", "voiced", "breathy"],
  "ɖʱ": ["consonant", "stop", "retroflex", "voiced", "breathy"],
  "ɟʱ": ["consonant", "stop", "palatal", "voiced", "breathy"],
  "ɡʱ": ["consonant", "stop", "velar", "voiced", "breathy"],
  "dʒʱ": ["consonant", "affricate", "postalveolar", "voiced", "sibilant", "breathy"],
  "bʰ": ["consonant", "stop", "bilabial", "voiced", "aspirated", "breathy"],
  "dʰ": ["consonant", "stop", "alveolar", "voiced", "aspirated", "breathy"],
  "ɖʰ": ["consonant", "stop", "retroflex", "voiced", "aspirated", "breathy"],
  "ɡʰ": ["consonant", "stop", "velar", "voiced", "aspirated", "breathy"],
  "dʒʰ": ["consonant", "affricate", "postalveolar", "voiced", "sibilant", "aspirated", "breathy"],

  "kʷ": ["consonant", "stop", "velar", "voiceless", "labialized"],
  "ɡʷ": ["consonant", "stop", "velar", "voiced", "labialized"],
  "qʷ": ["consonant", "stop", "uvular", "voiceless", "labialized"],
  "ɢʷ": ["consonant", "stop", "uvular", "voiced", "labialized"],
  "xʷ": ["consonant", "fricative", "velar", "voiceless", "labialized"],
  "ɣʷ": ["consonant", "fricative", "velar", "voiced", "labialized"],
  "χʷ": ["consonant", "fricative", "uvular", "voiceless", "labialized"],
  "ʁʷ": ["consonant", "fricative", "uvular", "voiced", "labialized"],
  "ʔʷ": ["consonant", "stop", "glottal", "voiceless", "labialized"],
  "kʼʷ": ["consonant", "stop", "velar", "voiceless", "ejective", "labialized"],
  "qʼʷ": ["consonant", "stop", "uvular", "voiceless", "ejective", "labialized"],

  "pʲ": ["consonant", "stop", "bilabial", "voiceless", "palatalized"],
  "bʲ": ["consonant", "stop", "bilabial", "voiced", "palatalized"],
  "tʲ": ["consonant", "stop", "alveolar", "voiceless", "palatalized"],
  "dʲ": ["consonant", "stop", "alveolar", "voiced", "palatalized"],
  "kʲ": ["consonant", "stop", "velar", "voiceless", "palatalized"],
  "ɡʲ": ["consonant", "stop", "velar", "voiced", "palatalized"],
  "mʲ": ["consonant", "nasal", "bilabial", "voiced", "palatalized"],
  "nʲ": ["consonant", "nasal", "alveolar", "voiced", "palatalized"],
  "sʲ": ["consonant", "fricative", "alveolar", "voiceless", "sibilant", "palatalized"],
  "zʲ": ["consonant", "fricative", "alveolar", "voiced", "sibilant", "palatalized"],
  "rʲ": ["consonant", "trill", "alveolar", "voiced", "palatalized"],
  "lʲ": ["consonant", "lateral", "alveolar", "voiced", "palatalized"],

  "tˤ": ["consonant", "stop", "alveolar", "voiceless", "pharyngealized"],
  "dˤ": ["consonant", "stop", "alveolar", "voiced", "pharyngealized"],
  "sˤ": ["consonant", "fricative", "alveolar", "voiceless", "sibilant", "pharyngealized"],
  "zˤ": ["consonant", "fricative", "alveolar", "voiced", "sibilant", "pharyngealized"],
  "ðˤ": ["consonant", "fricative", "dental", "voiced", "pharyngealized"],
  "lˤ": ["consonant", "lateral", "alveolar", "voiced", "pharyngealized"],
  "rˤ": ["consonant", "trill", "alveolar", "voiced", "pharyngealized"],
  "qˤ": ["consonant", "stop", "uvular", "voiceless", "pharyngealized"],

  "ᵐp": ["consonant", "stop", "bilabial", "voiceless", "prenasalized"],
  "ᵐb": ["consonant", "stop", "bilabial", "voiced", "prenasalized"],
  "ⁿt": ["consonant", "stop", "alveolar", "voiceless", "prenasalized"],
  "ⁿd": ["consonant", "stop", "alveolar", "voiced", "prenasalized"],
  "ⁿts": ["consonant", "affricate", "alveolar", "voiceless", "sibilant", "prenasalized"],
  "ⁿdz": ["consonant", "affricate", "alveolar", "voiced", "sibilant", "prenasalized"],
  "ᶮɟ": ["consonant", "stop", "palatal", "voiced", "prenasalized"],
  "ᵑk": ["consonant", "stop", "velar", "voiceless", "prenasalized"],
  "ᵑɡ": ["consonant", "stop", "velar", "voiced", "prenasalized"],

  "m̩": ["consonant", "nasal", "bilabial", "voiced", "syllabic"],
  "n̩": ["consonant", "nasal", "alveolar", "voiced", "syllabic"],
  "ŋ̩": ["consonant", "nasal", "velar", "voiced", "syllabic"],
  "l̩": ["consonant", "lateral", "alveolar", "voiced", "syllabic"],
  "r̩": ["consonant", "trill", "alveolar", "voiced", "syllabic"],
  "ɹ̩": ["consonant", "approximant", "alveolar", "voiced", "syllabic"],

  "pː": ["consonant", "stop", "bilabial", "voiceless", "geminate"],
  "bː": ["consonant", "stop", "bilabial", "voiced", "geminate"],
  "tː": ["consonant", "stop", "alveolar", "voiceless", "geminate"],
  "dː": ["consonant", "stop", "alveolar", "voiced", "geminate"],
  "kː": ["consonant", "stop", "velar", "voiceless", "geminate"],
  "ɡː": ["consonant", "stop", "velar", "voiced", "geminate"],
  "mː": ["consonant", "nasal", "bilabial", "voiced", "geminate"],
  "nː": ["consonant", "nasal", "alveolar", "voiced", "geminate"],
  "sː": ["consonant", "fricative", "alveolar", "voiceless", "sibilant", "geminate"],
  "lː": ["consonant", "lateral", "alveolar", "voiced", "geminate"],
  "rː": ["consonant", "trill", "alveolar", "voiced", "geminate"],

  // ── 基础口腔元音 (Oral vowels — 全部 33 个 VOWELS_EXACT + 儿化元音) ──────
  "i": ["vowel", "close", "front", "unrounded"],
  "y": ["vowel", "close", "front", "rounded"],
  "ɨ": ["vowel", "close", "central", "unrounded"],
  "ʉ": ["vowel", "close", "central", "rounded"],
  "ɯ": ["vowel", "close", "back", "unrounded"],
  "u": ["vowel", "close", "back", "rounded"],
  "ɪ": ["vowel", "near_close", "front", "unrounded"],
  "ʏ": ["vowel", "near_close", "front", "rounded"],
  "ʊ": ["vowel", "near_close", "back", "rounded"],
  "e": ["vowel", "close_mid", "front", "unrounded"],
  "ø": ["vowel", "close_mid", "front", "rounded"],
  "ɘ": ["vowel", "close_mid", "central", "unrounded"],
  "ɵ": ["vowel", "close_mid", "central", "rounded"],
  "ɤ": ["vowel", "close_mid", "back", "unrounded"],
  "o": ["vowel", "close_mid", "back", "rounded"],
  "e̞": ["vowel", "mid", "front", "unrounded"],
  "ø̞": ["vowel", "mid", "front", "rounded"],
  "ə": ["vowel", "mid", "central", "unrounded"],
  "ɤ̞": ["vowel", "mid", "back", "unrounded"],
  "o̞": ["vowel", "mid", "back", "rounded"],
  "ɛ": ["vowel", "open_mid", "front", "unrounded"],
  "œ": ["vowel", "open_mid", "front", "rounded"],
  "ɜ": ["vowel", "open_mid", "central", "unrounded"],
  "ɞ": ["vowel", "open_mid", "central", "rounded"],
  "ʌ": ["vowel", "open_mid", "back", "unrounded"],
  "ɔ": ["vowel", "open_mid", "back", "rounded"],
  "æ": ["vowel", "near_open", "front", "unrounded"],
  "ɐ": ["vowel", "near_open", "central", "unrounded"],
  "a": ["vowel", "open", "front", "unrounded"],
  "ɶ": ["vowel", "open", "front", "rounded"],
  "ä": ["vowel", "open", "central", "unrounded"],
  "ɑ": ["vowel", "open", "back", "unrounded"],
  "ɒ": ["vowel", "open", "back", "rounded"],
  "ɚ": ["vowel", "mid", "central", "unrounded", "rhotacized"],
  "ɝ": ["vowel", "open_mid", "central", "unrounded", "rhotacized"],

  // ── 常见长元音 (Long vowels) ──────────────────────────────────────────────
  "iː": ["vowel", "close", "front", "unrounded", "long"],
  "yː": ["vowel", "close", "front", "rounded", "long"],
  "ɨː": ["vowel", "close", "central", "unrounded", "long"],
  "ɯː": ["vowel", "close", "back", "unrounded", "long"],
  "uː": ["vowel", "close", "back", "rounded", "long"],
  "eː": ["vowel", "close_mid", "front", "unrounded", "long"],
  "øː": ["vowel", "close_mid", "front", "rounded", "long"],
  "oː": ["vowel", "close_mid", "back", "rounded", "long"],
  "əː": ["vowel", "mid", "central", "unrounded", "long"],
  "ɛː": ["vowel", "open_mid", "front", "unrounded", "long"],
  "œː": ["vowel", "open_mid", "front", "rounded", "long"],
  "ɔː": ["vowel", "open_mid", "back", "rounded", "long"],
  "æː": ["vowel", "near_open", "front", "unrounded", "long"],
  "aː": ["vowel", "open", "front", "unrounded", "long"],
  "ɑː": ["vowel", "open", "back", "unrounded", "long"],
  "ɒː": ["vowel", "open", "back", "rounded", "long"],

  // ── 鼻化元音 (Nasalized vowels, NFC 规范形式) ──────────────────────────────
  "ĩ": ["vowel", "close", "front", "unrounded", "nasalized"],
  "ỹ": ["vowel", "close", "front", "rounded", "nasalized"],
  "ɨ̃": ["vowel", "close", "central", "unrounded", "nasalized"],
  "ɯ̃": ["vowel", "close", "back", "unrounded", "nasalized"],
  "ũ": ["vowel", "close", "back", "rounded", "nasalized"],
  "ẽ": ["vowel", "close_mid", "front", "unrounded", "nasalized"],
  "ø̃": ["vowel", "close_mid", "front", "rounded", "nasalized"],
  "õ": ["vowel", "close_mid", "back", "rounded", "nasalized"],
  "ə̃": ["vowel", "mid", "central", "unrounded", "nasalized"],
  "ɛ̃": ["vowel", "open_mid", "front", "unrounded", "nasalized"],
  "œ̃": ["vowel", "open_mid", "front", "rounded", "nasalized"],
  "ʌ̃": ["vowel", "open_mid", "back", "unrounded", "nasalized"],
  "ɔ̃": ["vowel", "open_mid", "back", "rounded", "nasalized"],
  "æ̃": ["vowel", "near_open", "front", "unrounded", "nasalized"],
  "ã": ["vowel", "open", "front", "unrounded", "nasalized"],
  "ɑ̃": ["vowel", "open", "back", "unrounded", "nasalized"],
  "ɒ̃": ["vowel", "open", "back", "rounded", "nasalized"],

  // ── 长鼻化元音 (Long nasalized vowels, NFC) ───────────────────────────────
  "ĩː": ["vowel", "close", "front", "unrounded", "nasalized", "long"],
  "ẽː": ["vowel", "close_mid", "front", "unrounded", "nasalized", "long"],
  "ɛ̃ː": ["vowel", "open_mid", "front", "unrounded", "nasalized", "long"],
  "ãː": ["vowel", "open", "front", "unrounded", "nasalized", "long"],
  "ɑ̃ː": ["vowel", "open", "back", "unrounded", "nasalized", "long"],
  "ɔ̃ː": ["vowel", "open_mid", "back", "rounded", "nasalized", "long"],
  "õː": ["vowel", "close_mid", "back", "rounded", "nasalized", "long"],
  "ũː": ["vowel", "close", "back", "rounded", "nasalized", "long"],
};

// ── 组合式区分特征解析 (Compositional Feature Resolution) ───────────────────

const PRENASAL_PREFIXES = new Set(["ᵐ", "ⁿ", "ᶯ", "ᶮ", "ᵑ", "ᶰ"]);

const TRAILING_MODIFIER_MAP: Record<string, string> = {
  "ː": "__LENGTH__", // 元音 → long，辅音 → geminate
  "ˑ": "half_long",
  "ʰ": "aspirated",
  "ʱ": "breathy",
  "ʲ": "palatalized",
  "ʷ": "labialized",
  "ˤ": "pharyngealized",
  "ˠ": "velarized",
  "ʼ": "ejective",
  "˞": "rhotacized",
  "\u031A": "unreleased", // ◌̚
};

const COMBINING_MODIFIER_MAP: Record<string, string> = {
  "\u0303": "nasalized",  // ◌̃
  "\u0306": "extra_short", // ◌̆
  "\u0324": "breathy",    // ◌̤
  "\u0330": "creaky",     // ◌̰
  "\u0329": "syllabic",   // ◌̩
  "\u0325": "voiceless",  // ◌̥
  "\u030A": "voiceless",  // ◌̊
  "\u032A": "dental",     // ◌̪
  "\u031A": "unreleased", // ◌̚
};

const COMPOSITIONAL_MODIFIER_FEATURES = new Set<string>([
  "long",
  "half_long",
  "extra_short",
  "nasalized",
  "rhotacized",
  "breathy",
  "creaky",
  "aspirated",
  "palatalized",
  "labialized",
  "pharyngealized",
  "velarized",
  "geminate",
  "ejective",
  "prenasalized",
  "syllabic",
  "unreleased",
  "diphthong",
]);

/** 缓存动态解析结果，避免热路径重复拆解 */
const DYNAMIC_FEATURE_CACHE = new Map<string, string[] | null>();

function mergeModifiersIntoBase(
  baseFeatures: readonly string[],
  modifiers: readonly string[],
): string[] {
  const out = new Set(baseFeatures);
  const isVowel = out.has("vowel");
  for (const mod of modifiers) {
    if (mod === "__LENGTH__") {
      out.add(isVowel ? "long" : "geminate");
    } else if (mod === "voiceless") {
      out.delete("voiced");
      out.add("voiceless");
    } else if (mod === "ejective") {
      out.delete("voiced");
      out.add("voiceless");
      out.add("ejective");
    } else if (mod === "dental" && !isVowel) {
      out.delete("alveolar");
      out.add("dental");
    } else {
      out.add(mod);
    }
  }
  return Array.from(out);
}

/**
 * 解析任意 IPA 音素的区分特征向量。
 * 优先精确命中 PHONEME_FEATURES；未静态收录时自动按标准 IPA 修饰符/附加符号组合解析。
 * 若基础音素未知则返回 null。
 */
export function getPhonemeFeatures(phoneme: string): string[] | null {
  if (!phoneme) return null;
  const direct = PHONEME_FEATURES[phoneme];
  if (direct) return direct;

  const nfc = phoneme.normalize("NFC");
  if (nfc !== phoneme && PHONEME_FEATURES[nfc]) {
    return PHONEME_FEATURES[nfc];
  }

  if (DYNAMIC_FEATURE_CACHE.has(nfc)) {
    return DYNAMIC_FEATURE_CACHE.get(nfc) ?? null;
  }

  let cur = nfc;
  const collected: string[] = [];

  // 1. 剥离前鼻化前缀（ᵐ/ⁿ/ᶯ/ᶮ/ᵑ/ᶰ）
  const firstCp = cur.codePointAt(0);
  if (firstCp !== undefined) {
    const firstCh = String.fromCodePoint(firstCp);
    if (PRENASAL_PREFIXES.has(firstCh) && cur.length > firstCh.length) {
      collected.push("prenasalized");
      cur = cur.slice(firstCh.length);
      const hit = PHONEME_FEATURES[cur];
      if (hit) {
        const res = mergeModifiersIntoBase(hit, collected);
        DYNAMIC_FEATURE_CACHE.set(nfc, res);
        return res;
      }
    }
  }

  // 2. 逐个剥离尾随间隔修饰符（ː, ˑ, ʰ, ʱ, ʲ, ʷ, ˤ, ˠ, ʼ, ˞, ̚）
  //    每剥离一步即检查是否已命中 PHONEME_FEATURES（保护 ä、e̞ 等自带附加符的基元音）
  let strippedTrailing = true;
  while (strippedTrailing && cur.length > 1) {
    strippedTrailing = false;
    const cps = Array.from(cur);
    const last = cps[cps.length - 1]!;
    const mapped = TRAILING_MODIFIER_MAP[last];
    if (mapped) {
      collected.push(mapped);
      cur = cps.slice(0, -1).join("");
      strippedTrailing = true;
      const hit = PHONEME_FEATURES[cur] ?? PHONEME_FEATURES[cur.normalize("NFC")];
      if (hit) {
        const res = mergeModifiersIntoBase(hit, collected);
        DYNAMIC_FEATURE_CACHE.set(nfc, res);
        return res;
      }
    }
  }

  // 3. 在 NFD 层面剥离已知组合修饰符（鼻化 ◌̃、超短 ◌̆、气声 ◌̤、嘎裂 ◌̰、成音节 ◌̩、清化 ◌̥/◌̊、齿音 ◌̪）
  //    保留非修饰性基础附加符（如 ä 的 ◌̈、e̞ 的 ◌̞）
  const nfdChars = Array.from(cur.normalize("NFD"));
  const kept: string[] = [];
  let peeledCombining = false;
  for (const ch of nfdChars) {
    const mapped = COMBINING_MODIFIER_MAP[ch];
    if (mapped) {
      collected.push(mapped);
      peeledCombining = true;
    } else {
      kept.push(ch);
    }
  }

  if (peeledCombining && kept.length > 0) {
    const candidate = kept.join("").normalize("NFC");
    const hit = PHONEME_FEATURES[candidate] ?? PHONEME_FEATURES[kept.join("")];
    if (hit) {
      const res = mergeModifiersIntoBase(hit, collected);
      DYNAMIC_FEATURE_CACHE.set(nfc, res);
      return res;
    }
  }

  // 4. 双元音解析（如 ei̯、ou̯、aɪ、aʊ、ai、au、i̯a、ãĩ）：
  //    拆分为两段元音（允许非成音节符 ◌̯ U+032F 及连字符 ͡/͜），保留主元音舌位并标注 diphthong
  const diphthongFeats = resolveDiphthongFeatures(nfc);
  if (diphthongFeats) {
    DYNAMIC_FEATURE_CACHE.set(nfc, diphthongFeats);
    return diphthongFeats;
  }

  DYNAMIC_FEATURE_CACHE.set(nfc, null);
  return null;
}

/** 尝试将双元音（含 ◌̯ 非成音节滑音标记）解析为 ["vowel", "diphthong", ...] */
function resolveDiphthongFeatures(nfc: string): string[] | null {
  // 去掉可选连字符 ͡ / ͜
  const cleaned = nfc.replace(/[\u0361\u035C]/g, "");
  const cps = Array.from(cleaned);
  if (cps.length < 2) return null;

  // 尝试所有非组合符边界的单切分点，寻找前后两段均为元音的切分
  for (let split = 1; split < cps.length; split++) {
    const nextCp = cps[split]!.codePointAt(0) ?? 0;
    if (nextCp >= 0x0300 && nextCp <= 0x036f) continue;
    const leftRaw = cps.slice(0, split).join("");
    const rightRaw = cps.slice(split).join("");
    if (!leftRaw || !rightRaw) continue;

    const leftNonSyllabic = leftRaw.normalize("NFD").includes("\u032F");
    const rightNonSyllabic = rightRaw.normalize("NFD").includes("\u032F");
    const leftClean = leftRaw.normalize("NFD").replace(/\u032F/g, "").normalize("NFC");
    const rightClean = rightRaw.normalize("NFD").replace(/\u032F/g, "").normalize("NFC");
    if (!leftClean || !rightClean) continue;

    // 防止递归：只匹配非双元音单元音分量
    if (leftClean === nfc || rightClean === nfc) continue;
    const leftFeats = resolveSingleVowelFeatures(leftClean);
    if (!leftFeats) continue;
    const rightFeats = resolveSingleVowelFeatures(rightClean);
    if (!rightFeats) continue;

    // 上升双元音（前段带 ◌̯，后段不带）以第二元音为主核，其余以第一元音为主核
    const nucleus = leftNonSyllabic && !rightNonSyllabic ? rightFeats : leftFeats;
    const merged = new Set<string>(["vowel", "diphthong", ...nucleus]);
    if (leftFeats.includes("nasalized") || rightFeats.includes("nasalized")) {
      merged.add("nasalized");
    }
    if (leftFeats.includes("long") || rightFeats.includes("long")) {
      merged.add("long");
    }
    if (leftFeats.includes("rhotacized") || rightFeats.includes("rhotacized")) {
      merged.add("rhotacized");
    }
    return Array.from(merged);
  }
  return null;
}

/** 仅解析单元音（静态或单段修饰元音），供双元音分量拆分使用，避免递归 */
function resolveSingleVowelFeatures(token: string): string[] | null {
  const direct = PHONEME_FEATURES[token] ?? PHONEME_FEATURES[token.normalize("NFC")];
  if (direct) return direct.includes("vowel") ? direct : null;

  let cur = token.normalize("NFC");
  const collected: string[] = [];
  let stripped = true;
  while (stripped && cur.length > 1) {
    stripped = false;
    const cps = Array.from(cur);
    const last = cps[cps.length - 1]!;
    const mapped = TRAILING_MODIFIER_MAP[last];
    if (mapped) {
      collected.push(mapped);
      cur = cps.slice(0, -1).join("");
      stripped = true;
      const hit = PHONEME_FEATURES[cur] ?? PHONEME_FEATURES[cur.normalize("NFC")];
      if (hit) {
        return hit.includes("vowel") ? mergeModifiersIntoBase(hit, collected) : null;
      }
    }
  }
  const nfdChars = Array.from(cur.normalize("NFD"));
  const kept: string[] = [];
  let peeled = false;
  for (const ch of nfdChars) {
    const mapped = COMBINING_MODIFIER_MAP[ch];
    if (mapped) {
      collected.push(mapped);
      peeled = true;
    } else {
      kept.push(ch);
    }
  }
  if (peeled && kept.length > 0) {
    const candidate = kept.join("").normalize("NFC");
    const hit = PHONEME_FEATURES[candidate] ?? PHONEME_FEATURES[kept.join("")];
    if (hit && hit.includes("vowel")) {
      return mergeModifiersIntoBase(hit, collected);
    }
  }
  return null;
}

/**
 * 给定一组目标区分特征，先查找精确匹配的静态音素；
 * 若静态表无精确项，则按基础音素 + IPA 修饰符动态合成（如 ɔ̃ː、qʼʷ、tˤː、a˞、i̤）。
 */
export function composePhonemeFromFeatures(
  targetFeatures: ReadonlySet<string>,
): string | null {
  if (targetFeatures.size === 0) return null;

  // 1. 静态表精确匹配（集合完全相等）
  for (const [phoneme, feats] of Object.entries(PHONEME_FEATURES)) {
    if (feats.length !== targetFeatures.size) continue;
    let allMatch = true;
    for (const f of feats) {
      if (!targetFeatures.has(f)) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) return phoneme;
  }

  // 2. 拆分基础特征与组合修饰特征
  const isVowel = targetFeatures.has("vowel");
  const baseFeats = new Set<string>();
  const modFeats = new Set<string>();

  for (const f of targetFeatures) {
    if (COMPOSITIONAL_MODIFIER_FEATURES.has(f)) {
      modFeats.add(f);
    } else if (isVowel && f === "voiceless") {
      modFeats.add(f);
    } else {
      baseFeats.add(f);
    }
  }

  if (modFeats.size === 0) return null;

  // 优先查找静态精确基音素
  let base: string | null = null;
  for (const [phoneme, feats] of Object.entries(PHONEME_FEATURES)) {
    if (feats.length !== baseFeats.size) continue;
    let allMatch = true;
    for (const f of feats) {
      if (!baseFeats.has(f)) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) {
      base = phoneme;
      break;
    }
  }

  if (!base) return null;

  let cur = base;
  if (isVowel) {
    if (modFeats.has("nasalized")) cur = applyVowelModifier(cur, "nasalized");
    if (modFeats.has("rhotacized")) cur = applyVowelModifier(cur, "rhotacized");
    if (modFeats.has("breathy")) cur = applyVowelModifier(cur, "breathy");
    if (modFeats.has("creaky")) cur = applyVowelModifier(cur, "creaky");
    if (modFeats.has("voiceless")) cur = applyVowelModifier(cur, "voiceless");
    if (modFeats.has("long")) cur = `${cur}ː`;
    else if (modFeats.has("half_long")) cur = `${cur}ˑ`;
    else if (modFeats.has("extra_short")) cur = `${cur}\u0306`.normalize("NFC");
    return cur.normalize("NFC");
  }

  // 辅音按标准 IPA 顺序叠加修饰符
  if (modFeats.has("prenasalized")) cur = `${prenasalPrefixFor(cur)}${cur}`;
  if (modFeats.has("syllabic")) cur = `${cur}\u0329`.normalize("NFC");
  if (modFeats.has("ejective")) cur = `${cur}ʼ`;
  if (modFeats.has("aspirated")) cur = `${cur}ʰ`;
  if (modFeats.has("breathy") && !modFeats.has("aspirated")) cur = `${cur}ʱ`;
  if (modFeats.has("creaky")) cur = `${cur}\u0330`.normalize("NFC");
  if (modFeats.has("palatalized")) cur = `${cur}ʲ`;
  if (modFeats.has("labialized")) cur = `${cur}ʷ`;
  if (modFeats.has("velarized")) cur = `${cur}ˠ`;
  if (modFeats.has("pharyngealized")) cur = `${cur}ˤ`;
  if (modFeats.has("unreleased")) cur = `${cur}\u031A`.normalize("NFC");
  if (modFeats.has("geminate") || modFeats.has("long")) cur = `${cur}ː`;
  else if (modFeats.has("half_long")) cur = `${cur}ˑ`;

  return cur.normalize("NFC");
}

/** 获取系统中全部可用区分特征标签（去重排序） */
export function getAllDistinctiveFeatures(): string[] {
  const featureSet = new Set<string>();
  for (const feats of Object.values(PHONEME_FEATURES)) {
    for (const f of feats) featureSet.add(f);
  }
  for (const f of COMPOSITIONAL_MODIFIER_FEATURES) {
    featureSet.add(f);
  }
  return Array.from(featureSet).sort();
}

/**
 * 自然配对关系：清/浊对立
 * 选中一个音素后提示其配对音（仅纳入自然语言中普遍成对的清浊阻音，避免对挤喉音/内爆音/单侧送气产生噪音）
 */
export const NATURAL_PAIRS: Record<string, string> = {
  "p": "b", "b": "p",
  "t̪": "d̪", "d̪": "t̪",
  "t": "d", "d": "t",
  "ʈ": "ɖ", "ɖ": "ʈ",
  "c": "ɟ", "ɟ": "c",
  "k": "ɡ", "ɡ": "k", "g": "k",
  "q": "ɢ", "ɢ": "q",
  "t͡p": "d͡b", "d͡b": "t͡p",
  "k͡p": "ɡ͡b", "ɡ͡b": "k͡p",
  "ɸ": "β", "β": "ɸ",
  "f": "v", "v": "f",
  "θ": "ð", "ð": "θ",
  "s̪": "z̪", "z̪": "s̪",
  "s": "z", "z": "s",
  "ʃ": "ʒ", "ʒ": "ʃ",
  "ʂ": "ʐ", "ʐ": "ʂ",
  "ɕ": "ʑ", "ʑ": "ɕ",
  "ç": "ʝ", "ʝ": "ç",
  "x": "ɣ", "ɣ": "x",
  "χ": "ʁ", "ʁ": "χ",
  "ħ": "ʕ", "ʕ": "ħ",
  "h": "ɦ", "ɦ": "h",
  "ɬ": "ɮ", "ɮ": "ɬ",
  "ts": "dz", "dz": "ts",
  "tʃ": "dʒ", "dʒ": "tʃ",
  "t̠ʃ": "d̠ʒ", "d̠ʒ": "t̠ʃ",
  "tʂ": "dʐ", "dʐ": "tʂ",
  "tɕ": "dʑ", "dʑ": "tɕ",
  "tɬ": "dɮ", "dɮ": "tɬ",
  "kʷ": "ɡʷ", "ɡʷ": "kʷ",
  "tˤ": "dˤ", "dˤ": "tˤ",
  "sˤ": "zˤ", "zˤ": "sˤ",
};

/** 查找音素的清浊自然配对音 */
export function getNaturalPair(phoneme: string): string | undefined {
  if (NATURAL_PAIRS[phoneme]) return NATURAL_PAIRS[phoneme];
  const nfc = phoneme.normalize("NFC");
  return NATURAL_PAIRS[nfc];
}

export interface ImbalanceWarning {
  key: string;
  values?: Record<string, string | number>;
}

/**
 * 获取不平衡警告列表，返回结构化数据供 i18n 翻译
 */
export const getImbalanceWarnings = (
  selectedConsonants: string[],
  selectedVowels: string[] = []
): ImbalanceWarning[] => {
  const consSet = new Set(selectedConsonants);
  const warnings: ImbalanceWarning[] = [];
  const checked = new Set<string>();

  // 缺少清浊对
  for (const phoneme of selectedConsonants) {
    const pair = NATURAL_PAIRS[phoneme];
    if (pair && !consSet.has(pair) && !checked.has(pair)) {
      warnings.push({ key: 'phonology.imbalance.missingPair', values: { phoneme, pair } });
      checked.add(phoneme);
    }
  }

  // 无辅音
  if (selectedConsonants.length === 0) {
    warnings.push({ key: 'phonology.imbalance.noConsonants' });
  } else if (selectedConsonants.length < 6) {
    warnings.push({ key: 'phonology.imbalance.fewConsonants', values: { count: selectedConsonants.length } });
  }

  // 无元音 / 元音过少
  if (selectedVowels.length === 0) {
    warnings.push({ key: 'phonology.imbalance.noVowels' });
  } else if (selectedVowels.length < 3) {
    warnings.push({ key: 'phonology.imbalance.fewVowels', values: { count: selectedVowels.length } });
  }

  return warnings;
};

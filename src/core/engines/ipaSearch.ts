/**
 * IPA 模糊搜索
 * 基于音素区分特征计算加权编辑距离，支持按 IPA 语音相似度搜索词典
 */
import { getPhonemeFeatures } from "../../data/ipa_features";
import { tokenizePhonemes } from "./phonemeTokenizer";
import { WordEntry } from "../../types";

/** 特征维度权重——发音位置差异、发音方式差异、清浊差异、元音舌位圆唇及附加修饰应有区分代价 */
const MANNER_FEATURES = new Set([
  "stop", "fricative", "nasal", "trill", "tap", "lateral",
  "lateral_fricative", "lateral_affricate", "lateral_tap",
  "approximant", "affricate", "implosive", "click",
]);
const PLACE_FEATURES = new Set([
  "bilabial", "labiodental", "linguolabial", "dental", "alveolar", "postalveolar",
  "retroflex", "alveolopalatal", "palatal", "velar", "uvular",
  "pharyngeal", "epiglottal", "glottal",
  "labiovelar", "labiopalatal", "labioalveolar", "labiouvular",
]);
const VOICING_FEATURES = new Set(["voiced", "voiceless"]);
const TYPE_FEATURES = new Set(["consonant", "vowel"]);

const VOWEL_HEIGHT_SCALE: Record<string, number> = {
  close: 0,
  near_close: 1,
  close_mid: 2,
  mid: 3,
  open_mid: 4,
  near_open: 5,
  open: 6,
};
const VOWEL_BACKNESS_SCALE: Record<string, number> = {
  front: 0,
  central: 1,
  back: 2,
};
const VOWEL_ROUNDING_FEATURES = new Set(["rounded", "unrounded"]);

/**
 * 两个音素之间的特征距离 [0, 1]
 * 0 = 完全相同，1 = 完全不同
 */
export function phonemeDistance(a: string, b: string): number {
  if (a === b) return 0;
  const fa = getPhonemeFeatures(a);
  const fb = getPhonemeFeatures(b);
  // 未知音素退化为二元匹配
  if (!fa || !fb) return a === b ? 0 : 1;

  const setB = new Set(fb);

  // 类型不同（辅音 vs 元音）= 最大距离
  const typeA = fa.find((f) => TYPE_FEATURES.has(f));
  const typeB = fb.find((f) => TYPE_FEATURES.has(f));
  if (typeA !== typeB) return 1;

  // 元音维度距离：舌高 (0.35) + 前后 (0.30) + 圆唇 (0.15) + 修饰/发声态 (0.20)
  if (typeA === "vowel") {
    let diff = 0;

    const hA = fa.find((f) => f in VOWEL_HEIGHT_SCALE);
    const hB = fb.find((f) => f in VOWEL_HEIGHT_SCALE);
    if (hA !== hB) {
      const stepDiff =
        hA && hB
          ? Math.abs(VOWEL_HEIGHT_SCALE[hA]! - VOWEL_HEIGHT_SCALE[hB]!) / 6
          : 1;
      diff += stepDiff * 0.35;
    }

    const bA = fa.find((f) => f in VOWEL_BACKNESS_SCALE);
    const bB = fb.find((f) => f in VOWEL_BACKNESS_SCALE);
    if (bA !== bB) {
      const stepDiff =
        bA && bB
          ? Math.abs(VOWEL_BACKNESS_SCALE[bA]! - VOWEL_BACKNESS_SCALE[bB]!) / 2
          : 1;
      diff += stepDiff * 0.30;
    }

    const rA = fa.find((f) => VOWEL_ROUNDING_FEATURES.has(f));
    const rB = fb.find((f) => VOWEL_ROUNDING_FEATURES.has(f));
    if (rA !== rB) diff += 0.15;

    const otherA = fa.filter(
      (f) =>
        !TYPE_FEATURES.has(f) &&
        !(f in VOWEL_HEIGHT_SCALE) &&
        !(f in VOWEL_BACKNESS_SCALE) &&
        !VOWEL_ROUNDING_FEATURES.has(f),
    );
    const otherB = fb.filter(
      (f) =>
        !TYPE_FEATURES.has(f) &&
        !(f in VOWEL_HEIGHT_SCALE) &&
        !(f in VOWEL_BACKNESS_SCALE) &&
        !VOWEL_ROUNDING_FEATURES.has(f),
    );
    const allOther = new Set([...otherA, ...otherB]);
    if (allOther.size > 0) {
      const commonOther = otherA.filter((f) => setB.has(f)).length;
      diff += (1 - commonOther / allOther.size) * 0.20;
    }

    return Math.min(diff, 1);
  }

  let diff = 0;
  let total = 0;

  // 发音方式维度（权重 0.35）
  const mannerA = fa.filter((f) => MANNER_FEATURES.has(f));
  const mannerB = fb.filter((f) => MANNER_FEATURES.has(f));
  const mannerMatch = mannerA.some((f) => mannerB.includes(f));
  diff += mannerMatch ? 0 : 0.35;
  total += 0.35;

  // 发音位置维度（权重 0.30）
  const placeA = fa.filter((f) => PLACE_FEATURES.has(f));
  const placeB = fb.filter((f) => PLACE_FEATURES.has(f));
  const placeMatch = placeA.some((f) => placeB.includes(f));
  diff += placeMatch ? 0 : 0.30;
  total += 0.30;

  // 清浊维度（权重 0.15）
  const voiceA = fa.find((f) => VOICING_FEATURES.has(f));
  const voiceB = fb.find((f) => VOICING_FEATURES.has(f));
  diff += voiceA === voiceB ? 0 : 0.15;
  total += 0.15;

  // 次要调音 / 气流 / 发声态等修饰特征公共差集（权重 0.20）
  const otherA = fa.filter(
    (f) => !TYPE_FEATURES.has(f) && !MANNER_FEATURES.has(f) && !PLACE_FEATURES.has(f) && !VOICING_FEATURES.has(f)
  );
  const otherB = fb.filter(
    (f) => !TYPE_FEATURES.has(f) && !MANNER_FEATURES.has(f) && !PLACE_FEATURES.has(f) && !VOICING_FEATURES.has(f)
  );
  const allOther = new Set([...otherA, ...otherB]);
  const commonOther = otherA.filter((f) => setB.has(f)).length;
  const otherOverlap = allOther.size > 0 ? commonOther / allOther.size : 1;
  diff += (1 - otherOverlap) * 0.20;
  total += 0.20;

  return Math.min(diff / total, 1);
}

/** 插入/删除代价 */
const GAP_COST = 0.6;

/**
 * 加权编辑距离（基于音素 token）
 * 替换代价 = phonemeDistance(a, b)，插入/删除代价 = GAP_COST
 */
export function weightedEditDistance(tokensA: string[], tokensB: string[]): number {
  const m = tokensA.length;
  const n = tokensB.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) dp[i][0] = i * GAP_COST;
  for (let j = 1; j <= n; j++) dp[0][j] = j * GAP_COST;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const sub = dp[i - 1][j - 1] + phonemeDistance(tokensA[i - 1], tokensB[j - 1]);
      const del = dp[i - 1][j] + GAP_COST;
      const ins = dp[i][j - 1] + GAP_COST;
      dp[i][j] = Math.min(sub, del, ins);
    }
  }
  return dp[m][n];
}

/**
 * 归一化距离 [0, 1]
 */
function normalizedDistance(tokensA: string[], tokensB: string[]): number {
  const maxLen = Math.max(tokensA.length, tokensB.length);
  if (maxLen === 0) return 0;
  return weightedEditDistance(tokensA, tokensB) / (maxLen * GAP_COST);
}

export interface IPASearchResult {
  entry: WordEntry;
  distance: number;
}

/**
 * 对词典列表按 IPA 语音相似度搜索
 * @param query IPA 查询字符串
 * @param words 词典条目列表
 * @param inventory 音素总表（用于 tokenize）
 * @param threshold 最大归一化距离阈值（默认 0.6）
 */
export function ipaFuzzySearch(
  query: string,
  words: WordEntry[],
  inventory: string[],
  threshold = 0.6,
): IPASearchResult[] {
  if (!query.trim()) return [];
  const queryTokens = tokenizePhonemes(query.trim(), inventory);
  if (queryTokens.length === 0) return [];

  const results: IPASearchResult[] = [];
  for (const entry of words) {
    const ipa = entry.phonetic_ipa;
    if (!ipa) continue;
    const entryTokens = tokenizePhonemes(ipa, inventory);
    if (entryTokens.length === 0) continue;
    const dist = normalizedDistance(queryTokens, entryTokens);
    if (dist <= threshold) {
      results.push({ entry, distance: dist });
    }
  }

  results.sort((a, b) => a.distance - b.distance);
  return results;
}

import {
  SCARule,
  SCARuleSet,
  SCAStepLog,
  FeatureExpression,
  FeatureReplacement,
  PhonemeInventory,
  Phonotactics,
  StressConfig,
} from "../../types";
import {
  PHONEME_FEATURES,
  getPhonemeFeatures,
  composePhonemeFromFeatures,
} from "../../data/ipa_features";
import { tokenizePhonemes, joinPhonemes } from "./phonemeTokenizer";
import {
  computeTokenProsody,
  prosodyHasFeature,
  PROSODIC_PSEUDO_FEATURES,
  ruleUsesProsody,
  type TokenProsodyMeta,
} from "./prosody";

/**
 * Built-in macro definitions for SCA context matching.
 * V = vowels, C = consonants (populated from phoneme inventory)
 */
type MacroDefs = Record<string, string[]>;
export const SCA_BOUNDARY_FEATURE = "__BOUNDARY__";

// ── Feature matching helpers (Phase 3) ───────────────────

/** 获取所有已知音素列表（用于 tokenizer） */
function getAllKnownPhonemes(): string[] {
  return Object.keys(PHONEME_FEATURES);
}

// ── Feature reverse index for O(1) lookup ──────────────

/** 按特征检索所有具有该特征的音素 */
const FEATURE_TO_PHONEME_INDEX: Map<string, Set<string>> = new Map();

/** 构建特征→音素倒排索引（首次调用时懒加载） */
function buildFeatureIndex(): void {
  if (FEATURE_TO_PHONEME_INDEX.size > 0) return;
  for (const [phoneme, features] of Object.entries(PHONEME_FEATURES)) {
    for (const feat of features) {
      let set = FEATURE_TO_PHONEME_INDEX.get(feat);
      if (!set) {
        set = new Set();
        FEATURE_TO_PHONEME_INDEX.set(feat, set);
      }
      set.add(phoneme);
    }
  }
}

/** 解析 "[+voiced, -stop]" 字符串为 FeatureExpression */
export function parseFeatureExpression(expr: string): FeatureExpression {
  const result: FeatureExpression = { positive: [], negative: [] };
  if (!expr) return result;
  const cleaned = expr.replace(/^\[/, "").replace(/\]$/, "");
  const parts = cleaned
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const part of parts) {
    if (part.startsWith("+")) {
      const feat = part.slice(1);
      result.positive.push(feat === "#" ? SCA_BOUNDARY_FEATURE : feat);
    } else if (part.startsWith("-")) {
      const feat = part.slice(1);
      result.negative.push(feat === "#" ? SCA_BOUNDARY_FEATURE : feat);
    } else {
      // 无前缀默认为 positive
      result.positive.push(part === "#" ? SCA_BOUNDARY_FEATURE : part);
    }
  }
  return result;
}

/** 检查音素是否匹配特征表达式 */
export function matchesFeatures(
  phoneme: string,
  expr: FeatureExpression,
  meta?: TokenProsodyMeta,
): boolean {
  const features = getPhonemeFeatures(phoneme);
  // 伪特征（重音/开闭音节等）由音节层提供，不写入音段特征表
  const holds = (name: string): boolean | null => {
    const pseudo = prosodyHasFeature(meta, name);
    if (pseudo !== null) return pseudo;
    if (PROSODIC_PSEUDO_FEATURES.has(name)) return null;
    return features ? features.includes(name) : false;
  };
  for (const p of expr.positive) {
    if (holds(p) !== true) return false;
  }
  for (const n of expr.negative) {
    if (holds(n) === true) return false;
  }
  return true;
}

/** 返回所有匹配特征表达式的音素（使用倒排索引加速） */
export function findMatchingPhonemes(expr: FeatureExpression): string[] {
  buildFeatureIndex();

  const positive = expr.positive.filter((f) => f !== SCA_BOUNDARY_FEATURE);
  const negative = expr.negative.filter((f) => f !== SCA_BOUNDARY_FEATURE);

  let candidates: Set<string> | null = null;

  // 交集：先取所有 positive 特征的交集
  for (const feat of positive) {
    const set = FEATURE_TO_PHONEME_INDEX.get(feat);
    if (!set) return []; // 不存在的特征，无匹配
    if (candidates === null) {
      candidates = new Set(set);
    } else {
      for (const p of candidates) {
        if (!set.has(p)) candidates.delete(p);
      }
    }
  }

  // 如果无 positive 约束，候选为全部音素
  if (candidates === null) {
    candidates = new Set(Object.keys(PHONEME_FEATURES));
  }

  // 排除：去除有 negative 特征的音素
  for (const feat of negative) {
    const set = FEATURE_TO_PHONEME_INDEX.get(feat);
    if (set) {
      for (const p of set) {
        candidates.delete(p);
      }
    }
  }

  return [...candidates];
}

/** 互斥特征维度：当规则写入同维度新值时自动清理旧值，避免产生矛盾特征集 */
const MUTUALLY_EXCLUSIVE_GROUPS: readonly (readonly string[])[] = [
  ["voiced", "voiceless"],
  ["rounded", "unrounded"],
  ["long", "half_long", "extra_short"],
  ["close", "near_close", "close_mid", "mid", "open_mid", "near_open", "open"],
  ["front", "central", "back"],
];

/**
 * 给定一组特征，先尝试精确匹配或组合式合成（支持任意 IPA 修饰组合），
 * 未命中时退回在 PHONEME_FEATURES 中按 Jaccard 相似度选最佳匹配
 */
function resolvePhonemeByFeatures(targetFeatures: Set<string>): string | null {
  const composed = composePhonemeFromFeatures(targetFeatures);
  if (composed) return composed;

  let bestMatch: string | null = null;
  let bestScore = -1;
  for (const [phoneme, features] of Object.entries(PHONEME_FEATURES)) {
    const pSet = new Set(features);
    // Jaccard similarity
    let intersection = 0;
    for (const f of targetFeatures) {
      if (pSet.has(f)) intersection++;
    }
    const union = new Set([...targetFeatures, ...pSet]).size;
    const score = union > 0 ? intersection / union : 0;
    if (score > bestScore) {
      bestScore = score;
      bestMatch = phoneme;
    }
  }
  return bestMatch;
}

/** 对音素应用特征替换，返回结果音素 */
export function applyFeatureReplacement(
  phoneme: string,
  repl: FeatureReplacement,
): string {
  const features = getPhonemeFeatures(phoneme);
  if (!features) return phoneme;

  const current = new Set(features);
  for (const f of repl.remove_features) {
    current.delete(f);
  }
  for (const f of repl.set_features) {
    for (const group of MUTUALLY_EXCLUSIVE_GROUPS) {
      if (group.includes(f)) {
        for (const other of group) {
          if (other !== f) current.delete(other);
        }
      }
    }
    if (f === "ejective") {
      current.delete("voiced");
      current.add("voiceless");
    }
    current.add(f);
  }
  return resolvePhonemeByFeatures(current) || phoneme;
}

/** 超音段伪特征所需的音节/重音上下文 */
export interface SCAProsodyContext {
  phonotactics: Phonotactics;
  inventory: PhonemeInventory;
  stress?: StressConfig | null;
}

/**
 * 特征模式下应用单条 SCA 规则
 */
function applyFeatureRule(
  word: string,
  rule: SCARule,
  _macros: MacroDefs,
  inventoryPhonemes: string[],
  prosodyContext?: SCAProsodyContext,
): { result: string; changed: boolean; featureDetails: string[] } {
  if (!rule.target_features || !rule.replacement_features) {
    return { result: word, changed: false, featureDetails: [] };
  }

  const knownPhonemes =
    inventoryPhonemes.length > 0 ? inventoryPhonemes : getAllKnownPhonemes();
  const tokens = tokenizePhonemes(word, knownPhonemes);
  let changed = false;
  const resultTokens = [...tokens];
  const featureDetails: string[] = [];

  // 仅当规则真的引用伪特征时才做音节切分（旧规则零开销）
  const prosodyMetas =
    prosodyContext && ruleUsesProsody(rule)
      ? computeTokenProsody(
          tokens,
          prosodyContext.phonotactics,
          prosodyContext.inventory,
          prosodyContext.stress ?? null,
        )
      : null;

  const hasBoundaryConstraint = (expr: FeatureExpression | null): boolean => {
    if (!expr) return false;
    return expr.positive.includes(SCA_BOUNDARY_FEATURE);
  };

  const hasAnyPhonemeFeatureConstraint = (
    expr: FeatureExpression | null,
  ): boolean => {
    if (!expr) return false;
    const pos = expr.positive.filter((f) => f !== SCA_BOUNDARY_FEATURE);
    const neg = expr.negative.filter((f) => f !== SCA_BOUNDARY_FEATURE);
    return pos.length > 0 || neg.length > 0;
  };

  const stripBoundaryConstraint = (
    expr: FeatureExpression,
  ): FeatureExpression => ({
    positive: expr.positive.filter((f) => f !== SCA_BOUNDARY_FEATURE),
    negative: expr.negative.filter((f) => f !== SCA_BOUNDARY_FEATURE),
  });

  for (let i = 0; i < tokens.length; i++) {
    // 检查 target
    if (!matchesFeatures(tokens[i], rule.target_features, prosodyMetas?.[i])) continue;

    // 检查 context_before
    if (rule.context_before_features) {
      const beforeNeedsBoundary = hasBoundaryConstraint(
        rule.context_before_features,
      );
      if (beforeNeedsBoundary && i !== 0) continue;
      if (
        !beforeNeedsBoundary &&
        hasAnyPhonemeFeatureConstraint(rule.context_before_features)
      ) {
        if (i === 0) continue; // 无前文
        const beforeExpr = stripBoundaryConstraint(
          rule.context_before_features,
        );
        if (!matchesFeatures(tokens[i - 1], beforeExpr, prosodyMetas?.[i - 1])) continue;
      }
    }

    // 检查 context_after
    if (rule.context_after_features) {
      const afterNeedsBoundary = hasBoundaryConstraint(
        rule.context_after_features,
      );
      if (afterNeedsBoundary && i !== tokens.length - 1) continue;
      if (
        !afterNeedsBoundary &&
        hasAnyPhonemeFeatureConstraint(rule.context_after_features)
      ) {
        if (i === tokens.length - 1) continue; // 无后文
        const afterExpr = stripBoundaryConstraint(rule.context_after_features);
        if (!matchesFeatures(tokens[i + 1], afterExpr, prosodyMetas?.[i + 1])) continue;
      }
    }

    // 检查 exceptions
    if (rule.exceptions && rule.exceptions.some((ex) => word.includes(ex))) {
      continue;
    }

    // 应用替换
    const newPhoneme = applyFeatureReplacement(
      tokens[i],
      rule.replacement_features,
    );
    if (newPhoneme !== tokens[i]) {
      const setStr = rule.replacement_features.set_features
        .map((f) => `+${f}`)
        .join(",");
      const rmStr = rule.replacement_features.remove_features
        .map((f) => `-${f}`)
        .join(",");
      const featsApplied = [setStr, rmStr].filter(Boolean).join(", ");
      featureDetails.push(`${tokens[i]}→${newPhoneme} [${featsApplied}]`);
      resultTokens[i] = newPhoneme;
      changed = true;
    }
  }

  return { result: joinPhonemes(resultTokens), changed, featureDetails };
}

/**
 * Expand a context pattern string using macros.
 * e.g., "V" → "(a|e|i|o|u)" when V maps to those vowels.
 */
function expandContextPattern(pattern: string, macros: MacroDefs): string {
  if (!pattern || pattern === "#") return pattern;
  let result = pattern;
  for (const [key, values] of Object.entries(macros)) {
    if (values.length > 0) {
      // Sort by length descending to avoid partial matches
      const sorted = [...values].sort((a, b) => b.length - a.length);
      const alternatives = sorted.map(escapeRegex).join("|");
      result = result.split(key).join(`(?:${alternatives})`);
    }
  }
  return result;
}

function normalizeBoundaryMarker(
  pattern: string,
  side: "before" | "after",
): string {
  const trimmed = (pattern || "").trim();
  if (!trimmed) return "";
  if (trimmed === "#") return "#";
  if (side === "before" && trimmed === "^") return "#";
  if (side === "after" && trimmed === "$") return "#";
  return trimmed;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Apply a single SCA rule to a word.
 * Routes to feature mode or character mode based on rule.feature_mode.
 */
function applySingleRule(
  word: string,
  rule: SCARule,
  macros: MacroDefs,
  inventoryPhonemes: string[] = [],
  prosodyContext?: SCAProsodyContext,
): { result: string; changed: boolean; featureDetails?: string[] } {
  if (rule.feature_mode) {
    return applyFeatureRule(word, rule, macros, inventoryPhonemes, prosodyContext);
  }

  // ── Character mode (Phase 2 original) ──
  const targets = rule.target.split(/\s+/).filter(Boolean);
  const replacements = rule.replacement.split(/\s+/).filter(Boolean);

  if (targets.length === 0) return { result: word, changed: false };

  // If fewer replacements than targets, repeat the last replacement
  while (replacements.length < targets.length) {
    replacements.push(replacements[replacements.length - 1] || "");
  }

  let result = word;
  let changed = false;

  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    const replacement = replacements[i];

    // Check exceptions
    if (rule.exceptions && rule.exceptions.some((ex) => result.includes(ex))) {
      continue;
    }

    // Build regex with context
    const beforeCtx = expandContextPattern(
      normalizeBoundaryMarker(rule.context_before, "before"),
      macros,
    );
    const afterCtx = expandContextPattern(
      normalizeBoundaryMarker(rule.context_after, "after"),
      macros,
    );
    const escapedTarget = escapeRegex(target);

    let pattern: string;
    if (beforeCtx === "#" && afterCtx === "#") {
      // Word boundary markers — exact match
      pattern = `^${escapedTarget}$`;
    } else if (beforeCtx === "#") {
      // Word-initial
      pattern = afterCtx
        ? `^${escapedTarget}(?=${afterCtx})`
        : `^${escapedTarget}`;
    } else if (afterCtx === "#") {
      // Word-final
      pattern = beforeCtx
        ? `(?<=${beforeCtx})${escapedTarget}$`
        : `${escapedTarget}$`;
    } else {
      // General context
      const before = beforeCtx ? `(?<=${beforeCtx})` : "";
      const after = afterCtx ? `(?=${afterCtx})` : "";
      pattern = `${before}${escapedTarget}${after}`;
    }

    try {
      const regex = new RegExp(pattern, "g");
      const newResult = result.replace(regex, replacement);
      if (newResult !== result) {
        changed = true;
        result = newResult;
      }
    } catch {
      // Invalid regex — skip this target/replacement pair
      console.warn(
        `SCA: Invalid regex pattern "${pattern}" for rule "${rule.rule_id}"`,
      );
    }
  }

  return { result, changed };
}

/**
 * Apply all SCA rule sets to a word in order.
 * Returns the final result and a step-by-step changelog.
 */
export function applySoundChanges(
  word: string,
  ruleSets: SCARuleSet[],
  macros: MacroDefs,
  inventoryPhonemes: string[] = [],
  prosodyContext?: SCAProsodyContext,
): { result: string; changelog: SCAStepLog[] } {
  const changelog: SCAStepLog[] = [];
  let current = word;

  // Sort rule sets by order
  const sorted = [...ruleSets].sort((a, b) => a.order - b.order);

  for (const ruleSet of sorted) {
    for (const rule of ruleSet.rules) {
      const before = current;
      const { result, changed, featureDetails } = applySingleRule(
        current,
        rule,
        macros,
        inventoryPhonemes,
        prosodyContext,
      );
      if (changed) {
        changelog.push({
          rule_id: rule.rule_id,
          description:
            rule.description ||
            (rule.feature_mode
              ? `[feature] → [feature]`
              : `${rule.target} → ${rule.replacement}`),
          before,
          after: result,
          feature_detail:
            featureDetails && featureDetails.length > 0
              ? featureDetails.join("; ")
              : undefined,
        });
        current = result;
      }
    }
  }

  return { result: current, changelog };
}

/**
 * Build default macros from a phoneme inventory.
 */
export function buildMacrosFromInventory(
  consonants: string[],
  vowels: string[],
  extraMacros?: Record<string, string[]>,
): MacroDefs {
  const macros: MacroDefs = {
    V: vowels,
    C: consonants,
    ...extraMacros,
  };
  return macros;
}

/**
 * Apply sound changes to a batch of words.
 */
export function batchApplySoundChanges(
  words: string[],
  ruleSets: SCARuleSet[],
  macros: MacroDefs,
  inventoryPhonemes: string[] = [],
): { word: string; result: string; changelog: SCAStepLog[] }[] {
  return words.map((word) => {
    const { result, changelog } = applySoundChanges(
      word,
      ruleSets,
      macros,
      inventoryPhonemes,
    );
    return { word, result, changelog };
  });
}

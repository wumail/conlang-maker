/**
 * 音素 Tokenizer
 * 将字符串分割为音素 token 数组，正确处理双字符/多字符音素（如 tʃ, dʒ, ts 等）
 */

/** 判断码点是否为 Unicode 组合附加符号（不应与前导基字符拆开） */
function isCombiningDiacritic(cp: number): boolean {
  return (
    (cp >= 0x0300 && cp <= 0x036f) ||
    (cp >= 0x1ab0 && cp <= 0x1aff) ||
    (cp >= 0x1dc0 && cp <= 0x1dff) ||
    (cp >= 0xfe20 && cp <= 0xfe2f)
  );
}

/**
 * 将音素字符串按最长匹配贪心策略分割为音素 token 数组
 * @param word   输入的 IPA/罗马化字符串
 * @param inventory 可用音素列表（从音素库或 PHONEME_FEATURES 键集合获取）
 * @returns 音素 token 数组
 */
export function tokenizePhonemes(word: string, inventory: string[]): string[] {
  if (!word) return [];
  // 按长度降序排列，确保多字符音素优先匹配
  const sorted = [...inventory].sort((a, b) => b.length - a.length);
  const inventorySet = new Set(inventory);
  const tokens: string[] = [];
  let pos = 0;

  while (pos < word.length) {
    let token = "";
    for (const phoneme of sorted) {
      if (phoneme.length > 0 && word.startsWith(phoneme, pos)) {
        token = phoneme;
        pos += phoneme.length;
        break;
      }
    }
    if (!token) {
      // 无法匹配任何音素，取单字符（按码点安全读取）
      const cp = word.codePointAt(pos);
      const ch = cp !== undefined ? String.fromCodePoint(cp) : word[pos]!;
      token = ch;
      pos += ch.length;
    }
    // 紧随其后的组合附加符号（如 ◌̃ ◌̩ ◌̪ ◌̤ ◌̰ ◌̥）除非单独列在音素表中，否则应并入当前音素避免撕裂
    while (pos < word.length) {
      const nextCp = word.codePointAt(pos);
      if (nextCp === undefined || !isCombiningDiacritic(nextCp)) break;
      const nextCh = String.fromCodePoint(nextCp);
      if (inventorySet.has(nextCh)) break;
      token += nextCh;
      pos += nextCh.length;
    }
    tokens.push(token);
  }

  return tokens;
}

/**
 * 将音素 token 数组拼接回字符串
 */
export function joinPhonemes(tokens: string[]): string {
  return tokens.join("");
}

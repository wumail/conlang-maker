import { describe, it, expect } from "bun:test";
import {
  BASE_NODE_HEIGHT,
  MAX_NODE_WIDTH,
  MIN_NODE_WIDTH,
  NODE_SEP,
  RANK_SEP,
  computeTreeLayout,
  computeTreeNodeSize,
} from "./useTreeLayout";
import type { LanguageEntry } from "../types";

const noopCallbacks = {
  onFork: () => {},
  onSwitch: () => {},
  onDelete: () => {},
};

function assertNoOverlaps(
  languages: LanguageEntry[],
  nodes: ReturnType<typeof computeTreeLayout>["nodes"],
) {
  const boxes = nodes.map((n) => {
    const size = computeTreeNodeSize(n.data.language.name, Boolean(n.data.fontStatus));
    expect(n.data.nodeWidth).toBe(size.width);
    return {
      id: n.id,
      parentId: languages.find((l) => l.language_id === n.id)?.parent_id ?? null,
      left: n.position.x,
      right: n.position.x + size.width,
      top: n.position.y,
      bottom: n.position.y + size.height,
      width: size.width,
      height: size.height,
    };
  });

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!;
      const b = boxes[j]!;
      const horizOverlap = a.left < b.right && b.left < a.right;
      const vertOverlap = a.top < b.bottom && b.top < a.bottom;
      expect(horizOverlap && vertOverlap).toBe(false);

      // Siblings on the same rank should maintain at least NODE_SEP horizontal clearance
      if (a.parentId === b.parentId && Math.abs(a.top - b.top) < 20) {
        const gap = Math.max(b.left - a.right, a.left - b.right);
        expect(gap).toBeGreaterThanOrEqual(NODE_SEP - 1);
      }
    }
  }

  // Parent-child vertical clearance should be at least RANK_SEP
  const byId = new Map(boxes.map((b) => [b.id, b]));
  for (const child of boxes) {
    if (!child.parentId) continue;
    const parent = byId.get(child.parentId)!;
    expect(child.top - parent.bottom).toBeGreaterThanOrEqual(RANK_SEP - 1);
  }
}

describe("useTreeLayout / computeTreeNodeSize", () => {
  it("keeps short titles compact at MIN_NODE_WIDTH", () => {
    const size = computeTreeNodeSize("lamitic", false);
    expect(size.width).toBe(MIN_NODE_WIDTH);
    expect(size.height).toBe(BASE_NODE_HEIGHT);
  });

  it("expands and clamps long bilingual titles to MAX_NODE_WIDTH with wrapped height", () => {
    const size = computeTreeNodeSize("奎谷下涧换盐话 (Lower-Gorge Trade Speech)", true);
    expect(size.width).toBe(MAX_NODE_WIDTH);
    expect(size.height).toBeGreaterThan(BASE_NODE_HEIGHT);

    const ultraLong = computeTreeNodeSize(
      "非常非常长的双语子语言名称测试示例 (An Extremely Long Bilingual Dialect Title For Wrap Testing)",
      true,
    );
    expect(ultraLong.width).toBe(MAX_NODE_WIDTH);
    expect(ultraLong.height).toBeGreaterThan(size.height);
  });

  it("lays out Kuigu bilingual nodes with zero overlap and centered parent", () => {
    const languages: LanguageEntry[] = [
      { language_id: "lang_kuigu_valley", name: "奎谷正语 (悬崖寨话, Kuigu Valley)", path: "roots/kuigu_valley", parent_id: null },
      { language_id: "lang_kuigu_lower", name: "奎谷下涧换盐话 (Lower-Gorge Trade Speech)", path: "branches/kuigu_lower", parent_id: "lang_kuigu_valley" },
      { language_id: "lang_kuigu_pass", name: "奎谷高隘守望话 (High-Pass Oath Register)", path: "branches/kuigu_pass", parent_id: "lang_kuigu_valley" },
    ];

    const { nodes, edges } = computeTreeLayout(languages, {}, {}, noopCallbacks);
    expect(nodes).toHaveLength(3);
    expect(edges).toHaveLength(2);
    assertNoOverlaps(languages, nodes);

    const root = nodes.find((n) => n.id === "lang_kuigu_valley")!;
    const left = nodes.find((n) => n.id === "lang_kuigu_lower")!;
    const right = nodes.find((n) => n.id === "lang_kuigu_pass")!;
    const rootCenter = root.position.x + root.data.nodeWidth / 2;
    const childrenMid =
      (left.position.x + left.data.nodeWidth / 2 + right.position.x + right.data.nodeWidth / 2) / 2;
    expect(Math.abs(rootCenter - childrenMid)).toBeLessThanOrEqual(1);
  });

  it("handles 7 long bilingual sibling branches without any overlap", () => {
    const languages: LanguageEntry[] = [
      { language_id: "root", name: "原始母语 (Proto-Family Standard)", path: "roots/root", parent_id: null },
      ...Array.from({ length: 7 }, (_, i) => ({
        language_id: `branch_${i}`,
        name: `第${i + 1}支系方言全称 (Regional Dialect Branch Number ${i + 1} Long Label)`,
        path: `branches/b_${i}`,
        parent_id: "root",
      })),
    ];

    const { nodes } = computeTreeLayout(languages, {}, {}, noopCallbacks);
    expect(nodes).toHaveLength(8);
    assertNoOverlaps(languages, nodes);
  });
});

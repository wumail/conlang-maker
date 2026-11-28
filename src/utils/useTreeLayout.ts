/**
 * dagre-based auto layout for the language family tree.
 * Converts LanguageEntry[] into ReactFlow nodes + edges with top-to-bottom positioning,
 * computing per-node width and height so long/bilingual language titles never overlap.
 */
import { useMemo } from "react";
import dagre from "@dagrejs/dagre";
import type { Node, Edge } from "@xyflow/react";
import type { LanguageEntry, LanguageFontStatus } from "../types";

/** Data payload attached to every ReactFlow node */
export type TreeNodeData = {
  language: LanguageEntry;
  stats?: { word_count: number; created_at: number | null; updated_at: number | null };
  fontStatus?: LanguageFontStatus;
  canDelete: boolean;
  /** Exact card width (px) used by dagre layout so DOM width matches layout 1:1 */
  nodeWidth: number;
  onFork: (parentId: string) => void;
  onSwitch: (languageId: string) => void;
  onDelete: (lang: LanguageEntry) => void;
  [key: string]: unknown;
};

export type TreeFlowNode = Node<TreeNodeData, "treeNode">;

export const MIN_NODE_WIDTH = 228;
export const MAX_NODE_WIDTH = 300;
export const BASE_NODE_HEIGHT = 168;
export const NODE_SEP = 60;
export const RANK_SEP = 80;

const CARD_HORIZONTAL_PADDING = 32; // p-3 (24px) + border/safety buffer
const TITLE_LINE_HEIGHT = 20; // text-sm leading-snug

/** Estimate single-line rendered pixel width of a text-sm font-bold title. */
export function estimateTitleTextWidth(text: string): number {
  let width = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    // CJK Unified Ideographs, punctuation, fullwidth forms, Kana, Hangul
    if (
      (code >= 0x2e80 && code <= 0x9fff) ||
      (code >= 0xac00 && code <= 0xd7af) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe30 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xffef)
    ) {
      width += 14.5;
    } else if (code === 0x20) {
      width += 4.5;
    } else if (code >= 0x41 && code <= 0x5a) {
      width += 9.5;
    } else {
      width += 8;
    }
  }
  return width;
}

/**
 * Compute deterministic card dimensions (width & height in px) for a language node.
 * Width expands smoothly up to MAX_NODE_WIDTH for longer titles, then wraps vertically
 * with corresponding extra height reserved in dagre.
 */
export function computeTreeNodeSize(
  name: string,
  hasFontLabel: boolean,
): { width: number; height: number } {
  const titleWidth = estimateTitleTextWidth(name.trim());
  const desiredWidth = Math.ceil(titleWidth + CARD_HORIZONTAL_PADDING);
  const width = Math.max(MIN_NODE_WIDTH, Math.min(MAX_NODE_WIDTH, desiredWidth));

  const innerWidth = Math.max(120, width - CARD_HORIZONTAL_PADDING);
  // Conservative 1.15x wrap factor accounts for word-boundary breaks (e.g., long English words / parentheses)
  const estimatedLines = Math.max(
    1,
    Math.ceil((titleWidth * 1.15) / innerWidth),
  );
  const extraTitleHeight = (estimatedLines - 1) * TITLE_LINE_HEIGHT;
  const fontLabelHeight = hasFontLabel ? 18 : 0;

  return {
    width,
    height: BASE_NODE_HEIGHT + extraTitleHeight + fontLabelHeight,
  };
}

export function computeTreeLayout(
  languages: LanguageEntry[],
  languageStats: Record<string, { word_count: number; created_at: number | null; updated_at: number | null }>,
  fontStatuses: Record<string, LanguageFontStatus>,
  callbacks: {
    onFork: (parentId: string) => void;
    onSwitch: (languageId: string) => void;
    onDelete: (lang: LanguageEntry) => void;
  },
): { nodes: TreeFlowNode[]; edges: Edge[] } {
  if (languages.length === 0) return { nodes: [], edges: [] };

  // Build dagre graph
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: "TB",
    nodesep: NODE_SEP,
    ranksep: RANK_SEP,
    marginx: 40,
    marginy: 40,
  });
  g.setDefaultEdgeLabel(() => ({}));

  // Collect children count for canDelete check
  const childCount = new Map<string, number>();
  for (const lang of languages) {
    if (lang.parent_id) {
      childCount.set(lang.parent_id, (childCount.get(lang.parent_id) ?? 0) + 1);
    }
  }

  const sizes = new Map<string, { width: number; height: number }>();
  for (const lang of languages) {
    const size = computeTreeNodeSize(lang.name, Boolean(fontStatuses[lang.language_id]));
    sizes.set(lang.language_id, size);
    g.setNode(lang.language_id, { width: size.width, height: size.height });
  }

  const edges: Edge[] = [];
  for (const lang of languages) {
    if (lang.parent_id) {
      const edgeId = `e-${lang.parent_id}-${lang.language_id}`;
      g.setEdge(lang.parent_id, lang.language_id);
      edges.push({
        id: edgeId,
        source: lang.parent_id,
        target: lang.language_id,
        style: { strokeWidth: 2 },
      });
    }
  }

  dagre.layout(g);

  const nodes: TreeFlowNode[] = languages.map((lang) => {
    const pos = g.node(lang.language_id);
    const size = sizes.get(lang.language_id) ?? {
      width: MIN_NODE_WIDTH,
      height: BASE_NODE_HEIGHT,
    };
    const hasChildren = (childCount.get(lang.language_id) ?? 0) > 0;
    const canDelete = !hasChildren && languages.length > 1;
    return {
      id: lang.language_id,
      type: "treeNode",
      position: {
        x: pos.x - size.width / 2,
        y: pos.y - size.height / 2,
      },
      data: {
        language: lang,
        stats: languageStats[lang.language_id],
        fontStatus: fontStatuses[lang.language_id],
        canDelete,
        nodeWidth: size.width,
        onFork: callbacks.onFork,
        onSwitch: callbacks.onSwitch,
        onDelete: callbacks.onDelete,
      },
    };
  });

  return { nodes, edges };
}

export function useTreeLayout(
  languages: LanguageEntry[],
  languageStats: Record<string, { word_count: number; created_at: number | null; updated_at: number | null }>,
  fontStatuses: Record<string, LanguageFontStatus>,
  callbacks: {
    onFork: (parentId: string) => void;
    onSwitch: (languageId: string) => void;
    onDelete: (lang: LanguageEntry) => void;
  },
): { nodes: TreeFlowNode[]; edges: Edge[] } {
  return useMemo(
    () => computeTreeLayout(languages, languageStats, fontStatuses, callbacks),
    [languages, languageStats, fontStatuses, callbacks],
  );
}

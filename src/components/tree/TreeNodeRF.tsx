import { useState, memo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  GitFork,
  ArrowRightLeft,
  Trash2,
  Pencil,
  Check,
  X,
  FolderOpen,
} from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { useWorkspaceStore } from "../../store/workspaceStore";
import { BTN_GHOST, BTN_ERROR, CARD, CARD_BODY, INPUT } from "../../lib/ui";
import {
  MIN_NODE_WIDTH,
  type TreeFlowNode,
} from "../../utils/useTreeLayout";

function TreeNodeInner({ data }: NodeProps<TreeFlowNode>) {
  const {
    language,
    stats,
    fontStatus,
    onFork,
    onSwitch,
    onDelete,
    canDelete,
    nodeWidth,
  } = data;
  const { t } = useTranslation();
  const activeLanguageId = useWorkspaceStore((s) => s.activeLanguageId);
  const renameLanguage = useWorkspaceStore((s) => s.renameLanguage);
  const languages = useWorkspaceStore((s) => s.config.languages);
  const isActive = activeLanguageId === language.language_id;
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(language.name);

  const owner = languages.find(
    (item) => item.language_id === fontStatus?.resolved_owner_id,
  );
  const fontLabel = !fontStatus
    ? ""
    : fontStatus.has_own
      ? t("tree.fontOwn")
      : fontStatus.resolved_owner_id
        ? t("tree.fontInherited", {
            name: owner?.name ?? fontStatus.resolved_owner_name ?? "",
          })
        : t("tree.fontNone");

  const handleRenameConfirm = () => {
    const trimmed = editName.trim();
    if (trimmed && trimmed !== language.name) {
      renameLanguage(language.language_id, trimmed);
    }
    setEditing(false);
  };

  const handleRenameCancel = () => {
    setEditName(language.name);
    setEditing(false);
  };

  const handleShowInFolder = async () => {
    const projectPath = useWorkspaceStore.getState().projectPath;
    try {
      await invoke("show_in_folder", {
        projectPath,
        languagePath: language.path,
      });
    } catch (err) {
      console.warn("Failed to show in folder:", err);
    }
  };

  return (
    <>
      {/* Top handle — parent connects here */}
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-base-300 !w-2 !h-2 opacity-0"
        draggable={false}
      />

      <div
        style={{ width: nodeWidth ?? MIN_NODE_WIDTH }}
        className={`${CARD} box-border ${isActive ? "ring-2 ring-primary" : ""}`}
      >
        <div className={`${CARD_BODY} p-3 text-center min-w-0`}>
          {editing ? (
            <div className="flex items-center flex-col gap-1 w-full">
              <div className="w-full">
                <input
                  className={`${INPUT} input-sm w-full text-center`}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRenameConfirm();
                    if (e.key === "Escape") handleRenameCancel();
                  }}
                  autoFocus
                />
              </div>
              <div className="mt-2">
                <button
                  className={BTN_GHOST}
                  onClick={handleRenameConfirm}
                  title={t("common.save")}
                >
                  <Check className="w-3.5 h-3.5 text-success" />
                </button>
                <button
                  className={BTN_GHOST}
                  onClick={handleRenameCancel}
                  title={t("common.close")}
                >
                  <X className="w-3.5 h-3.5 text-error" />
                </button>
              </div>
            </div>
          ) : (
            <h3
              className="font-bold text-sm leading-snug break-words [text-wrap:balance]"
              title={language.name}
            >
              {language.name}
            </h3>
          )}
          <div className="flex items-center justify-center gap-1 group relative">
            <p className="text-xs text-base-content/60">
              {stats?.word_count ?? 0} {t("tree.words")}
            </p>
          </div>
          {fontLabel && (
            <p
              className="text-[10px] leading-snug text-base-content/50 truncate mt-1"
              title={fontLabel}
            >
              {fontLabel}
            </p>
          )}
          <div className="flex justify-center gap-1 mt-2">
            <button
              className={BTN_GHOST}
              onClick={() => onSwitch(language.language_id)}
              title={t("tree.switchTo")}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
            </button>
            <button
              className={BTN_GHOST}
              onClick={() => {
                setEditName(language.name);
                setEditing(true);
              }}
              title={t("tree.renameLang")}
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              className={BTN_GHOST}
              onClick={() => onFork(language.language_id)}
              title={t("tree.fork")}
            >
              <GitFork className="w-3.5 h-3.5" />
            </button>
            <button
              className={BTN_GHOST}
              onClick={handleShowInFolder}
              title={t("tree.showInFolder", "Show in folder")}
            >
              <FolderOpen className="w-3.5 h-3.5" />
            </button>
            {canDelete && (
              <button
                className={BTN_ERROR}
                onClick={() => onDelete(language)}
                title={t("tree.deleteLang")}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <Link
            to="/writing/font"
            className="nodrag nopan mt-1 inline-block text-[11px] text-primary hover:underline"
            onClick={(event) => {
              event.stopPropagation();
              onSwitch(language.language_id);
            }}
          >
            {t("tree.openWriting")}
          </Link>
        </div>
      </div>

      {/* Bottom handle — children connect from here */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-base-300 !w-2 !h-2 opacity-0"
        draggable={false}
      />
    </>
  );
}

export const TreeNode = memo(TreeNodeInner);

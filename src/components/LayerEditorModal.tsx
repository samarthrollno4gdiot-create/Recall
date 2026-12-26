import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Layers,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type {
  CustomLayer,
  MemoryCategory,
  MemoryItem,
  MemoryLayerVisibility,
} from "../types";

interface LayerEditorModalProps {
  item: MemoryItem | null;
  onClose: () => void;
  onSave: (updated: MemoryItem) => void;
}

const CATEGORIES: MemoryCategory[] = [
  "Bill/Receipt",
  "Contact",
  "Link",
  "Password/Code",
  "Idea",
  "Event/Reminder",
];

const DEFAULT_LAYERS: MemoryLayerVisibility = {
  summary: true,
  media: true,
  transcript: true,
  linkTldr: true,
  actions: true,
  related: true,
  sources: true,
};

export function LayerEditorModal({ item, onClose, onSave }: LayerEditorModalProps) {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState<MemoryCategory>("Idea");
  const [highlightLabel, setHighlightLabel] = useState("");
  const [rawText, setRawText] = useState("");
  const [isTemporary, setIsTemporary] = useState(false);
  const [layers, setLayers] = useState<MemoryLayerVisibility>(DEFAULT_LAYERS);
  const [customLayers, setCustomLayers] = useState<CustomLayer[]>([]);
  const [newLayerLabel, setNewLayerLabel] = useState("");
  const [newLayerContent, setNewLayerContent] = useState("");

  useEffect(() => {
    if (!item) return;
    setTitle(item.title);
    setSummary(item.summary);
    setCategory(item.category);
    setHighlightLabel(item.highlightLabel || "");
    setRawText(item.rawText || "");
    setIsTemporary(item.isTemporary);
    setLayers({ ...DEFAULT_LAYERS, ...(item.layers || {}) });
    setCustomLayers(item.customLayers ? [...item.customLayers] : []);
    setNewLayerLabel("");
    setNewLayerContent("");
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  const toggleLayer = (key: keyof MemoryLayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const addCustomLayer = () => {
    const label = newLayerLabel.trim();
    const content = newLayerContent.trim();
    if (!label && !content) return;
    setCustomLayers((prev) => [
      ...prev,
      {
        id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: label || "Note",
        content: content || "",
        visible: true,
      },
    ]);
    setNewLayerLabel("");
    setNewLayerContent("");
  };

  const updateCustomLayer = (id: string, patch: Partial<CustomLayer>) => {
    setCustomLayers((prev) =>
      prev.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer))
    );
  };

  const removeCustomLayer = (id: string) => {
    setCustomLayers((prev) => prev.filter((layer) => layer.id !== id));
  };

  const moveCustomLayer = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= customLayers.length) return;
    setCustomLayers((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const handleSave = () => {
    const updated: MemoryItem = {
      ...item,
      title: title.trim() || item.title,
      summary: summary.trim(),
      category,
      highlightLabel: highlightLabel.trim() || undefined,
      rawText,
      isTemporary,
      autoArchiveAt: isTemporary ? item.autoArchiveAt : null,
      layers,
      customLayers,
    };
    onSave(updated);
    onClose();
  };

  const builtInLayerRows: Array<{ key: keyof MemoryLayerVisibility; label: string; available: boolean }> = [
    { key: "summary", label: "Summary text", available: true },
    { key: "media", label: "Photo / Attachment", available: Boolean(item.attachment) },
    { key: "linkTldr", label: "Link TL;DR bullets", available: item.linkTldr.length > 0 },
    { key: "transcript", label: "Voice transcript", available: Boolean(item.transcript) },
    {
      key: "actions",
      label: "Smart action buttons",
      available:
        item.entities.phones.length > 0 ||
        item.entities.urls.length > 0 ||
        item.entities.addresses.length > 0 ||
        item.entities.dates.length > 0 ||
        item.entities.codes.length > 0,
    },
    { key: "sources", label: "Grounded sources", available: Boolean(item.sources?.length) },
    { key: "related", label: "Related memories link", available: item.relatedIds.length > 0 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B0D11]/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Edit layers for ${item.title}`}
    >
      <div
        className="animate-recall-in w-full sm:max-w-xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-[#E5E7EB] dark:border-[#242A36] bg-white dark:bg-[#12161D] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#F0F2F5] dark:border-[#1E2430] shrink-0">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#2563EB] dark:text-[#7AA2FB]" aria-hidden="true" />
            <h2 className="text-base font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
              Editable Layers
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close layer editor"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#6B7280] hover:text-[#111827] dark:text-[#8E96A4] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1E2430]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Base Content Layer */}
          <div className="space-y-3">
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8E96A4]">
              Core card fields
            </div>
            <div className="space-y-1">
              <label
                htmlFor="edit-title"
                className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
              >
                Title
              </label>
              <input
                id="edit-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] dark:border-[#252C3A] bg-[#F9FAFB] dark:bg-[#0D1117] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#2563EB] dark:focus:border-[#5B8DF9]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="edit-category"
                  className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
                >
                  Category
                </label>
                <select
                  id="edit-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MemoryCategory)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] dark:border-[#252C3A] bg-[#F9FAFB] dark:bg-[#0D1117] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#2563EB] dark:focus:border-[#5B8DF9]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="edit-highlight"
                  className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
                >
                  Key value (amount / code)
                </label>
                <input
                  id="edit-highlight"
                  type="text"
                  value={highlightLabel}
                  onChange={(e) => setHighlightLabel(e.target.value)}
                  placeholder="$73.87 or K9M4PX"
                  className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] dark:border-[#252C3A] bg-[#F9FAFB] dark:bg-[#0D1117] text-sm font-mono text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#2563EB] dark:focus:border-[#5B8DF9]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="edit-summary"
                className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
              >
                Summary
              </label>
              <textarea
                id="edit-summary"
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#252C3A] bg-[#F9FAFB] dark:bg-[#0D1117] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#2563EB] dark:focus:border-[#5B8DF9]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="edit-raw"
                className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
              >
                Original text
              </label>
              <textarea
                id="edit-raw"
                rows={3}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#252C3A] bg-[#F9FAFB] dark:bg-[#0D1117] text-xs font-mono text-[#374151] dark:text-[#CBD5E1] focus:outline-none focus:border-[#2563EB] dark:focus:border-[#5B8DF9]"
              />
            </div>

            <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
              <span className="text-sm text-[#374151] dark:text-[#CBD5E1]">
                Mark as Temporary (shows 24h auto-archive toggle)
              </span>
              <input
                type="checkbox"
                checked={isTemporary}
                onChange={(e) => setIsTemporary(e.target.checked)}
                className="w-4 h-4 accent-[#6D28D9]"
              />
            </label>
          </div>

          {/* Layer Visibility Switches */}
          <div className="border-t border-[#F0F2F5] dark:border-[#1E2430] pt-5 space-y-2.5">
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8E96A4]">
              Visible card layers
            </div>
            <div className="space-y-1.5">
              {builtInLayerRows
                .filter((row) => row.available)
                .map((row) => {
                  const visible = layers[row.key];
                  return (
                    <button
                      key={row.key}
                      type="button"
                      onClick={() => toggleLayer(row.key)}
                      aria-pressed={visible}
                      className="w-full flex items-center justify-between h-10 px-3 rounded-lg bg-[#F6F7F9] dark:bg-[#171C26] hover:bg-[#ECEFF3] dark:hover:bg-[#1E2532] text-sm transition-colors"
                    >
                      <span
                        className={
                          visible
                            ? "text-[#111827] dark:text-[#F3F4F6] font-medium"
                            : "text-[#6B7280] dark:text-[#6B7280] line-through"
                        }
                      >
                        {row.label}
                      </span>
                      {visible ? (
                        <Eye className="w-4 h-4 text-[#2563EB] dark:text-[#7AA2FB]" aria-hidden="true" />
                      ) : (
                        <EyeOff className="w-4 h-4 text-[#9CA3AF]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Custom Editable & Reorderable Layers */}
          <div className="border-t border-[#F0F2F5] dark:border-[#1E2430] pt-5 space-y-3">
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8E96A4]">
              Custom overlay layers
            </div>

            {customLayers.length > 0 && (
              <div className="space-y-2.5">
                {customLayers.map((layer, index) => (
                  <div
                    key={layer.id}
                    className="rounded-xl border border-[#E5E7EB] dark:border-[#232A38] bg-[#F9FAFB] dark:bg-[#0E1218] p-3 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={layer.label}
                        onChange={(e) =>
                          updateCustomLayer(layer.id, { label: e.target.value })
                        }
                        aria-label="Layer label"
                        className="flex-1 h-8 px-2.5 rounded-md border border-[#E2E6EC] dark:border-[#252C3A] bg-white dark:bg-[#12161D] text-xs font-medium text-[#111827] dark:text-[#F3F4F6]"
                      />
                      <button
                        type="button"
                        onClick={() => updateCustomLayer(layer.id, { visible: !layer.visible })}
                        aria-label={layer.visible ? "Hide layer" : "Show layer"}
                        className="p-1.5 rounded-md text-[#5B6474] dark:text-[#9CA3AF] hover:bg-[#EAEDF1] dark:hover:bg-[#1E2430]"
                      >
                        {layer.visible ? (
                          <Eye className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7AA2FB]" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCustomLayer(index, -1)}
                        disabled={index === 0}
                        aria-label="Move layer up"
                        className="p-1.5 rounded-md text-[#5B6474] dark:text-[#9CA3AF] hover:bg-[#EAEDF1] dark:hover:bg-[#1E2430] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCustomLayer(index, 1)}
                        disabled={index === customLayers.length - 1}
                        aria-label="Move layer down"
                        className="p-1.5 rounded-md text-[#5B6474] dark:text-[#9CA3AF] hover:bg-[#EAEDF1] dark:hover:bg-[#1E2430] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCustomLayer(layer.id)}
                        aria-label="Delete layer"
                        className="p-1.5 rounded-md text-[#6B7280] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1417]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={layer.content}
                      onChange={(e) =>
                        updateCustomLayer(layer.id, { content: e.target.value })
                      }
                      aria-label="Layer content"
                      className="w-full px-2.5 py-1.5 rounded-md border border-[#E2E6EC] dark:border-[#252C3A] bg-white dark:bg-[#12161D] text-xs text-[#374151] dark:text-[#CBD5E1]"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Add new custom layer */}
            <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#2D3545] p-3 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newLayerLabel}
                  onChange={(e) => setNewLayerLabel(e.target.value)}
                  placeholder="Layer title (e.g. Split cost, Follow-up)"
                  className="flex-1 h-9 px-2.5 rounded-lg border border-[#E2E6EC] dark:border-[#252C3A] bg-white dark:bg-[#0D1117] text-xs text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={addCustomLayer}
                  disabled={!newLayerLabel.trim() && !newLayerContent.trim()}
                  className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-[#111827] dark:bg-[#F3F4F6] text-white dark:text-[#0B0D11] text-xs font-medium disabled:opacity-35 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add layer</span>
                </button>
              </div>
              <textarea
                rows={2}
                value={newLayerContent}
                onChange={(e) => setNewLayerContent(e.target.value)}
                placeholder="Annotation or extra note for this layer..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E6EC] dark:border-[#252C3A] bg-white dark:bg-[#0D1117] text-xs text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[#F0F2F5] dark:border-[#1E2430] shrink-0 bg-[#F9FAFB] dark:bg-[#0E1218]">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg text-sm font-medium text-[#5B6474] dark:text-[#9CA3AF] hover:bg-[#EAEDF1] dark:hover:bg-[#1E2430]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-9 px-4 rounded-lg bg-[#2563EB] dark:bg-[#5B8DF9] text-white dark:text-[#0B0D11] hover:bg-[#1D4ED8] dark:hover:bg-[#7AA2FB] text-sm font-medium transition-colors"
          >
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
}

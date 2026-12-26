import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Layers,
  Link2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Mic,
  Phone,
  Pin,
  Share2,
  Trash2,
} from "lucide-react";
import type { MemoryItem } from "../types";
import {
  buildMapsUrl,
  buildWhatsAppUrl,
  copyToClipboard,
  downloadCalendarIcs,
  formatCountdownLabel,
  formatExpiryRemaining,
  formatRelativeDate,
  getSoonestUpcoming,
  isSafeHttpUrl,
  normalizeExternalUrl,
  sanitizePhone,
} from "../utils/actions";
import { CATEGORY_THEMES, parsePrimaryAmount } from "../utils/categoryTheme";
import {
  convertCurrency,
  detectCurrencyFromString,
  formatMoney,
  getMapProviderName,
  type CurrencyCode,
  type MapProvider,
} from "../utils/locale";

interface MemoryCardProps {
  item: MemoryItem;
  relatedItems: MemoryItem[];
  isHighlighted: boolean;
  isSearchMatch: boolean;
  region?: {
    callingCode: string;
    mapProvider: MapProvider;
    currency: CurrencyCode;
    intlLocale: string;
    labels: {
      call: string;
      openLink: string;
      openMaps: string;
      saveIcs: string;
      askHeyo: string;
      copyNumber: string;
      copied: string;
    };
  };
  onTogglePin: (id: string) => void;
  onToggleAutoArchive: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  onEditLayers: (item: MemoryItem) => void;
  onShare: (item: MemoryItem) => void;
  onAskHeyo: (item: MemoryItem) => void;
  onJumpToMemory: (id: string) => void;
  onOpenImage: (url: string, title: string) => void;
}

export function MemoryCard({
  item,
  relatedItems,
  isHighlighted,
  isSearchMatch,
  region,
  onTogglePin,
  onToggleAutoArchive,
  onArchive,
  onRestore,
  onDelete,
  onEditLayers,
  onShare,
  onAskHeyo,
  onJumpToMemory,
  onOpenImage,
}: MemoryCardProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const theme = CATEGORY_THEMES[item.category] || CATEGORY_THEMES.Idea;
  const CategoryIcon = theme.icon;

  const handleCopy = async (key: string, value: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const layerVis = {
    summary: item.layers?.summary ?? true,
    media: item.layers?.media ?? true,
    transcript: item.layers?.transcript ?? true,
    linkTldr: item.layers?.linkTldr ?? true,
    actions: item.layers?.actions ?? true,
    related: item.layers?.related ?? true,
    sources: item.layers?.sources ?? true,
  };

  const visibleCustomLayers = (item.customLayers || []).filter((l) => l.visible);

  const primaryPhone = item.entities.phones[0];
  const primaryAddress = item.entities.addresses[0];
  const primaryUrl = item.entities.urls[0] ? normalizeExternalUrl(item.entities.urls[0]) : null;
  const primaryCode = item.entities.codes[0];
  const primaryDate = item.entities.dates[0];
  const soonest = getSoonestUpcoming(item);
  const waUrl = primaryPhone ? buildWhatsAppUrl(primaryPhone, region?.callingCode || "1") : null;
  const validSources = (item.sources || []).filter((s) => isSafeHttpUrl(s.url));
  const mapName = region ? getMapProviderName(region.mapProvider) : "Maps";

  // Optional converted currency preview when the memory's amount differs from user's selected currency
  let convertedPreview: string | null = null;
  if (region && item.entities.amounts.length > 0) {
    const rawAmt = item.entities.amounts[0];
    const parsedAmt = parsePrimaryAmount(item.entities.amounts);
    const detectedCur = detectCurrencyFromString(rawAmt);
    if (parsedAmt !== null && detectedCur !== region.currency) {
      const converted = convertCurrency(parsedAmt, detectedCur, region.currency);
      convertedPreview = `≈ ${formatMoney(converted, region.currency, region.intlLocale)}`;
    }
  }

  const hasActions = Boolean(primaryPhone || primaryUrl || primaryAddress || primaryDate || primaryCode);

  return (
    <article
      id={`memory-${item.id}`}
      className={`animate-recall-in rounded-2xl border p-5 flex flex-col gap-3.5 transition-all duration-200 hover:-translate-y-[1px] hover:shadow-[0_10px_28px_-16px_rgba(15,23,42,0.22)] dark:hover:shadow-[0_12px_30px_-16px_rgba(0,0,0,0.65)] ${
        theme.cardAccentGradient
      } ${
        isHighlighted
          ? "border-[#4F46E5] dark:border-[#818CF8] ring-2 ring-[#4F46E5]/25 dark:ring-[#818CF8]/30"
          : isSearchMatch
            ? "border-[#60A5FA] dark:border-[#3B82F6]"
            : `border-[#E5E7EB] dark:border-[#202632] ${theme.cardHoverBorder}`
      }`}
    >
      {/* Top category emblem + unboxed metadata row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0 ${theme.iconBg}`}
            aria-hidden="true"
          >
            <CategoryIcon className="w-4 h-4" />
          </div>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#6B7280] dark:text-[#8E96A4] min-w-0">
            <span className={`font-semibold ${theme.text}`}>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatRelativeDate(item.createdAt)}</span>
            {item.pinned && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#4F46E5] dark:text-[#A5B4FC] font-medium">Pinned</span>
              </>
            )}
            {soonest && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#B45309] dark:text-[#FBBF24] font-medium tabular-nums">
                  {formatCountdownLabel(soonest.daysAway)}
                </span>
              </>
            )}
            {item.isTemporary && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#6D28D9] dark:text-[#C4B5FD] font-medium">Temporary</span>
              </>
            )}
          </div>
        </div>

        {/* Quiet card management icons */}
        <div className="flex items-center gap-0.5 shrink-0 -mr-1.5 -mt-0.5">
          {!item.archived && (
            <button
              type="button"
              onClick={() => onTogglePin(item.id)}
              aria-label={item.pinned ? `Unpin ${item.title}` : `Pin ${item.title}`}
              aria-pressed={Boolean(item.pinned)}
              title={item.pinned ? "Unpin" : "Pin to top"}
              className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors ${
                item.pinned
                  ? "text-[#4F46E5] dark:text-[#A5B4FC] bg-[#EEF2FF] dark:bg-[#1E2242]"
                  : "text-[#6B7280] dark:text-[#8E96A4] hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10"
              }`}
            >
              <Pin className={`w-3.5 h-3.5 ${item.pinned ? "fill-current" : ""}`} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEditLayers(item)}
            aria-label={`Edit layers for ${item.title}`}
            title="Edit layers"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onShare(item)}
            aria-label={`Share ${item.title}`}
            title="Share memory"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          {item.archived ? (
            <button
              type="button"
              onClick={() => onRestore(item.id)}
              aria-label={`Restore ${item.title}`}
              title="Restore to Stream"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onArchive(item.id)}
              aria-label={`Archive ${item.title}`}
              title="Archive"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            aria-label={`Delete ${item.title}`}
            title="Delete"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1417] transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Title & primary scannable value */}
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[16px] font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6] leading-snug">
          {item.title}
        </h3>
        {item.highlightLabel && (
          <div className="flex flex-col items-end shrink-0">
            <button
              type="button"
              onClick={() => handleCopy("highlight", item.highlightLabel || "")}
              className={`inline-flex items-center gap-1.5 font-mono text-sm font-medium tabular-nums shrink-0 rounded-lg px-2 py-0.5 transition-colors ${theme.iconBg} hover:brightness-95 dark:hover:brightness-110`}
              title={`Copy ${item.highlightLabel}`}
              aria-label={`Copy ${item.highlightLabel}`}
            >
              <span>{item.highlightLabel}</span>
              {copiedKey === "highlight" ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Copy className="w-3 h-3 opacity-65" aria-hidden="true" />
              )}
            </button>
            {convertedPreview && (
              <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#8E96A4] mt-0.5 px-1">
                {convertedPreview}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Summary layer */}
      {layerVis.summary && item.summary && (
        <p className="text-sm text-[#4B5563] dark:text-[#A4ACB9] leading-relaxed">
          {item.summary}
        </p>
      )}

      {/* Media preview layer (Image / Receipt / Video) */}
      {layerVis.media && item.attachment?.kind === "image" && item.attachment.url && !imgFailed && (
        <button
          type="button"
          onClick={() => onOpenImage(item.attachment!.url!, item.title)}
          className="group relative overflow-hidden rounded-xl bg-[#F1F3F6] dark:bg-[#191E28] aspect-[16/10] w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
          aria-label={`Open full preview of ${item.title}`}
        >
          <img
            src={item.attachment.url}
            alt={item.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-2 right-2 rounded-md bg-black/65 px-2 py-1 text-[11px] font-medium text-white">
            Expand
          </span>
        </button>
      )}

      {layerVis.media && item.attachment?.kind === "video" && item.attachment.url && (
        <video
          src={item.attachment.url}
          controls
          playsInline
          className="w-full rounded-xl bg-black aspect-video"
          aria-label={item.title}
        />
      )}

      {layerVis.media && item.attachment?.kind === "image" && (!item.attachment.url || imgFailed) && (
        <div className="rounded-xl bg-[#F3F4F6] dark:bg-[#1A202B] px-4 py-5 flex items-center gap-3 text-sm text-[#5B6474] dark:text-[#8E96A4]">
          <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{item.attachment.name}</span>
        </div>
      )}

      {layerVis.media && item.attachment?.kind === "pdf" && (
        <div className="flex items-center gap-2 text-xs text-[#5B6474] dark:text-[#9CA3AF]">
          <FileText className="w-3.5 h-3.5 shrink-0 text-[#E11D48] dark:text-[#FB7185]" aria-hidden="true" />
          <span className="truncate">PDF document · {item.attachment.name}</span>
        </div>
      )}

      {/* Custom Editable Overlay Layers */}
      {visibleCustomLayers.length > 0 && (
        <div className="space-y-2 border-t border-black/5 dark:border-white/5 pt-3">
          {visibleCustomLayers.map((layer) => (
            <div key={layer.id} className="rounded-lg bg-[#F6F7F9] dark:bg-[#161B25] px-3 py-2">
              <div className="text-[11px] font-medium text-[#5B6474] dark:text-[#9CA3AF]">
                {layer.label}
              </div>
              {layer.content && (
                <p className="text-xs text-[#111827] dark:text-[#E5E7EB] mt-0.5 leading-relaxed whitespace-pre-wrap">
                  {layer.content}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Audio recording player + collapsible verbatim transcript */}
      {layerVis.transcript && (item.attachment?.kind === "audio" || item.transcript) && (
        <div className="border-t border-black/5 dark:border-white/5 pt-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#5B6474] dark:text-[#9CA3AF]">
              <Mic className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#818CF8]" aria-hidden="true" />
              <span>
                Voice note
                {item.attachment?.durationSec ? ` · ${item.attachment.durationSec}s` : ""}
              </span>
            </span>
            {item.transcript && (
              <button
                type="button"
                onClick={() => setShowTranscript((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] dark:text-[#A5B4FC] hover:underline underline-offset-4"
              >
                <span>{showTranscript ? "Hide transcript" : "Show transcript"}</span>
                {showTranscript ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
          {item.attachment?.kind === "audio" && item.attachment.url && (
            <audio
              controls
              preload="none"
              src={item.attachment.url}
              className="w-full h-9"
              aria-label={`Play voice recording for ${item.title}`}
            />
          )}
          {showTranscript && item.transcript && (
            <p className="text-xs leading-relaxed text-[#4B5563] dark:text-[#A4ACB9] bg-[#F6F7F9] dark:bg-[#0E1218] rounded-lg px-3 py-2.5">
              “{item.transcript}”
            </p>
          )}
        </div>
      )}

      {/* 2-Bullet Link TL;DR */}
      {layerVis.linkTldr && item.linkTldr && item.linkTldr.length > 0 && (
        <ul className="space-y-1.5 border-t border-black/5 dark:border-white/5 pt-3 text-[13px] text-[#374151] dark:text-[#CBD5E1] leading-snug">
          {item.linkTldr.slice(0, 2).map((bullet, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span aria-hidden="true" className="text-[#E11D48] dark:text-[#FB7185] mt-0.5">
                •
              </span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Grounded Sources (Google Search / Google Maps) */}
      {layerVis.sources && validSources.length > 0 && (
        <div className="border-t border-black/5 dark:border-white/5 pt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
          {validSources.map((src, idx) => (
            <a
              key={`${src.url}-${idx}`}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#2563EB] dark:text-[#7AA2FB] hover:underline truncate max-w-[240px]"
            >
              {src.kind === "place" ? (
                <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
              ) : (
                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">{src.title || src.url}</span>
            </a>
          ))}
        </div>
      )}

      {/* Auto-Expiry ("Self-Destruct") 1-Tap Toggle for Temporary items */}
      {item.isTemporary && !item.archived && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/5 dark:border-white/5 pt-3">
          <div className="flex items-center gap-1.5 text-xs text-[#6D28D9] dark:text-[#C4B5FD]">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {item.autoArchiveAt
                ? formatExpiryRemaining(item.autoArchiveAt)
                : item.temporaryReason || "Short-lived item detected"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onToggleAutoArchive(item.id)}
            aria-pressed={Boolean(item.autoArchiveAt)}
            className={`h-7 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              item.autoArchiveAt
                ? "bg-[#6D28D9] text-white hover:bg-[#5B21B6] dark:bg-[#7C3AED] dark:hover:bg-[#6D28D9]"
                : "bg-[#F5F3FF] text-[#6D28D9] hover:bg-[#EDE9FE] dark:bg-[#231936] dark:text-[#C4B5FD] dark:hover:bg-[#2E2047]"
            }`}
          >
            {item.autoArchiveAt ? "24h auto-archive on" : "Auto-archive after 24h"}
          </button>
        </div>
      )}

      {/* Dynamic One-Tap Action Chips + Contextual Ask heyo */}
      {(layerVis.actions && hasActions) || !item.archived ? (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {layerVis.actions && primaryPhone && (
            <>
              <a
                href={`tel:${sanitizePhone(primaryPhone)}`}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#F3F4F6] dark:bg-[#1B212C] hover:bg-[#E0F2FE] hover:text-[#0369A1] dark:hover:bg-[#0B2A3D] dark:hover:text-[#7DD3FC] text-xs font-medium text-[#111827] dark:text-[#E5E7EB] whitespace-nowrap transition-colors"
              >
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{region?.labels.call || "Call"}</span>
              </a>
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#F3F4F6] dark:bg-[#1B212C] hover:bg-[#DCFCE7] hover:text-[#15803D] dark:hover:bg-[#0C2E1A] dark:hover:text-[#86EFAC] text-xs font-medium text-[#111827] dark:text-[#E5E7EB] whitespace-nowrap transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => handleCopy("phone", primaryPhone)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#F3F4F6] dark:bg-[#1B212C] hover:bg-[#E5E7EB] dark:hover:bg-[#252D3C] text-xs font-medium text-[#111827] dark:text-[#E5E7EB] whitespace-nowrap transition-colors"
              >
                {copiedKey === "phone" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                    <span>{region?.labels.copied || "Copied"}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{region?.labels.copyNumber || "Copy number"}</span>
                  </>
                )}
              </button>
            </>
          )}

          {layerVis.actions && primaryUrl && (
            <a
              href={primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#F3F4F6] dark:bg-[#1B212C] hover:bg-[#FFE4E6] hover:text-[#BE123C] dark:hover:bg-[#33131E] dark:hover:text-[#FDA4AF] text-xs font-medium text-[#111827] dark:text-[#E5E7EB] whitespace-nowrap transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{region?.labels.openLink || "Open link"}</span>
            </a>
          )}

          {layerVis.actions && primaryAddress && (
            <a
              href={buildMapsUrl(primaryAddress, region?.mapProvider || "google")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#F3F4F6] dark:bg-[#1B212C] hover:bg-[#FEF3C7] hover:text-[#B45309] dark:hover:bg-[#33220B] dark:hover:text-[#FCD34D] text-xs font-medium text-[#111827] dark:text-[#E5E7EB] whitespace-nowrap transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{region ? mapName : "Open in Maps"}</span>
            </a>
          )}

          {layerVis.actions && primaryDate && (
            <button
              type="button"
              onClick={() => downloadCalendarIcs(item, primaryDate.iso, primaryDate.label)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#F3F4F6] dark:bg-[#1B212C] hover:bg-[#FEF3C7] hover:text-[#B45309] dark:hover:bg-[#33220B] dark:hover:text-[#FCD34D] text-xs font-medium text-[#111827] dark:text-[#E5E7EB] whitespace-nowrap transition-colors"
            >
              <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{region?.labels.saveIcs || "Save .ics"}</span>
            </button>
          )}

          {layerVis.actions && primaryCode && !item.highlightLabel?.includes(primaryCode) && (
            <button
              type="button"
              onClick={() => handleCopy("code", primaryCode)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#F3F4F6] dark:bg-[#1B212C] hover:bg-[#EDE9FE] hover:text-[#6D28D9] dark:hover:bg-[#24183D] dark:hover:text-[#C4B5FD] text-xs font-medium text-[#111827] dark:text-[#E5E7EB] whitespace-nowrap transition-colors"
            >
              {copiedKey === "code" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                  <span>{region?.labels.copied || "Copied"}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy {primaryCode}</span>
                </>
              )}
            </button>
          )}

          {!item.archived && (
            <button
              type="button"
              onClick={() => onAskHeyo(item)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium text-[#4F46E5] dark:text-[#A5B4FC] hover:bg-[#EEF2FF] dark:hover:bg-[#1C2040] whitespace-nowrap transition-colors ml-auto"
              aria-label={`Ask heyo about ${item.title}`}
            >
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{region?.labels.askHeyo || "Ask heyo"}</span>
            </button>
          )}
        </div>
      ) : null}

      {/* Memory Merge — subtle "Related Memories" link */}
      {layerVis.related && relatedItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-black/5 dark:border-white/5 pt-3 text-xs text-[#5B6474] dark:text-[#8E96A4]">
          <Link2 className="w-3.5 h-3.5 shrink-0 text-[#4F46E5] dark:text-[#818CF8]" aria-hidden="true" />
          <span className="shrink-0">
            Related{item.threadLabel ? ` · ${item.threadLabel}` : ""}:
          </span>
          {relatedItems.map((rel) => (
            <button
              key={rel.id}
              type="button"
              onClick={() => onJumpToMemory(rel.id)}
              className="font-medium text-[#2563EB] dark:text-[#7AA2FB] hover:underline underline-offset-4 truncate max-w-[220px] transition-colors"
            >
              {rel.title}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

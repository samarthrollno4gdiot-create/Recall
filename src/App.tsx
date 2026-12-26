import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "./components/Header";
import { SearchBar } from "./components/SearchBar";
import { SoonBanner } from "./components/SoonBanner";
import { MemoryCard } from "./components/MemoryCard";
import { CaptureBar, type CapturePayload } from "./components/CaptureBar";
import { HeyoDrawer } from "./components/HeyoDrawer";
import { LayerEditorModal } from "./components/LayerEditorModal";
import { SettingsModal } from "./components/SettingsModal";
import { LightboxModal } from "./components/LightboxModal";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { DEMO_MEMORIES } from "./data/demoMemories";
import type {
  ActiveView,
  AppSettings,
  GroundedSource,
  HeyoMessage,
  HeyoMode,
  MemoryCategory,
  MemoryItem,
  SearchResult,
} from "./types";
import { getSoonestUpcoming, shareMemoryCard, shareRecallApp } from "./utils/actions";
import { CATEGORY_THEMES, parsePrimaryAmount } from "./utils/categoryTheme";
import {
  convertCurrency,
  detectCurrencyFromString,
  formatMoney,
  getCountryPreset,
  getLanguageInfo,
  getLocalizedGreeting,
  getMapProviderName,
  getUiStrings,
  type CurrencyCode,
  type LanguageCode,
  type MapProvider,
} from "./utils/locale";
import {
  exportMemoriesBackup,
  loadHeyoMessages,
  loadMemories,
  loadSettings,
  saveHeyoMessages,
  saveMemories,
  saveSettings,
} from "./utils/storage";

export default function App() {
  const [memories, setMemories] = useState<MemoryItem[]>(() => loadMemories());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [heyoMessages, setHeyoMessages] = useState<HeyoMessage[]>(() => loadHeyoMessages());

  const [activeView, setActiveView] = useState<ActiveView>("stream");
  const [categoryFilter, setCategoryFilter] = useState<"all" | MemoryCategory>("all");

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Capture state
  const [isCapturing, setIsCapturing] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);

  // heyo chatbot state
  const [heyoOpen, setHeyoOpen] = useState(false);
  const [heyoSending, setHeyoSending] = useState(false);
  const [heyoError, setHeyoError] = useState<string | null>(null);

  // Overlays & focus
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MemoryItem | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [soonDismissed, setSoonDismissed] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const countryPreset = useMemo(() => getCountryPreset(settings.country), [settings.country]);
  const langCode = settings.language as LanguageCode;
  const currencyCode = settings.currency as CurrencyCode;
  const mapProvider = settings.mapProvider as MapProvider;
  const langInfo = useMemo(() => getLanguageInfo(langCode), [langCode]);
  const t = useMemo(() => getUiStrings(langCode), [langCode]);

  const filterTabs: Array<{ id: "all" | MemoryCategory; label: string }> = useMemo(
    () => [
      { id: "all", label: t.all },
      { id: "Bill/Receipt", label: t.bills },
      { id: "Contact", label: t.contacts },
      { id: "Password/Code", label: t.codes },
      { id: "Link", label: t.links },
      { id: "Event/Reminder", label: t.events },
      { id: "Idea", label: t.ideas },
    ],
    [t]
  );

  // Persist memories, settings, and heyo history
  useEffect(() => {
    saveMemories(memories);
  }, [memories]);

  useEffect(() => {
    saveSettings(settings);
    const root = document.documentElement;
    root.classList.toggle("dark", settings.theme === "dark");
    root.classList.toggle("big-text", settings.bigText);
    root.lang = langInfo.code;
    root.dir = langInfo.dir === "rtl" ? "rtl" : "ltr";
  }, [settings, langInfo]);

  useEffect(() => {
    saveHeyoMessages(heyoMessages);
  }, [heyoMessages]);

  // Periodically check 24h auto-archive expiry
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();
      setMemories((prev) => {
        let changed = false;
        const next = prev.map((item) => {
          if (!item.archived && item.autoArchiveAt && new Date(item.autoArchiveAt).getTime() <= now) {
            changed = true;
            return { ...item, archived: true };
          }
          return item;
        });
        return changed ? next : prev;
      });
    }, 60000);
    return () => window.clearInterval(interval);
  }, []);

  // Keyboard shortcut "/" focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (e.key === "/" && !inEditable && !heyoOpen && !settingsOpen && !editingItem) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [heyoOpen, settingsOpen, editingItem]);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    window.setTimeout(() => {
      setToastText((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const activeMemories = useMemo(() => memories.filter((m) => !m.archived), [memories]);
  const archivedMemories = useMemo(() => memories.filter((m) => m.archived), [memories]);

  const soonMemories = useMemo(() => {
    return activeMemories
      .map((item) => ({ item, soonest: getSoonestUpcoming(item) }))
      .filter((entry): entry is { item: MemoryItem; soonest: NonNullable<ReturnType<typeof getSoonestUpcoming>> } =>
        entry.soonest !== null
      )
      .sort((a, b) => a.soonest.daysAway - b.soonest.daysAway)
      .map((entry) => entry.item);
  }, [activeMemories]);

  // Live at-a-glance snapshot stats converted into the selected currency
  const billsTotal = useMemo(() => {
    return activeMemories
      .filter((m) => m.category === "Bill/Receipt")
      .reduce((sum, m) => {
        const amt = parsePrimaryAmount(m.entities.amounts);
        if (amt === null) return sum;
        const fromCur = detectCurrencyFromString(m.entities.amounts[0] || "$");
        return sum + convertCurrency(amt, fromCur, currencyCode);
      }, 0);
  }, [activeMemories, currencyCode]);

  const formattedBillsTotal = useMemo(
    () => formatMoney(billsTotal, currencyCode, countryPreset.intlLocale),
    [billsTotal, currencyCode, countryPreset.intlLocale]
  );

  const tempCount = useMemo(
    () => activeMemories.filter((m) => m.isTemporary).length,
    [activeMemories]
  );

  const memoryMap = useMemo(() => new Map(memories.map((m) => [m.id, m])), [memories]);

  const displayedMemories = useMemo(() => {
    let list =
      activeView === "archive"
        ? archivedMemories
        : activeView === "soon"
          ? soonMemories
          : activeMemories;

    if (activeView === "stream" && categoryFilter !== "all") {
      list = list.filter((m) => m.category === categoryFilter);
    }

    if (searchResult && activeView !== "archive" && searchResult.matchedIds.length > 0) {
      const rank = new Map(searchResult.matchedIds.map((id, idx) => [id, idx]));
      const matched = list.filter((m) => rank.has(m.id));
      const rest = list.filter((m) => !rank.has(m.id));
      matched.sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99));
      return [...matched, ...rest];
    }

    const q = searchQuery.trim().toLowerCase();
    if (q && !searchResult && activeView !== "archive") {
      const terms = q.split(/\s+/).filter(Boolean);
      const instant = list.filter((m) => {
        const hay = `${m.title} ${m.summary} ${m.category} ${m.rawText} ${m.highlightLabel || ""} ${m.transcript || ""}`.toLowerCase();
        return terms.every((term) => hay.includes(term));
      });
      if (instant.length > 0) {
        return [...instant].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
      }
    }

    return [...list].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [activeView, activeMemories, archivedMemories, soonMemories, categoryFilter, searchResult, searchQuery]);

  const apiLocale = useMemo(
    () => ({
      country: countryPreset.name,
      languageName: langInfo.name,
      currency: currencyCode,
    }),
    [countryPreset.name, langInfo.name, currencyCode]
  );

  const compactForApi = useCallback(
    (items: MemoryItem[]) =>
      items.map((m) => ({
        id: m.id,
        title: m.title,
        summary: m.summary,
        rawText: m.rawText,
        transcript: m.transcript,
        category: m.category,
        createdAt: m.createdAt,
        entities: m.entities,
        linkTldr: m.linkTldr,
        isTemporary: m.isTemporary,
        threadLabel: m.threadLabel,
      })),
    []
  );

  const handleCapture = async (payload: CapturePayload) => {
    setIsCapturing(true);
    setCaptureError(null);
    try {
      const res = await fetch("/api/memories/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: payload.text,
          locale: apiLocale,
          file: payload.file
            ? {
                name: payload.file.name,
                mimeType: payload.file.mimeType,
                data: payload.file.data,
              }
            : undefined,
          existingSummaries: activeMemories.slice(0, 35).map((m) => ({
            id: m.id,
            title: m.title,
            category: m.category,
            summary: m.summary,
            threadLabel: m.threadLabel,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Could not save this memory right now.");
      }

      const highlightLabel =
        (Array.isArray(data.entities?.amounts) && data.entities.amounts[0]) ||
        (Array.isArray(data.entities?.codes) && data.entities.codes[0]) ||
        (Array.isArray(data.entities?.phones) && data.entities.phones[0]) ||
        undefined;

      const newId = `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const relatedIds: string[] = Array.isArray(data.relatedIds) ? data.relatedIds : [];
      const threadLabel: string | undefined = data.threadLabel || undefined;

      const newItem: MemoryItem = {
        id: newId,
        title: data.title || "Saved Memory",
        summary: data.summary || payload.text || "Saved attachment.",
        rawText: payload.text || data.transcript || "",
        transcript: data.transcript || undefined,
        category: data.category || "Idea",
        createdAt: new Date().toISOString(),
        entities: {
          phones: data.entities?.phones || [],
          emails: data.entities?.emails || [],
          urls: data.entities?.urls || [],
          addresses: data.entities?.addresses || [],
          amounts: data.entities?.amounts || [],
          codes: data.entities?.codes || [],
          dates: data.entities?.dates || [],
        },
        linkTldr: Array.isArray(data.linkTldr) ? data.linkTldr.slice(0, 2) : [],
        isTemporary: Boolean(data.isTemporary),
        temporaryReason: data.temporaryReason || undefined,
        autoArchiveAt: null,
        relatedIds,
        threadLabel,
        highlightLabel,
        attachment: payload.file
          ? {
              kind: payload.file.kind,
              name: payload.file.name,
              mimeType: payload.file.mimeType,
              url: payload.file.previewUrl,
              durationSec: payload.file.durationSec,
            }
          : undefined,
      };

      setMemories((prev) => {
        const linked = prev.map((existing) => {
          if (relatedIds.includes(existing.id)) {
            const mergedIds = Array.from(new Set([...existing.relatedIds, newId]));
            return {
              ...existing,
              relatedIds: mergedIds,
              threadLabel: existing.threadLabel || threadLabel,
            };
          }
          return existing;
        });
        return [newItem, ...linked];
      });

      setActiveView("stream");
      setCategoryFilter("all");
      setSearchResult(null);
      setSearchQuery("");
      setHighlightedId(newId);
      window.setTimeout(() => {
        setHighlightedId((curr) => (curr === newId ? null : curr));
      }, 2400);
      showToast(
        relatedIds.length > 0
          ? `Saved & linked to ${threadLabel || "related memory"}`
          : `Saved to ${newItem.category}`
      );
    } catch (err) {
      setCaptureError(err instanceof Error ? err.message : "Failed to save memory.");
    } finally {
      setIsCapturing(false);
    }
  };

  const handleSearch = async (queryOverride?: string) => {
    const q = (queryOverride ?? searchQuery).trim();
    if (!q) return;
    setIsSearching(true);
    setSearchError(null);
    try {
      const res = await fetch("/api/memories/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          locale: apiLocale,
          memories: compactForApi(activeMemories),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Search failed. Please try again.");
      }
      setSearchResult({
        query: q,
        directAnswer: data.directAnswer || "",
        highlightValue: data.highlightValue || "",
        matchedIds: Array.isArray(data.matchedIds) ? data.matchedIds : [],
        confidence: data.confidence || "medium",
      });
      if (activeView === "archive") {
        setActiveView("stream");
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendHeyo = async (
    text: string,
    mode: HeyoMode,
    coords?: { latitude: number; longitude: number }
  ) => {
    setHeyoError(null);
    const userMsg: HeyoMessage = {
      id: `heyo-u-${Date.now()}`,
      role: "user",
      content: text,
      mode,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...heyoMessages, userMsg];
    setHeyoMessages(nextHistory);
    setHeyoSending(true);

    try {
      const res = await fetch("/api/heyo/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          coords,
          locale: apiLocale,
          messages: nextHistory.slice(-14).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          memories: compactForApi(activeMemories),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "heyo couldn't respond right now.");
      }
      const replyMsg: HeyoMessage = {
        id: `heyo-a-${Date.now()}`,
        role: "assistant",
        content: data.reply || "",
        mode,
        citedIds: Array.isArray(data.citedIds) ? data.citedIds : [],
        sources: Array.isArray(data.sources) ? data.sources : [],
        createdAt: new Date().toISOString(),
      };
      setHeyoMessages((prev) => [...prev, replyMsg]);
    } catch (err) {
      setHeyoError(err instanceof Error ? err.message : "heyo hit a snag.");
    } finally {
      setHeyoSending(false);
    }
  };

  const handleAskHeyoAboutCard = (item: MemoryItem) => {
    setHeyoOpen(true);
    const mode: HeyoMode = item.entities.addresses.length > 0 ? "maps" : "memories";
    const prompt =
      mode === "maps"
        ? `Tell me about ${item.title} (${item.entities.addresses[0]}) — any nearby spots or travel tips?`
        : `Summarize everything I saved about "${item.title}" and suggest a helpful next step.`;
    void handleSendHeyo(prompt, mode);
  };

  const handleSaveHeyoReply = (content: string, sources?: GroundedSource[]) => {
    const newItem: MemoryItem = {
      id: `mem-heyo-${Date.now()}`,
      title: content.slice(0, 56).replace(/[\n\r]+/g, " ").trim() + (content.length > 56 ? "…" : ""),
      summary: content.slice(0, 260),
      rawText: content,
      category: sources?.some((s) => s.kind === "place") ? "Event/Reminder" : "Idea",
      createdAt: new Date().toISOString(),
      entities: {
        phones: [],
        emails: [],
        urls: sources?.filter((s) => s.kind === "web").slice(0, 1).map((s) => s.url) || [],
        addresses: [],
        amounts: [],
        codes: [],
        dates: [],
      },
      linkTldr: [],
      isTemporary: false,
      autoArchiveAt: null,
      relatedIds: [],
      sources: sources && sources.length > 0 ? sources : undefined,
    };
    setMemories((prev) => [newItem, ...prev]);
    showToast("Saved heyo answer to Recall");
  };

  const handleJumpToMemory = (id: string) => {
    const target = memoryMap.get(id);
    if (!target) return;
    if (target.archived) {
      setActiveView("archive");
    } else {
      setActiveView("stream");
      setCategoryFilter("all");
    }
    setHighlightedId(id);
    window.setTimeout(() => {
      const el = document.getElementById(`memory-${id}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
    window.setTimeout(() => {
      setHighlightedId((curr) => (curr === id ? null : curr));
    }, 2400);
  };

  const handleTogglePin = (id: string) => {
    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, pinned: !m.pinned } : m))
    );
  };

  const handleToggleAutoArchive = (id: string) => {
    setMemories((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const nextExpiry = m.autoArchiveAt
          ? null
          : new Date(Date.now() + 24 * 3600000).toISOString();
        return { ...m, autoArchiveAt: nextExpiry };
      })
    );
  };

  const handleArchive = (id: string) => {
    setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, archived: true } : m)));
    showToast("Moved to Archive");
  };

  const handleRestore = (id: string) => {
    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, archived: false, autoArchiveAt: null } : m))
    );
    showToast("Restored to Stream");
  };

  const handleDelete = (id: string) => {
    setMemories((prev) =>
      prev
        .filter((m) => m.id !== id)
        .map((m) =>
          m.relatedIds.includes(id)
            ? { ...m, relatedIds: m.relatedIds.filter((r) => r !== id) }
            : m
        )
    );
    showToast("Memory deleted");
  };

  const handleUpdateLayers = (updated: MemoryItem) => {
    setMemories((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    showToast("Layers updated");
  };

  const handleResetDemo = () => {
    setMemories(DEMO_MEMORIES);
    setSearchResult(null);
    setSearchQuery("");
    setCategoryFilter("all");
    setActiveView("stream");
    setSoonDismissed(false);
    showToast("Demo memories restored");
  };

  const handleShareApp = useCallback(async () => {
    const outcome = await shareRecallApp();
    if (outcome === "copied") showToast("Share link copied to clipboard");
    else if (outcome === "shared") showToast("Thanks for sharing Recall!");
    else if (outcome === "failed") showToast("Could not share link right now");
  }, [showToast]);

  const handleShareMemory = useCallback(
    async (item: MemoryItem) => {
      const outcome = await shareMemoryCard(item);
      if (outcome === "copied") showToast("Memory copied — ready to share");
      else if (outcome === "shared") showToast("Memory shared");
      else if (outcome === "failed") showToast("Could not share this memory");
    },
    [showToast]
  );

  const matchedSet = new Set(searchResult?.matchedIds || []);

  const cardRegion = useMemo(
    () => ({
      callingCode: countryPreset.callingCode,
      mapProvider,
      currency: currencyCode,
      intlLocale: countryPreset.intlLocale,
      labels: {
        call: t.call,
        openLink: t.openLink,
        openMaps: t.openMaps,
        saveIcs: t.saveIcs,
        askHeyo: t.askHeyo,
        copyNumber: t.copyNumber,
        copied: t.copied,
      },
    }),
    [countryPreset, mapProvider, currencyCode, t]
  );

  return (
    <div className="min-h-screen recall-aura bg-[#F6F7F9] dark:bg-[#0B0D11] text-[#111827] dark:text-[#F1F3F6] flex flex-col">
      <Header
        activeView={activeView}
        onChangeView={(view) => {
          setActiveView(view);
          if (view !== "stream") setSearchResult(null);
        }}
        soonCount={soonMemories.length}
        archiveCount={archivedMemories.length}
        onOpenHeyo={() => setHeyoOpen(true)}
        onShareApp={() => void handleShareApp()}
        onOpenSettings={() => setSettingsOpen(true)}
        labels={{
          stream: t.navStream,
          soon: t.navSoon,
          archive: t.navArchive,
          settings: t.settings,
        }}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 pt-6 sm:pt-8 pb-32 sm:pb-36 space-y-5 sm:space-y-6">
        {/* Warm time-aware greeting & region/currency/maps snapshot */}
        {activeView === "stream" && !searchResult && (
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2.5">
            <div>
              <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC] leading-tight">
                {getLocalizedGreeting(langCode)}
              </h1>
              <p className="text-sm text-[#5B6474] dark:text-[#94A3B8] mt-0.5">
                {t.tagline}
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-1.5">
              {/* Clickable Country / Language / Currency / Map selector shortcut */}
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC] transition-colors self-start sm:self-end"
                title="Change country, language, currency, or map provider"
              >
                <span aria-hidden="true">{countryPreset.flag}</span>
                <span className="font-medium">{countryPreset.code}</span>
                <span aria-hidden="true">·</span>
                <span>{langInfo.nativeName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{currencyCode}</span>
                <span aria-hidden="true">·</span>
                <span>{getMapProviderName(mapProvider)}</span>
              </button>

              {activeMemories.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5B6474] dark:text-[#94A3B8] tabular-nums">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("all")}
                    className="hover:text-[#111827] dark:hover:text-white transition-colors"
                  >
                    <span className="font-semibold text-[#111827] dark:text-white">
                      {activeMemories.length}
                    </span>{" "}
                    {t.saved}
                  </button>
                  {billsTotal > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => setCategoryFilter("Bill/Receipt")}
                        className="hover:text-[#047857] dark:hover:text-[#34D399] transition-colors"
                      >
                        <span className="font-semibold font-mono text-[#047857] dark:text-[#34D399]">
                          {formattedBillsTotal}
                        </span>{" "}
                        {t.inBills}
                      </button>
                    </>
                  )}
                  {soonMemories.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => setActiveView("soon")}
                        className="hover:text-[#B45309] dark:hover:text-[#FBBF24] transition-colors"
                      >
                        <span className="font-semibold text-[#B45309] dark:text-[#FBBF24]">
                          {soonMemories.length}
                        </span>{" "}
                        {t.comingUp}
                      </button>
                    </>
                  )}
                  {tempCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => setCategoryFilter("Password/Code")}
                        className="hover:text-[#6D28D9] dark:hover:text-[#C4B5FD] transition-colors"
                      >
                        <span className="font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                          {tempCount}
                        </span>{" "}
                        {t.temporary}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Search Bar + AI Direct Answer */}
        {activeView !== "archive" && (
          <SearchBar
            inputRef={searchInputRef}
            query={searchQuery}
            onChangeQuery={(val) => {
              setSearchQuery(val);
              if (!val.trim()) {
                setSearchResult(null);
                setSearchError(null);
              }
            }}
            onSubmitSearch={(override) => void handleSearch(override)}
            onClearSearch={() => {
              setSearchQuery("");
              setSearchResult(null);
              setSearchError(null);
            }}
            isSearching={isSearching}
            searchResult={searchResult}
            searchError={searchError}
            hasMemories={activeMemories.length > 0}
            labels={{
              placeholder: t.searchPlaceholder,
              directAnswer: t.directAnswer,
              tryLabel: t.tryLabel,
            }}
          />
        )}

        {/* Happening Soon Nudge Banner */}
        {activeView === "stream" && !soonDismissed && !searchResult && soonMemories.length > 0 && (
          <SoonBanner
            items={soonMemories}
            onJumpToMemory={handleJumpToMemory}
            onDismiss={() => setSoonDismissed(true)}
            onSeeAllSoon={() => setActiveView("soon")}
            labels={{
              happeningSoon: t.happeningSoon,
              addIcs: t.addIcs,
              seeAll: t.seeAll,
            }}
          />
        )}

        {/* Section Header + Colorful Category Filter Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-base font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
              {activeView === "archive"
                ? t.navArchive
                : activeView === "soon"
                  ? t.happeningSoon
                  : searchResult
                    ? t.results
                    : t.yourStream}
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#8E96A4]">
              {displayedMemories.length}
            </span>
          </div>

          {activeView === "stream" && (
            <div
              role="tablist"
              aria-label="Filter by category"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
            >
              {filterTabs.map((tab) => {
                const active = categoryFilter === tab.id;
                const activeStyle =
                  tab.id === "all"
                    ? "bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white"
                    : CATEGORY_THEMES[tab.id].activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all ${
                      active
                        ? `${activeStyle} shadow-xs`
                        : "text-[#5B6474] dark:text-[#8E96A4] hover:text-[#111827] dark:hover:text-white hover:bg-white/70 dark:hover:bg-[#191F2A]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Stream Card Grid */}
        {displayedMemories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] dark:border-[#262E3E] bg-white/70 dark:bg-[#12161D]/70 px-6 py-14 text-center space-y-2">
            <p className="text-base font-medium text-[#111827] dark:text-[#F3F4F6]">
              {activeView === "archive"
                ? "Nothing archived yet"
                : activeView === "soon"
                  ? "No upcoming dates right now"
                  : "No memories here yet"}
            </p>
            <p className="text-sm text-[#6B7280] dark:text-[#8E96A4]">
              {activeView === "archive"
                ? "Temporary items you auto-archive or tuck away appear here."
                : "Dump text, drop a screenshot or PDF, or record a voice note below."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-start">
            {displayedMemories.map((item) => {
              const relatedItems = item.relatedIds
                .map((rid) => memoryMap.get(rid))
                .filter((r): r is MemoryItem => Boolean(r));
              return (
                <MemoryCard
                  key={item.id}
                  item={item}
                  relatedItems={relatedItems}
                  isHighlighted={highlightedId === item.id}
                  isSearchMatch={matchedSet.has(item.id)}
                  region={cardRegion}
                  onTogglePin={handleTogglePin}
                  onToggleAutoArchive={handleToggleAutoArchive}
                  onArchive={handleArchive}
                  onRestore={handleRestore}
                  onDelete={handleDelete}
                  onEditLayers={(m) => setEditingItem(m)}
                  onShare={(m) => void handleShareMemory(m)}
                  onAskHeyo={handleAskHeyoAboutCard}
                  onJumpToMemory={handleJumpToMemory}
                  onOpenImage={(url, title) => setLightboxImage({ url, title })}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* Subtle Toast Confirmation */}
      {toastText && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 rounded-lg bg-[#111827] dark:bg-[#F3F4F6] text-white dark:text-[#0B0D11] px-3.5 py-2 text-xs font-medium shadow-lg pointer-events-none whitespace-nowrap"
        >
          {toastText}
        </div>
      )}

      {/* One-Box Universal Capture Bar */}
      <CaptureBar
        onCapture={handleCapture}
        isSubmitting={isCapturing}
        error={captureError}
        onDismissError={() => setCaptureError(null)}
        placeholder={t.capturePlaceholder}
      />

      {/* heyo Chatbot Drawer */}
      <HeyoDrawer
        isOpen={heyoOpen}
        onClose={() => setHeyoOpen(false)}
        messages={heyoMessages}
        memories={activeMemories}
        onSendMessage={handleSendHeyo}
        onClearChat={() => {
          setHeyoMessages([]);
          setHeyoError(null);
        }}
        onJumpToMemory={handleJumpToMemory}
        onSaveReplyToRecall={handleSaveHeyoReply}
        isSending={heyoSending}
        error={heyoError}
      />

      {/* Editable Layers Modal */}
      <LayerEditorModal
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onSave={handleUpdateLayers}
      />

      {/* Settings & Accessibility Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onChangeSettings={setSettings}
        onResetDemo={handleResetDemo}
        onExportBackup={() => exportMemoriesBackup(memories)}
        onClearArchive={() => {
          setMemories((prev) => prev.filter((m) => !m.archived));
          showToast("Archive cleared");
        }}
        onShareApp={() => void handleShareApp()}
        archiveCount={archivedMemories.length}
      />

      {/* Fullscreen Image Lightbox */}
      <LightboxModal image={lightboxImage} onClose={() => setLightboxImage(null)} />

      {/* Offline Status Banner */}
      <OfflineIndicator />
    </div>
  );
}

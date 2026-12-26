import { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type { GroundedSource, HeyoMessage, HeyoMode, MemoryItem } from "../types";
import { isSafeHttpUrl } from "../utils/actions";

interface HeyoDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  messages: HeyoMessage[];
  memories: MemoryItem[];
  onSendMessage: (
    text: string,
    mode: HeyoMode,
    coords?: { latitude: number; longitude: number }
  ) => Promise<void>;
  onClearChat: () => void;
  onJumpToMemory: (id: string) => void;
  onSaveReplyToRecall: (content: string, sources?: GroundedSource[]) => void;
  isSending: boolean;
  error: string | null;
}

const STARTERS_BY_MODE: Record<HeyoMode, string[]> = {
  memories: [
    "Add up all my bills",
    "Brief me on my Tokyo trip",
    "Who fixed my kitchen sink?",
  ],
  search: [
    "Best time of year to visit Tokyo",
    "SFO international terminal check-in tips",
    "Current weather in San Francisco",
  ],
  maps: [
    "Travel time from Shinjuku Station to Haneda Airport",
    "Great coffee shops near 418 Valencia St, SF",
    "Directions to Hotel Gracery Shinjuku",
  ],
};

export function HeyoDrawer({
  isOpen,
  onClose,
  messages,
  memories,
  onSendMessage,
  onClearChat,
  onJumpToMemory,
  onSaveReplyToRecall,
  isSending,
  error,
}: HeyoDrawerProps) {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<HeyoMode>("memories");
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | undefined>(
    undefined
  );
  const [geoStatus, setGeoStatus] = useState<"idle" | "locating" | "ready" | "denied">("idle");
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 120);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus("denied");
      return;
    }
    setGeoStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setGeoStatus("ready");
      },
      () => {
        setGeoStatus("denied");
      },
      { timeout: 8000 }
    );
  };

  const handleSubmit = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || isSending) return;
    setInput("");
    await onSendMessage(text, mode, mode === "maps" ? coords : undefined);
  };

  const memoryMap = new Map(memories.map((m) => [m.id, m]));

  const modes: Array<{ id: HeyoMode; label: string; icon: typeof Sparkles }> = [
    { id: "memories", label: "Memories", icon: Sparkles },
    { id: "search", label: "Web Search", icon: Globe },
    { id: "maps", label: "Maps", icon: MapPin },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B0D11]/40 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="heyo chatbot"
    >
      <div
        className="animate-recall-in w-full sm:max-w-md h-full flex flex-col bg-white dark:bg-[#11151C] border-l border-[#E5E7EB] dark:border-[#202632] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#F0F2F5] dark:border-[#1E2430] space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
                heyo
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                Works offline with zero API key — answers from your notes & quick links
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={onClearChat}
                  aria-label="Clear chat"
                  title="New chat"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#6B7280] hover:text-[#111827] dark:text-[#8E96A4] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1E2430]"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close heyo"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#6B7280] hover:text-[#111827] dark:text-[#8E96A4] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1E2430]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Grounding Mode Segmented Control */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F3F4F6] dark:bg-[#1A202B]">
            {modes.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center justify-center gap-1.5 h-8 px-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-white dark:bg-[#0B0D11] text-[#111827] dark:text-white shadow-xs"
                      : "text-[#5B6474] dark:text-[#8E96A4] hover:text-[#111827] dark:hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{m.label}</span>
                </button>
              );
            })}
          </div>

          {mode === "maps" && (
            <div className="flex items-center justify-between text-xs text-[#5B6474] dark:text-[#8E96A4]">
              <span>
                {geoStatus === "ready"
                  ? "Using your current location for travel estimates"
                  : geoStatus === "denied"
                    ? "Location blocked — using place names from your prompt"
                    : "Optional: share location for nearby travel times"}
              </span>
              {geoStatus !== "ready" && (
                <button
                  type="button"
                  onClick={requestLocation}
                  disabled={geoStatus === "locating"}
                  className="font-medium text-[#2563EB] dark:text-[#7AA2FB] hover:underline whitespace-nowrap shrink-0 ml-2"
                >
                  {geoStatus === "locating" ? "Locating…" : "Use location"}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {messages.length === 0 ? (
            <div className="pt-8 space-y-5">
              <div className="space-y-1.5">
                <p className="text-lg font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
                  Hey, what are you looking for?
                </p>
                <p className="text-sm text-[#5B6474] dark:text-[#8E96A4] leading-relaxed">
                  {mode === "memories"
                    ? "Ask me anything across your saved notes, receipts, codes, and contacts — instant and offline."
                    : mode === "search"
                      ? "I'll match saved notes and generate one-tap Google, DuckDuckGo, and Wikipedia links."
                      : "I'll match saved addresses and open directions right in your chosen map app."}
                </p>
              </div>
              <div className="space-y-2">
                {STARTERS_BY_MODE[mode].map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => void handleSubmit(starter)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#232A38] bg-[#F9FAFB] dark:bg-[#151A24] hover:border-[#2563EB] dark:hover:border-[#5B8DF9] text-sm text-[#111827] dark:text-[#E5E7EB] transition-colors"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              const cited = (msg.citedIds || [])
                .map((id) => memoryMap.get(id))
                .filter((m): m is MemoryItem => Boolean(m));
              const validSources = (msg.sources || []).filter((s) => isSafeHttpUrl(s.url));

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"} gap-1.5`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? "bg-[#111827] text-white dark:bg-[#F3F4F6] dark:text-[#0B0D11]"
                        : "bg-[#F3F4F6] dark:bg-[#191F2A] text-[#111827] dark:text-[#E5E7EB]"
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Cited memory links */}
                  {!isUser && cited.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B6474] dark:text-[#8E96A4] px-1">
                      <span>From:</span>
                      {cited.map((mem) => (
                        <button
                          key={mem.id}
                          type="button"
                          onClick={() => {
                            onJumpToMemory(mem.id);
                            onClose();
                          }}
                          className="font-medium text-[#2563EB] dark:text-[#7AA2FB] hover:underline underline-offset-4"
                        >
                          {mem.title}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Grounded Web & Google Maps Links */}
                  {!isUser && validSources.length > 0 && (
                    <div className="w-full max-w-[92%] space-y-1.5 px-1 pt-0.5">
                      <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#8E96A4]">
                        {msg.mode === "maps" ? "Map links" : "Search links"}
                      </div>
                      <div className="space-y-1.5">
                        {validSources.map((src, idx) => (
                          <div
                            key={`${src.url}-${idx}`}
                            className="rounded-lg border border-[#E5E7EB] dark:border-[#242B39] bg-white dark:bg-[#0E1218] px-3 py-2 text-xs"
                          >
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 font-medium text-[#2563EB] dark:text-[#7AA2FB] hover:underline"
                            >
                              {src.kind === "place" ? (
                                <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                              ) : (
                                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                              )}
                              <span className="truncate">{src.title || src.url}</span>
                            </a>
                            {src.reviewSnippets && src.reviewSnippets.length > 0 && (
                              <p className="text-[11px] text-[#5B6474] dark:text-[#9CA3AF] mt-1 line-clamp-2">
                                “{src.reviewSnippets[0]}”
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Save reply to Recall */}
                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => onSaveReplyToRecall(msg.content, validSources)}
                      className="inline-flex items-center gap-1 px-1 text-[11px] text-[#6B7280] dark:text-[#8E96A4] hover:text-[#111827] dark:hover:text-white transition-colors"
                    >
                      <BookmarkPlus className="w-3 h-3" aria-hidden="true" />
                      <span>Save to Recall</span>
                    </button>
                  )}
                </div>
              );
            })
          )}

          {isSending && (
            <div className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#8E96A4]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>
                {mode === "maps"
                  ? "heyo is checking Google Maps…"
                  : mode === "search"
                    ? "heyo is searching the web…"
                    : "heyo is thinking…"}
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1215] px-3.5 py-2.5 text-xs text-[#991B1B] dark:text-[#FCA5A5]"
            >
              {error}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit();
          }}
          className="px-4 py-3 border-t border-[#F0F2F5] dark:border-[#1E2430] pb-safe flex items-center gap-2 shrink-0 bg-white dark:bg-[#11151C]"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isSending}
            placeholder={
              mode === "maps"
                ? "Find a place or saved address…"
                : mode === "search"
                  ? "Search notes & open web links…"
                  : "Message heyo (offline)…"
            }
            aria-label="Message heyo"
            className="flex-1 h-11 px-3.5 rounded-xl border border-[#E2E6EC] dark:border-[#242B39] bg-[#F9FAFB] dark:bg-[#0D1117] text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#7C8594] dark:placeholder:text-[#6B7485] focus:outline-none focus:border-[#2563EB] dark:focus:border-[#5B8DF9]"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="Send message to heyo"
            className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#2563EB] dark:bg-[#5B8DF9] text-white dark:text-[#0B0D11] hover:bg-[#1D4ED8] dark:hover:bg-[#7AA2FB] disabled:opacity-35 shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}

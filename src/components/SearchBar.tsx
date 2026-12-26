import { type RefObject, useState } from "react";
import { ArrowRight, Check, Copy, Loader2, Search, X } from "lucide-react";
import type { SearchResult } from "../types";
import { copyToClipboard } from "../utils/actions";

interface SearchBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onChangeQuery: (value: string) => void;
  onSubmitSearch: (queryOverride?: string) => void;
  onClearSearch: () => void;
  isSearching: boolean;
  searchResult: SearchResult | null;
  searchError: string | null;
  hasMemories: boolean;
  labels?: {
    placeholder: string;
    directAnswer: string;
    tryLabel: string;
  };
}

const SAMPLE_QUERIES = [
  "how much was the electricity bill?",
  "Wi-Fi password",
  "that plumber number",
  "flight confirmation to Tokyo",
];

export function SearchBar({
  inputRef,
  query,
  onChangeQuery,
  onSubmitSearch,
  onClearSearch,
  isSearching,
  searchResult,
  searchError,
  hasMemories,
  labels,
}: SearchBarProps) {
  const [copiedHighlight, setCopiedHighlight] = useState(false);

  const handleCopy = async (value: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedHighlight(true);
      setTimeout(() => setCopiedHighlight(false), 1800);
    }
  };

  return (
    <section aria-label="Search saved memories" className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmitSearch();
        }}
        className="relative flex items-center"
      >
        <Search
          className="pointer-events-none absolute left-4 w-4 h-4 text-[#6B7280] dark:text-[#8E96A4]"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => onChangeQuery(e.target.value)}
          placeholder={
            labels?.placeholder ||
            "Ask anything — “Wi-Fi password”, “electricity bill”, “plumber number”"
          }
          aria-label="Search memories in plain English"
          className="w-full h-12 sm:h-[54px] pl-11 pr-24 rounded-2xl bg-white/95 dark:bg-[#12161D]/95 border border-[#DFE4EC] dark:border-[#242B3A] shadow-[0_6px_24px_-16px_rgba(37,99,235,0.25)] text-[15px] text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#7C8594] dark:placeholder:text-[#6B7485] focus:outline-none focus:border-[#4F46E5] dark:focus:border-[#818CF8] focus:ring-4 focus:ring-[#4F46E5]/10 dark:focus:ring-[#818CF8]/15 transition-all"
        />
        <div className="absolute right-2 flex items-center gap-1">
          {query && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#6B7280] hover:text-[#111827] dark:text-[#8E96A4] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1E232E] transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="submit"
            disabled={!query.trim() || isSearching}
            aria-label="Run search"
            className="inline-flex items-center justify-center h-9 min-w-[38px] px-3 rounded-xl bg-gradient-to-br from-[#2563EB] via-[#4F46E5] to-[#7C3AED] text-white hover:brightness-110 disabled:opacity-35 disabled:cursor-not-allowed transition-all text-xs font-medium whitespace-nowrap shrink-0"
          >
            {isSearching ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </form>

      {/* Subtle quick-try prompts before a search is run */}
      {!searchResult && !isSearching && !query && hasMemories && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 text-xs text-[#6B7280] dark:text-[#8E96A4]">
          <span className="shrink-0 font-medium text-[#4F46E5] dark:text-[#A5B4FC]">
            {labels?.tryLabel || "Try:"}
          </span>
          {SAMPLE_QUERIES.map((prompt, idx) => (
            <span key={prompt} className="inline-flex items-center gap-2 shrink-0">
              {idx > 0 && (
                <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
                  ·
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  onChangeQuery(prompt);
                  onSubmitSearch(prompt);
                }}
                className="hover:text-[#111827] dark:hover:text-[#F3F4F6] underline-offset-4 hover:underline whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] rounded"
              >
                {prompt}
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search error state */}
      {searchError && (
        <div
          role="alert"
          className="rounded-xl border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1215] px-4 py-3 text-sm text-[#991B1B] dark:text-[#FCA5A5]"
        >
          {searchError}
        </div>
      )}

      {/* Direct Answer Callout */}
      {searchResult && !searchError && (
        <div
          role="status"
          aria-live="polite"
          className="animate-recall-in rounded-2xl border border-[#C7D2FE] dark:border-[#312E81] bg-gradient-to-r from-[#EEF2FF] via-[#F5F3FF] to-[#EFF6FF] dark:from-[#161836] dark:via-[#1B1533] dark:to-[#101C2E] px-4 py-3.5 sm:px-5 sm:py-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#4F46E5] dark:text-[#A5B4FC] font-semibold">
                <span>{labels?.directAnswer || "Direct answer"}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#5B6474] dark:text-[#8E96A4] font-normal tabular-nums">
                  {searchResult.matchedIds.length}{" "}
                  {searchResult.matchedIds.length === 1 ? "match" : "matches"}
                </span>
              </div>
              <p className="text-[15px] sm:text-base font-medium text-[#111827] dark:text-[#F3F4F6] leading-snug">
                {searchResult.directAnswer}
              </p>
            </div>

            {searchResult.highlightValue && (
              <button
                type="button"
                onClick={() => handleCopy(searchResult.highlightValue)}
                className="inline-flex items-center gap-2 self-start sm:self-center h-9 px-3.5 rounded-lg bg-white dark:bg-[#1E2240] border border-[#C7D2FE] dark:border-[#3B3F7A] text-sm font-mono font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F8FAFC] dark:hover:bg-[#262B52] whitespace-nowrap shrink-0 tabular-nums transition-colors"
                aria-label={`Copy ${searchResult.highlightValue}`}
              >
                <span>{searchResult.highlightValue}</span>
                {copiedHighlight ? (
                  <Check className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#8E96A4]" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

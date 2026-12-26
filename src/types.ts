export type MemoryCategory =
  | "Bill/Receipt"
  | "Contact"
  | "Link"
  | "Password/Code"
  | "Idea"
  | "Event/Reminder";

export interface ExtractedDate {
  iso: string;
  label: string;
  isUpcoming?: boolean;
}

export interface ExtractedEntities {
  phones: string[];
  emails: string[];
  urls: string[];
  addresses: string[];
  amounts: string[];
  codes: string[];
  dates: ExtractedDate[];
}

export interface GroundedSource {
  title?: string;
  url: string;
  kind?: "web" | "place";
  reviewSnippets?: string[];
}

export interface CustomLayer {
  id: string;
  label: string;
  content: string;
  visible: boolean;
}

export interface MemoryLayerVisibility {
  summary: boolean;
  media: boolean;
  transcript: boolean;
  linkTldr: boolean;
  actions: boolean;
  related: boolean;
  sources: boolean;
}

export interface MemoryAttachment {
  kind: "image" | "pdf" | "audio" | "text" | "video";
  name: string;
  mimeType: string;
  url?: string;
  durationSec?: number;
}

export interface MemoryItem {
  id: string;
  title: string;
  summary: string;
  rawText: string;
  transcript?: string;
  category: MemoryCategory;
  createdAt: string; // ISO string
  entities: ExtractedEntities;
  linkTldr: string[];
  isTemporary: boolean;
  temporaryReason?: string;
  autoArchiveAt?: string | null; // ISO timestamp when auto-expiry triggers
  archived?: boolean;
  pinned?: boolean;
  relatedIds: string[];
  threadLabel?: string;
  attachment?: MemoryAttachment;
  highlightLabel?: string; // Primary scannable value (e.g., "$73.87" or "maple-harbor-84")
  layers?: MemoryLayerVisibility;
  customLayers?: CustomLayer[];
  sources?: GroundedSource[];
}

export interface SearchResult {
  query: string;
  directAnswer: string;
  highlightValue: string;
  matchedIds: string[];
  confidence: "high" | "medium" | "low";
}

export type HeyoMode = "memories" | "search" | "maps";

export interface HeyoMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: HeyoMode;
  citedIds?: string[];
  sources?: GroundedSource[];
  createdAt: string;
}

export interface AppSettings {
  theme: "light" | "dark";
  bigText: boolean;
  country: string; // ISO 2-letter code, e.g. "US", "IN", "JP"
  language: string; // LanguageCode
  currency: string; // CurrencyCode
  mapProvider: string; // MapProvider
}

export type ActiveView = "stream" | "soon" | "archive";

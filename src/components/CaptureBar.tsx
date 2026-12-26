import {
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowUp,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mic,
  Paperclip,
  Square,
  X,
} from "lucide-react";

export interface CapturePayload {
  text: string;
  transcript?: string;
  file?: {
    name: string;
    mimeType: string;
    data: string; // raw base64 (without data URL prefix)
    previewUrl?: string; // local preview URL for images
    kind: "image" | "pdf" | "audio" | "text";
    durationSec?: number;
  };
}

interface CaptureBarProps {
  onCapture: (payload: CapturePayload) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
  onDismissError: () => void;
  placeholder?: string;
}

const MAX_FILE_BYTES = 12 * 1024 * 1024;

function readFileAsBase64(file: File): Promise<{ base64: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      const base64 = commaIdx !== -1 ? result.slice(commaIdx + 1) : result;
      resolve({ base64, dataUrl: result });
    };
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read audio recording."));
    reader.readAsDataURL(blob);
  });
}

function getFileKind(mimeType: string): "image" | "pdf" | "audio" | "text" | null {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType === "application/pdf") return "pdf";
  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType === "text/plain" || mimeType === "text/markdown") return "text";
  return null;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function CaptureBar({
  onCapture,
  isSubmitting,
  error,
  onDismissError,
  placeholder,
}: CaptureBarProps) {
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState<CapturePayload["file"] | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDraggingWindow, setIsDraggingWindow] = useState(false);

  // Voice recording (MediaRecorder API + optional free browser SpeechRecognition)
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const cancelRecordingRef = useRef(false);
  const recordStartRef = useRef<number>(0);
  const transcriptRef = useRef<string>("");
  const recognitionRef = useRef<{ stop: () => void; abort: () => void } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragCounterRef = useRef(0);

  // Auto-focus on desktop load for sub-2-second capture
  useEffect(() => {
    const isDesktop = window.matchMedia?.("(min-width: 768px)").matches;
    if (isDesktop) {
      textareaRef.current?.focus();
    }
  }, []);

  // Auto-grow textarea height smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  // Global window drag-and-drop for screenshots & PDFs
  useEffect(() => {
    const onDragEnter = (e: globalThis.DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      dragCounterRef.current += 1;
      setIsDraggingWindow(true);
    };
    const onDragOver = (e: globalThis.DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
    };
    const onDragLeave = (e: globalThis.DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
      if (dragCounterRef.current === 0) {
        setIsDraggingWindow(false);
      }
    };
    const onDrop = (e: globalThis.DragEvent) => {
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      dragCounterRef.current = 0;
      setIsDraggingWindow(false);
      const file = e.dataTransfer.files[0];
      if (file) {
        void attachFile(file);
      }
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  // Cleanup active MediaRecorder stream and SpeechRecognition on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const attachFile = async (file: File) => {
    setLocalError(null);
    onDismissError();

    const kind = getFileKind(file.type || (file.name.endsWith(".pdf") ? "application/pdf" : ""));
    if (!kind) {
      setLocalError("Please attach an image, PDF document, audio file, or plain text file.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setLocalError("That file is larger than 12 MB. Please choose a smaller file.");
      return;
    }

    try {
      const { base64, dataUrl } = await readFileAsBase64(file);
      setAttachment({
        name: file.name || `pasted-${kind}`,
        mimeType: file.type || (kind === "pdf" ? "application/pdf" : "image/png"),
        data: base64,
        previewUrl: kind === "image" ? dataUrl : undefined,
        kind,
      });
      textareaRef.current?.focus();
    } catch {
      setLocalError("Could not read that file. Please try again.");
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.clipboardData?.items || []);
    const fileItem = items.find((item) => item.kind === "file");
    if (fileItem) {
      const file = fileItem.getAsFile();
      if (file) {
        e.preventDefault();
        void attachFile(file);
      }
    }
  };

  const handleSubmit = async () => {
    const trimmed = text.trim();
    if ((!trimmed && !attachment) || isSubmitting) return;
    setLocalError(null);
    const payload: CapturePayload = {
      text: trimmed,
      file: attachment ?? undefined,
    };
    setText("");
    setAttachment(null);
    await onCapture(payload);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const startRecording = async () => {
    setLocalError(null);
    onDismissError();

    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setLocalError("Voice recording isn't supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ];
      const supportedMime = preferredTypes.find((t) =>
        typeof MediaRecorder.isTypeSupported === "function"
          ? MediaRecorder.isTypeSupported(t)
          : false
      );

      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      cancelRecordingRef.current = false;
      recordStartRef.current = Date.now();
      transcriptRef.current = "";
      setLiveTranscript("");
      setRecordSeconds(0);

      // Start free browser SpeechRecognition in parallel if supported
      const w = window as unknown as {
        SpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: ((e: {
            results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>;
          }) => void) | null;
          onerror: (() => void) | null;
          start: () => void;
          stop: () => void;
          abort: () => void;
        };
        webkitSpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: ((e: {
            results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>;
          }) => void) | null;
          onerror: (() => void) | null;
          start: () => void;
          stop: () => void;
          abort: () => void;
        };
      };
      const SpeechCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (SpeechCtor) {
        try {
          const rec = new SpeechCtor();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = document.documentElement.lang || navigator.language || "en-US";
          rec.onresult = (event) => {
            let full = "";
            for (let i = 0; i < event.results.length; i += 1) {
              full += `${event.results[i][0]?.transcript || ""} `;
            }
            const clean = full.replace(/\s+/g, " ").trim();
            transcriptRef.current = clean;
            setLiveTranscript(clean);
          };
          rec.onerror = () => {
            // Audio recording continues safely even if browser speech service is unavailable
          };
          rec.start();
          recognitionRef.current = rec;
        } catch {
          recognitionRef.current = null;
        }
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        try {
          recognitionRef.current?.stop();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setIsRecording(false);
        const capturedTranscript = transcriptRef.current.trim();
        transcriptRef.current = "";
        setLiveTranscript("");

        if (cancelRecordingRef.current || chunksRef.current.length === 0) {
          chunksRef.current = [];
          return;
        }

        const durationSec = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));
        const rawMime = recorder.mimeType || supportedMime || "audio/webm";
        const cleanMime = rawMime.split(";")[0];
        const ext = cleanMime.includes("mp4") ? "m4a" : cleanMime.includes("ogg") ? "ogg" : "webm";
        const blob = new Blob(chunksRef.current, { type: cleanMime });
        chunksRef.current = [];

        if (blob.size < 400) {
          setLocalError("Recording was too short. Hold and speak for a second or two.");
          return;
        }

        try {
          const base64 = await blobToBase64(blob);
          const audioPreviewUrl =
            blob.size <= 2 * 1024 * 1024 ? `data:${cleanMime};base64,${base64}` : undefined;
          await onCapture({
            text: text.trim(),
            transcript: capturedTranscript || undefined,
            file: {
              name: `voice-note-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}.${ext}`,
              mimeType: cleanMime,
              data: base64,
              previewUrl: audioPreviewUrl,
              kind: "audio",
              durationSec,
            },
          });
          setText("");
        } catch {
          setLocalError("Could not process your voice recording. Please try again.");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setRecordSeconds(Math.floor((Date.now() - recordStartRef.current) / 1000));
      }, 500);
    } catch (err) {
      const denied = err instanceof DOMException && err.name === "NotAllowedError";
      setLocalError(
        denied
          ? "Microphone access was blocked. Allow mic permission in your browser to record voice notes."
          : "Could not start microphone recording."
      );
    }
  };

  const stopRecording = (cancel = false) => {
    cancelRecordingRef.current = cancel;
    try {
      if (cancel) recognitionRef.current?.abort();
      else recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const activeError = localError || error;
  const canSend = Boolean(text.trim() || attachment) && !isSubmitting;

  const handleDockDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  return (
    <>
      {/* Full-window PDF / Screenshot Drop Overlay */}
      {isDraggingWindow && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D11]/45 backdrop-blur-sm p-6 pointer-events-none"
        >
          <div className="w-full max-w-md rounded-3xl border-2 border-dashed border-[#5B8DF9] bg-white dark:bg-[#12161D] px-8 py-12 text-center shadow-2xl">
            <Paperclip className="w-8 h-8 mx-auto text-[#2563EB] dark:text-[#5B8DF9] mb-3" />
            <p className="text-lg font-semibold text-[#111827] dark:text-white">
              Drop to save in Recall
            </p>
            <p className="text-sm text-[#5B6474] dark:text-[#8E96A4] mt-1">
              Screenshots, receipts, PDFs, audio, or text files
            </p>
          </div>
        </div>
      )}

      {/* Floating Thumb-Friendly Bottom Capture Dock */}
      <div
        onDragOver={handleDockDragOver}
        className="fixed bottom-0 left-0 right-0 z-40 px-3 sm:px-6 pt-2 pb-safe pointer-events-none bg-gradient-to-t from-[#F6F7F9] via-[#F6F7F9]/92 to-transparent dark:from-[#0B0D11] dark:via-[#0B0D11]/92 dark:to-transparent"
      >
        <div className="mx-auto max-w-3xl pointer-events-auto space-y-2">
          {/* Error message */}
          {activeError && (
            <div
              role="alert"
              className="animate-recall-in flex items-center justify-between gap-3 rounded-xl border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2A1215] px-3.5 py-2 text-xs text-[#991B1B] dark:text-[#FCA5A5]"
            >
              <span>{activeError}</span>
              <button
                type="button"
                onClick={() => {
                  setLocalError(null);
                  onDismissError();
                }}
                aria-label="Dismiss error"
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Attached File Preview */}
          {attachment && !isRecording && (
            <div className="animate-recall-in inline-flex items-center gap-2.5 rounded-xl border border-[#E2E6EC] dark:border-[#242B38] bg-white dark:bg-[#141922] px-3 py-2 text-xs text-[#111827] dark:text-[#E5E7EB]">
              {attachment.kind === "image" && attachment.previewUrl ? (
                <img
                  src={attachment.previewUrl}
                  alt={attachment.name}
                  className="w-8 h-8 rounded-md object-cover shrink-0"
                />
              ) : attachment.kind === "pdf" ? (
                <FileText className="w-4 h-4 text-[#DC2626] dark:text-[#F87171] shrink-0" />
              ) : (
                <ImageIcon className="w-4 h-4 text-[#2563EB] dark:text-[#7AA2FB] shrink-0" />
              )}
              <span className="truncate max-w-[200px] sm:max-w-[300px] font-medium">
                {attachment.name}
              </span>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                aria-label="Remove attachment"
                className="p-1 rounded-md text-[#6B7280] hover:text-[#111827] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1F2633]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Universal Input Box */}
          <div className="rounded-2xl border border-[#DFE3EA] dark:border-[#252C3A] bg-white dark:bg-[#131821] shadow-[0_6px_28px_-12px_rgba(15,23,42,0.18)] dark:shadow-[0_10px_32px_-12px_rgba(0,0,0,0.65)] px-2 py-1.5 flex items-end gap-1.5">
            {isRecording ? (
              <div className="flex flex-1 items-center justify-between gap-3 h-11 px-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full bg-[#DC2626] animate-pulse shrink-0"
                  />
                  <span className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
                    {liveTranscript || "Listening…"}
                  </span>
                  <span className="font-mono text-sm tabular-nums text-[#6B7280] dark:text-[#9CA3AF] shrink-0">
                    {formatTimer(recordSeconds)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => stopRecording(true)}
                    className="h-9 px-3 rounded-xl text-xs font-medium text-[#5B6474] dark:text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2633] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => stopRecording(false)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#2563EB] dark:bg-[#5B8DF9] text-white dark:text-[#0B0D11] text-xs font-medium hover:bg-[#1D4ED8] dark:hover:bg-[#7AA2FB] transition-colors"
                    aria-label="Stop recording and save"
                  >
                    <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>Save note</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf,audio/*,.txt,.md"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      void attachFile(file);
                    }
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSubmitting}
                  aria-label="Upload image, screenshot, or PDF"
                  title="Upload screenshot or PDF"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-xl text-[#5B6474] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1E2430] disabled:opacity-40 shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                >
                  <Paperclip className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>

                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onPaste={handlePaste}
                  onKeyDown={handleKeyDown}
                  disabled={isSubmitting}
                  placeholder={
                    isSubmitting
                      ? "Structuring your memory…"
                      : placeholder || "Dump anything — note, link, password, or drop a file"
                  }
                  aria-label="Capture a new memory"
                  className="flex-1 resize-none bg-transparent py-2.5 px-1 text-[15px] leading-snug text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#7C8594] dark:placeholder:text-[#6B7485] focus:outline-none max-h-[140px]"
                />

                <button
                  type="button"
                  onClick={() => void startRecording()}
                  disabled={isSubmitting}
                  aria-label="Record voice note"
                  title="Record voice note"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-xl text-[#5B6474] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1E2430] disabled:opacity-40 shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                >
                  <Mic className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleSubmit()}
                  disabled={!canSend}
                  aria-label="Save memory"
                  title="Save (Enter)"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-[#2563EB] via-[#4F46E5] to-[#7C3AED] text-white hover:brightness-110 active:scale-[0.97] disabled:opacity-30 disabled:cursor-not-allowed shrink-0 shadow-sm shadow-[#4F46E5]/25 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#131821]"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-[18px] h-[18px] animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowUp className="w-[18px] h-[18px]" aria-hidden="true" />
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

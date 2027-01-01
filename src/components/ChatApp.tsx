"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Inbox,
  Menu,
  Mic,
  Paperclip,
  Plug,
  Search,
  Settings,
  SquarePen,
  Plus,
  RotateCcw,
  Send,
  Square,
  Trash2,
  X,
} from "lucide-react"; 
import { TraLogo } from "@/components/TraLogo";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { Attachment, ChatMessage, ChatSession, GEMINI_MODELS } from "@/types/chat";

const STORAGE_KEY = "tra_ai_sessions_v1";

function createNewSession(model: string = GEMINI_MODELS[0].id): ChatSession {
  const now = Date.now();
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${now}-${Math.random()}`,
    title: "New Chat",
    messages: [],
    model,
    updatedAt: now,
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1] || "";
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function fileToText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string) || "");
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

export function ChatApp() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [onboardingName, setOnboardingName] = useState("");
  // null = still checking, false = signed out (chatting is blocked server-side)
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [me, setMe] = useState<{ username: string; userCode: string | null } | null>(null);
  const [memoryFacts, setMemoryFacts] = useState<string[]>([]);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [hydrated, setHydrated] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const photosInputRef = useRef<HTMLInputElement | null>(null);
  const filesInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadLocal = (): ChatSession[] => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as ChatSession[];
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // ignore storage errors
      }
      return [];
    };

    const boot = async () => {
      // 1) Who is signed in? /api/chat requires a session, so this gates sending.
      let meId: string | null = null;
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          meId = data?.user?.userId || null;
          setSignedIn(Boolean(meId));
          if (meId) {
            setMe({
              username: String(data?.user?.username || ""),
              userCode: data?.user?.user_code || null,
            });
          }
        } else {
          setSignedIn(false);
        }
      } catch {
        setSignedIn(false);
      }

      if (cancelled) return;

      // 2) Load durable sessions from the server when signed in.
      let remote: ChatSession[] = [];
      if (meId) {
        try {
          const res = await fetch("/api/sessions");
          if (res.ok) {
            const data = await res.json();
            remote = (data.sessions || []).map((row: Record<string, unknown>) => ({
              id: String(row.id),
              title: String(row.title || "New Chat"),
              model: String(row.model || GEMINI_MODELS[0].id),
              messages: Array.isArray(row.messages) ? (row.messages as ChatMessage[]) : [],
              updatedAt: Number(row.updated_at) || Date.now(),
            }));
          }
        } catch {
          // offline: fall back to localStorage only
        }
      }

      if (cancelled) return;

      const local = loadLocal();
      const byId = new Map<string, ChatSession>();
      for (const s of [...local, ...remote]) {
        const prev = byId.get(s.id);
        if (!prev || (s.updatedAt || 0) > (prev.updatedAt || 0)) byId.set(s.id, s);
      }
      const merged = Array.from(byId.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

      // 3) Load saved memory facts (only the server copy is durable).
      if (meId) {
        try {
          const res = await fetch("/api/memory");
          if (res.ok) {
            const data = await res.json();
            const facts = (data.memories || [])
              .map((m: { fact?: string }) => m.fact || "")
              .filter(Boolean);
            if (!cancelled) setMemoryFacts(facts);
          }
        } catch {
          // ignore
        }
      }

      if (cancelled) return;

      if (!localStorage.getItem("dopie_profile")) {
        setNeedsOnboarding(true);
      }

      if (merged.length > 0) {
        if (merged[0].messages.length === 0) {
          setSessions(merged);
          setActiveId(merged[0].id);
        } else {
          const fresh = createNewSession();
          setSessions([fresh, ...merged]);
          setActiveId(fresh.id);
        }
      } else {
        const initial = createNewSession();
        setSessions([initial]);
        setActiveId(initial.id);
      }
      setHydrated(true);
    };

    boot();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      // localStorage keeps only text: strip base64 attachment payloads first so
      // the 5MB quota is not exhausted by one image.
      const slim = sessions.map((sess) => ({
        ...sess,
        messages: sess.messages.map((m) => ({
          ...m,
          attachments: m.attachments?.map((a) => ({
            id: a.id,
            name: a.name,
            mimeType: a.mimeType,
            data: "",
            previewUrl: undefined,
          })),
        })),
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
    } catch {
      // ignore quota errors
    }
  }, [sessions, hydrated]);

  const activeSession = sessions.find((s) => s.id === activeId) || sessions[0];

  // Durable copy: push the active session to Supabase (debounced).
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!hydrated || !signedIn || !activeSession) return;
    if (activeSession.messages.length === 0) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    const payload = {
      id: activeSession.id,
      title: activeSession.title,
      model: activeSession.model,
      messages: activeSession.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        createdAt: m.createdAt,
      })),
      updatedAt: activeSession.updatedAt,
    };
    syncTimerRef.current = setTimeout(() => {
      fetch("/api/sessions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => {});
    }, 1200);
  }, [activeSession, hydrated, signedIn]);


  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages.length, isStreaming]);

  const handleNewChat = () => {
    if (isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
    }
    const fresh = createNewSession(activeSession?.model || GEMINI_MODELS[0].id);
    setSessions((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setInput("");
    setAttachments([]);
    setSidebarOpen(false);
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (signedIn) {
      fetch(`/api/sessions?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
    }
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      if (filtered.length === 0) {
        const fresh = createNewSession();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (activeId === id) {
        setActiveId(filtered[0].id);
      }
      return filtered;
    });
  };

  const [attachError, setAttachError] = useState("");

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const newAttachments: Attachment[] = [];
    setAttachError("");
    // Images are sent inline as base64 inside the JSON body (hard limit 2MB
    // per request), so keep single files well under that.
    const MAX_FILE_BYTES = 1.2 * 1024 * 1024;

    for (const file of Array.from(files)) {
      if (file.size > MAX_FILE_BYTES) {
        setAttachError(`"${file.name}" is too large (max 1.2MB).`);
        continue;
      }
      const isImage = file.type.startsWith("image/");
      if (isImage) {
        const base64 = await fileToBase64(file);
        newAttachments.push({
          id: `${Date.now()}-${Math.random()}`,
          name: file.name,
          mimeType: file.type,
          data: base64,
          previewUrl: `data:${file.type};base64,${base64}`,
        });
      } else {
        const textContent = await fileToText(file);
        const base64 = btoa(unescape(encodeURIComponent(textContent.slice(0, 50000))));
        newAttachments.push({
          id: `${Date.now()}-${Math.random()}`,
          name: file.name,
          mimeType: file.type || "text/plain",
          data: base64,
        });
      }
    }

    setAttachments((prev) => [...prev, ...newAttachments]);
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const streamResponse = async (
    sessionId: string,
    historyMessages: ChatMessage[],
    model: string
  ) => {
    const assistantMsgId = `msg-${Date.now()}-ai`;
    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      createdAt: Date.now(),
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              messages: [...historyMessages, placeholderAssistant],
              updatedAt: Date.now(),
            }
          : s
      )
    );

    setIsStreaming(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: historyMessages.map((m, idx) => ({
            role: m.role,
            content: m.content,
            // Only the latest user turn carries files: resending old base64 on
            // every request is what pushed the payload past 2MB.
            attachments:
              idx === historyMessages.length - 1
                ? m.attachments?.map((a) => ({
                    name: a.name,
                    mimeType: a.mimeType,
                    data: a.data,
                  }))
                : undefined,
          })),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        if (res.status === 401) setSignedIn(false);
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Request failed (${res.status})`);
      }

      if (!res.body) {
        throw new Error("Empty response stream.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });

        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, content: accumulated } : m
                  ),
                }
              : s
          )
        );
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        // User stopped generation
      } else {
        const errMsg = err instanceof Error ? err.message : "Something went wrong.";
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content: `⚠️ ${errMsg}` }
                      : m
                  ),
                }
              : s
          )
        );
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleSend = async () => {
    if (!activeSession || isStreaming) return;
    if (signedIn === false) {
      setAttachError("Please sign in to chat.");
      return;
    }
    const trimmed = input.trim();
    if (/(ចាំថា|remember that|my name is|ខ្ញុំឈ្មោះ)/i.test(trimmed) && signedIn) {
      fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fact: trimmed }),
      })
        .then((res) => {
          if (res.ok) setMemoryFacts((prev) => [trimmed, ...prev].slice(0, 20));
        })
        .catch(() => {});
    }
    if (!trimmed && attachments.length === 0) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-user`,
      role: "user",
      content: trimmed,
      attachments: attachments.length > 0 ? [...attachments] : undefined,
      createdAt: Date.now(),
    };

    const nextMessages = [...activeSession.messages, userMsg];
    const nextTitle =
      activeSession.messages.length === 0
        ? (trimmed || attachments[0]?.name || "New Chat").slice(0, 36)
        : activeSession.title;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? { ...s, title: nextTitle, messages: nextMessages, updatedAt: Date.now() }
          : s
      )
    );

    setInput("");
    setAttachments([]);
    setAttachMenuOpen(false);

    await streamResponse(activeSession.id, nextMessages, activeSession.model);
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
  };

  const handleRegenerate = async () => {
    if (!activeSession || isStreaming || activeSession.messages.length === 0) return;
    const lastMsg = activeSession.messages[activeSession.messages.length - 1];
    const baseMessages =
      lastMsg.role === "assistant"
        ? activeSession.messages.slice(0, -1)
        : activeSession.messages;
    if (baseMessages.length === 0) return;
    await streamResponse(activeSession.id, baseMessages, activeSession.model);
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasContent = input.trim().length > 0 || attachments.length > 0;

  return (
    <div className="relative flex h-[100dvh] w-full overflow-hidden bg-white text-black">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[1px] transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Claude-style Minimalist Slide-out Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[85vw] max-w-[320px] flex-col justify-between border-r border-neutral-200 bg-white transition-transform duration-200 ease-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Section: DOPIE Logo & Brand */}
        <div className="flex items-center justify-between px-5 py-5">
          <Link
            href="/platform"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3"
          >
            <TraLogo size={32} />
            <span className="text-lg font-bold tracking-tight text-black">DOPIE</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-black"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Generous Whitespace (Recents removed; history preserved in storage) */}
        <div className="flex-1" />

        {/* Saved memory (only exists when signed in) */}
        {memoryFacts.length > 0 && (
          <div className="max-h-40 overflow-y-auto border-t border-neutral-100 px-4 py-3">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
              Memory
            </p>
            <ul className="space-y-1 text-xs text-neutral-600">
              {memoryFacts.slice(0, 6).map((fact, i) => (
                <li key={i} className="truncate">
                  {fact}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Fixed Bottom Navigation Area */}
        <div className="border-t border-neutral-100 px-4 py-4">
          <div className="flex items-center gap-2">
            <Link
              href="/settings"
              onClick={() => setSidebarOpen(false)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-neutral-100 text-black transition hover:bg-neutral-200"
              aria-label="Settings"
            >
              <Settings className="h-5 w-5" />
            </Link>

            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Search"
                aria-label="Search chats"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const q = e.currentTarget.value.trim().toLowerCase();
                    const found = sessions.find((s) => s.title.toLowerCase().includes(q));
                    if (found) {
                      setActiveId(found.id);
                      setSidebarOpen(false);
                    }
                  }
                }}
                className="h-11 w-full rounded-full bg-neutral-100 pl-9 pr-3 text-sm text-black placeholder-neutral-500 outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <button
              type="button"
              onClick={handleNewChat}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-neutral-100 text-black transition hover:bg-neutral-200"
              aria-label="New Chat"
            >
              <SquarePen className="h-5 w-5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main App Container (Mobile-first centered) */}
      <div className="relative mx-auto flex h-full w-full max-w-[480px] flex-col px-[22px] pt-[20px] pb-[24px]">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="grid h-[52px] w-[52px] place-items-center rounded-full border border-neutral-200 bg-neutral-100 text-black transition hover:bg-neutral-200"
            aria-label="Menu"
          >
            <Menu className="h-6 w-6" />
          </button>

          {activeSession && activeSession.messages.length > 0 && (
            <button
              type="button"
              onClick={handleNewChat}
              className="grid h-[36px] w-[36px] place-items-center rounded-full border border-neutral-200 bg-neutral-100 text-black transition hover:bg-neutral-200"
              aria-label="New Chat"
            >
              <Plus className="h-5 w-5" />
            </button>
          )}
        </div>

        {signedIn === false && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <span>Sign in to chat — replies need an account or an API key.</span>
            <Link
              href="/login"
              className="shrink-0 rounded-full bg-black px-3 py-1 text-[11px] font-semibold text-white"
            >
              Sign in
            </Link>
          </div>
        )}

        {signedIn === true && me?.username && (
          <div className="mb-2 flex items-center justify-end gap-2 text-[11px] text-neutral-400">
            <span className="font-mono">@{me.username}</span>
            {me.userCode && (
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 font-mono font-semibold text-neutral-600">
                {me.userCode}
              </span>
            )}
          </div>
        )}

        {/* Messages or Greeting */}
        {!activeSession || activeSession.messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
            <TraLogo size={48} className="mb-5 shadow-xs" />
            <h1
              className="text-3xl font-normal tracking-tight text-black sm:text-4xl md:text-5xl"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              Evening, how are things?
            </h1>
          </div>
        ) : (
          <div className="flex-1 space-y-5 overflow-y-auto py-5 pr-1">
            {activeSession.messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              const isLastAssistant =
                !isUser && idx === activeSession.messages.length - 1;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  {isUser ? (
                    <div className="max-w-[85%] rounded-3xl bg-neutral-100 px-4 py-3 text-[15px] leading-relaxed text-black">
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div
                          className={`mb-2 ${
                            msg.attachments.filter((a) => a.mimeType.startsWith("image/")).length > 1
                              ? "grid max-w-[340px] grid-cols-2 gap-1.5"
                              : "flex flex-wrap gap-2"
                          }`}
                        >
                          {msg.attachments.map((att) =>
                            att.mimeType.startsWith("image/") && att.previewUrl ? (
                              <button
                                key={att.id}
                                type="button"
                                onClick={() => {
                                  setLightbox({ url: att.previewUrl!, name: att.name });
                                  setLightboxZoom(1);
                                }}
                                className="overflow-hidden rounded-[12px] text-left focus:outline-none"
                              >
                                <img
                                  src={att.previewUrl}
                                  alt={att.name}
                                  className={
                                    msg.attachments!.filter((a) => a.mimeType.startsWith("image/")).length > 1
                                      ? "h-24 w-full rounded-[12px] object-cover"
                                      : "h-auto max-h-[200px] w-auto max-w-[340px] rounded-[12px] object-contain"
                                  }
                                />
                              </button>
                            ) : (
                              <div
                                key={att.id}
                                className="flex items-center gap-1.5 rounded-lg bg-neutral-200 px-2.5 py-1 text-xs text-black"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                <span className="max-w-[140px] truncate">{att.name}</span>
                              </div>
                            )
                          )}
                        </div>
                      )}
                      {msg.content && (
                        <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                      )}
                    </div>
                  ) : (
                    <div className="w-full space-y-2">
                      <div className="text-[15px] leading-relaxed text-neutral-900">
                        {msg.content ? (
                          <div className="">
                            <MarkdownRenderer content={msg.content} />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 py-2 text-sm text-neutral-500">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-black" />
                            <span>កំពុងគិត និងស្វែងរកព័ត៌មាន...</span>
                          </div>
                        )}
                      </div>

                      {msg.content && !isStreaming && (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-neutral-600 hover:bg-neutral-100 hover:text-black"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          {isLastAssistant && (
                            <button
                              type="button"
                              onClick={handleRegenerate}
                              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-neutral-600 hover:bg-neutral-100 hover:text-black"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Regenerate</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}

        {attachError && (
          <div className="mb-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {attachError}
          </div>
        )}

        {/* Attachment Previews */}
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="relative flex items-center gap-2 rounded-2xl border border-neutral-200 bg-neutral-100 p-1.5 pr-7 text-xs text-black"
              >
                {att.mimeType.startsWith("image/") && att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    className="h-9 w-9 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-200">
                    <FileText className="h-4 w-4" />
                  </div>
                )}
                <span className="max-w-[100px] truncate">{att.name}</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(att.id)}
                  className="absolute right-1.5 top-1.5 rounded-full p-0.5 text-neutral-600 hover:text-black"
                  aria-label="Remove attachment"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Floating Attachment Menu */}
        {attachMenuOpen && (
          <div className="absolute bottom-[90px] left-[22px] z-20 w-[276px] rounded-[30px] border border-neutral-200 bg-neutral-100 p-3 shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                cameraInputRef.current?.click();
              }}
              className="flex w-full items-center gap-3.5 rounded-2xl p-1.5 text-[17px] font-medium text-black hover:bg-neutral-200"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-neutral-200">
                <Camera className="h-6 w-6" />
              </span>
              Camera
            </button>
            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                photosInputRef.current?.click();
              }}
              className="flex w-full items-center gap-3.5 rounded-2xl p-1.5 text-[17px] font-medium text-black hover:bg-neutral-200"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-neutral-200">
                <ImageIcon className="h-6 w-6" />
              </span>
              Photos
            </button>
            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                filesInputRef.current?.click();
              }}
              className="flex w-full items-center gap-3.5 rounded-2xl p-1.5 text-[17px] font-medium text-black hover:bg-neutral-200"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-neutral-200">
                <Paperclip className="h-6 w-6" />
              </span>
              Files
            </button>
            <Link
              href="/mcp"
              onClick={() => setAttachMenuOpen(false)}
              className="flex w-full items-center gap-3.5 rounded-2xl p-1.5 text-[17px] font-medium text-black hover:bg-neutral-200"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-neutral-200">
                <Plug className="h-6 w-6" />
              </span>
              Connect MCP
            </Link>
            <Link
              href="/request"
              onClick={() => setAttachMenuOpen(false)}
              className="flex w-full items-center gap-3.5 rounded-2xl p-1.5 text-[17px] font-medium text-black hover:bg-neutral-200"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-neutral-200">
                <Inbox className="h-6 w-6" />
              </span>
              បំពេញពាក្យសុំ
            </Link>
          </div>
        )}

        {/* Dynamic DOPIE Mobile Composer */}
        <div
          className={`border border-neutral-200 bg-white shadow-sm transition-all ${
            attachments.length > 0 ? "rounded-[24px] px-3 py-2.5" : "rounded-[28px] px-2 py-1.5"
          }`}
        >
          {/* Attachment Previews Inside Composer (75x75, 14px radius, horizontal scroll) */}
          {attachments.length > 0 && (
            <div className="mb-2.5 flex gap-2 overflow-x-auto pb-1">
              {attachments.map((att) =>
                att.mimeType.startsWith("image/") && att.previewUrl ? (
                  <div key={att.id} className="relative h-[75px] w-[75px] shrink-0">
                    <img
                      src={att.previewUrl}
                      alt="Attachment"
                      className="h-[75px] w-[75px] rounded-[14px] border border-neutral-200 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                      }
                      className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-black text-white shadow-xs"
                      aria-label="Remove attachment"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <div
                    key={att.id}
                    className="relative flex h-[75px] w-[75px] shrink-0 items-center justify-center rounded-[14px] border border-neutral-200 bg-neutral-50"
                  >
                    <FileText className="h-6 w-6 text-neutral-600" />
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                      }
                      className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-black text-white shadow-xs"
                      aria-label="Remove attachment"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )
              )}
            </div>
          )}

          {attachments.length > 0 ? (
            <>
              <textarea
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 144)}px`;
                }}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything"
                aria-label="Message"
                className="khmer-prose max-h-36 w-full resize-none border-0 bg-transparent px-1 py-1 text-[15px] leading-relaxed text-black placeholder-neutral-400 outline-none"
              />
              <div className="mt-1.5 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setAttachMenuOpen((prev) => !prev)}
                  className="grid h-9 w-9 place-items-center rounded-full text-black transition hover:bg-neutral-100"
                  aria-label="Add attachment"
                >
                  <Plus className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-1.5">
                  {isStreaming ? (
                    <button
                      type="button"
                      onClick={handleStop}
                      className="grid h-9 w-9 place-items-center rounded-full bg-black text-white transition hover:bg-neutral-800"
                      aria-label="Stop generating"
                    >
                      <Square className="h-4 w-4 fill-current" />
                    </button>
                  ) : hasContent ? (
                    <button
                      type="button"
                      onClick={handleSend}
                      className="grid h-9 w-9 place-items-center rounded-full bg-black text-white transition hover:bg-neutral-800"
                      aria-label="Send message"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSend}
                      className="grid h-9 w-9 place-items-center rounded-full text-black transition hover:bg-neutral-100"
                      aria-label="Voice input"
                    >
                      <Mic className="h-5 w-5" />
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAttachMenuOpen((prev) => !prev)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-black transition hover:bg-neutral-100"
                aria-label="Add attachment"
              >
                <Plus className="h-5 w-5" />
              </button>
              <textarea
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 144)}px`;
                }}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything"
                aria-label="Message"
                className="khmer-prose max-h-36 min-w-0 flex-1 resize-none border-0 bg-transparent px-1 py-1.5 text-[15px] leading-snug text-black placeholder-neutral-400 outline-none"
              />
              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black text-white transition hover:bg-neutral-800"
                  aria-label="Stop generating"
                >
                  <Square className="h-4 w-4 fill-current" />
                </button>
              ) : hasContent ? (
                <button
                  type="button"
                  onClick={handleSend}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black text-white transition hover:bg-neutral-800"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSend}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-black transition hover:bg-neutral-100"
                  aria-label="Voice input"
                >
                  <Mic className="h-5 w-5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Hidden File Inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={photosInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={filesInputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="mb-4 flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-white backdrop-blur-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxZoom((z) => Math.max(0.5, z - 0.25))}
              className="rounded-full px-2.5 py-1 text-sm font-bold hover:bg-white/20"
              aria-label="Zoom out"
            >
              -
            </button>
            <span className="min-w-[44px] text-center text-xs font-medium">
              {Math.round(lightboxZoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setLightboxZoom((z) => Math.min(3, z + 0.25))}
              className="rounded-full px-2.5 py-1 text-sm font-bold hover:bg-white/20"
              aria-label="Zoom in"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="ml-1 rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold hover:bg-white/30"
              aria-label="Close viewer"
            >
              Close
            </button>
          </div>
          <div
            className="max-h-[80vh] max-w-[92vw] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightbox.url}
              alt={lightbox.name}
              style={{ transform: `scale(${lightboxZoom})`, transformOrigin: "center" }}
              className="max-h-[78vh] w-auto rounded-xl object-contain transition-transform duration-150"
            />
          </div>
        </div>
      )}
    </div>
  );
}

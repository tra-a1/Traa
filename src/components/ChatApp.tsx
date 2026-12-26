"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Menu,
  MessageSquare,
  Paperclip,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { TraLogo } from "./TraLogo";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { Attachment, ChatMessage, ChatSession, GEMINI_MODELS } from "@/types/chat";

const STORAGE_KEY = "tra_ai_sessions_v1";

function createNewSession(model: string = GEMINI_MODELS[0].id): ChatSession {
  return {
    id: crypto.randomUUID(),
    title: "New Chat",
    model,
    messages: [],
    updatedAt: Date.now(),
  };
}

export function ChatApp() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  // Load sessions from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatSession[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);
          setActiveId(parsed[0].id);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    const fresh = createNewSession();
    setSessions([fresh]);
    setActiveId(fresh.id);
  }, []);

  // Persist sessions
  useEffect(() => {
    if (sessions.length === 0) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // ignore quota errors
    }
  }, [sessions]);

  const activeSession =
    sessions.find((s) => s.id === activeId) || sessions[0] || null;

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages.length, isStreaming]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const handleNewChat = () => {
    if (isStreaming) handleStop();
    const fresh = createNewSession(activeSession?.model || GEMINI_MODELS[0].id);
    setSessions((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setInput("");
    setAttachments([]);
    setErrorMsg(null);
    setSidebarOpen(false);
  };

  const handleSelectSession = (id: string) => {
    if (isStreaming) handleStop();
    setActiveId(id);
    setErrorMsg(null);
    setSidebarOpen(false);
  };

  const handleDeleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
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

  const handleModelChange = (modelId: string) => {
    if (!activeSession) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSession.id ? { ...s, model: modelId } : s))
    );
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const next: Attachment[] = [];
    for (const file of Array.from(files)) {
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = typeof reader.result === "string" ? reader.result : "";
          const idx = result.indexOf(",");
          resolve(idx >= 0 ? result.slice(idx + 1) : result);
        };
        reader.readAsDataURL(file);
      });
      next.push({
        id: crypto.randomUUID(),
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        data: base64,
        previewUrl: file.type.startsWith("image/")
          ? URL.createObjectURL(file)
          : undefined,
      });
    }
    setAttachments((prev) => [...prev, ...next]);
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const streamResponse = async (
    sessionId: string,
    historyForApi: ChatMessage[],
    assistantMsgId: string,
    model: string
  ) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          messages: historyForApi.map((m) => ({
            role: m.role,
            content: m.content,
            attachments: m.attachments?.map((a) => ({
              name: a.name,
              mimeType: a.mimeType,
              data: a.data,
            })),
          })),
        }),
      });

      if (!res.ok) {
        let errText = `Error ${res.status}`;
        try {
          const errJson = await res.json();
          if (errJson?.error) errText = errJson.error;
        } catch {
          // ignore
        }
        throw new Error(errText);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response stream.");

      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        const snapshot = accumulated;
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  updatedAt: Date.now(),
                  messages: s.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, content: snapshot } : m
                  ),
                }
              : s
          )
        );
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        const msg = err instanceof Error ? err.message : "Failed to generate response.";
        setErrorMsg(msg);
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === assistantMsgId && !m.content
                      ? { ...m, content: `⚠️ ${msg}` }
                      : m
                  ),
                }
              : s
          )
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleSend = async (overrideText?: string) => {
    if (!activeSession || isStreaming) return;
    const text = (overrideText ?? input).trim();
    if (!text && attachments.length === 0) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      attachments: attachments.length > 0 ? [...attachments] : undefined,
      createdAt: Date.now(),
    };

    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      createdAt: Date.now(),
    };

    const updatedHistory = [...activeSession.messages, userMsg];
    const newTitle =
      activeSession.messages.length === 0
        ? (text || attachments[0]?.name || "New Chat").slice(0, 42)
        : activeSession.title;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? {
              ...s,
              title: newTitle,
              updatedAt: Date.now(),
              messages: [...updatedHistory, assistantMsg],
            }
          : s
      )
    );

    if (!overrideText) setInput("");
    setAttachments([]);

    await streamResponse(
      activeSession.id,
      updatedHistory,
      assistantMsg.id,
      activeSession.model
    );
  };

  const handleRegenerate = async () => {
    if (!activeSession || isStreaming || activeSession.messages.length === 0) return;
    const msgs = [...activeSession.messages];
    if (msgs[msgs.length - 1].role === "assistant") {
      msgs.pop();
    }
    if (msgs.length === 0) return;

    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      createdAt: Date.now(),
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? { ...s, messages: [...msgs, assistantMsg], updatedAt: Date.now() }
          : s
      )
    );

    await streamResponse(activeSession.id, msgs, assistantMsg.id, activeSession.model);
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestions = [
    "សរសេរកូដ React និង Tailwind CSS",
    "Explain quantum computing simply",
    "ជួយដោះស្រាយលំហាត់គណិតវិទ្យា",
    "Summarize & translate text to Khmer",
  ];

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white text-black">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-[1px] md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-neutral-200 bg-neutral-50 transition-transform duration-200 md:static md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <TraLogo size={32} />
            <span className="text-base font-bold tracking-tight text-black">TRA AI</span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-200/70 md:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-medium text-black shadow-xs hover:bg-neutral-100 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>New Chat</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2.5 pb-4">
          <div className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            History
          </div>
          <div className="space-y-1">
            {sessions.map((s) => {
              const active = s.id === activeSession?.id;
              return (
                <div
                  key={s.id}
                  onClick={() => handleSelectSession(s.id)}
                  className={`group flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors ${
                    active
                      ? "bg-black text-white"
                      : "text-neutral-700 hover:bg-neutral-200/70"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <MessageSquare className="h-4 w-4 shrink-0 opacity-70" />
                    <span className="truncate">{s.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSession(e, s.id)}
                    className={`ml-2 rounded-md p-1 opacity-70 transition-opacity hover:opacity-100 md:opacity-0 md:group-hover:opacity-100 ${
                      active ? "hover:bg-white/20" : "hover:bg-neutral-300/70"
                    }`}
                    aria-label="Delete chat"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        {/* Top Header */}
        <header className="flex items-center justify-between border-b border-neutral-200 px-3.5 py-2.5 md:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-neutral-700 hover:bg-neutral-100 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 md:hidden">
              <TraLogo size={28} />
              <span className="text-sm font-bold text-black">TRA AI</span>
            </div>
            <select
              value={activeSession?.model || GEMINI_MODELS[0].id}
              onChange={(e) => handleModelChange(e.target.value)}
              aria-label="Select model"
              className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs font-medium text-black outline-none hover:border-neutral-400 focus:border-black"
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-black hover:bg-neutral-100 md:hidden"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        </header>

        {/* Messages */}
        <main className="flex-1 overflow-y-auto px-3.5 py-6 md:px-6">
          <div className="mx-auto max-w-3xl">
            {!activeSession || activeSession.messages.length === 0 ? (
              <div className="flex min-h-[58vh] flex-col items-center justify-center text-center">
                <TraLogo size={64} className="mb-5" />
                <h1 className="text-2xl font-bold tracking-tight text-black md:text-3xl">
                  TRA AI
                </h1>
                <p className="mt-2 max-w-md text-sm text-neutral-500">
                  សួស្តី! ខ្ញុំជា TRA AI — ជំនួយការឆ្លាតវៃសម្រាប់ភាសាខ្មែរ និងអង់គ្លេស។
                </p>

                <div className="mt-7 grid w-full max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleSend(s)}
                      className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-left text-sm text-neutral-800 hover:border-black hover:bg-neutral-50 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {activeSession.messages.map((msg, idx) => {
                  const isUser = msg.role === "user";
                  const isLastAssistant =
                    !isUser && idx === activeSession.messages.length - 1;

                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      {!isUser && <TraLogo size={32} className="mt-0.5" />}

                      <div
                        className={`max-w-[88%] sm:max-w-[82%] ${
                          isUser
                            ? "rounded-2xl bg-black px-4 py-3 text-white"
                            : "min-w-0 flex-1 pt-0.5"
                        }`}
                      >
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="mb-2 flex flex-wrap gap-2">
                            {msg.attachments.map((att) =>
                              att.previewUrl ? (
                                <img
                                  key={att.id}
                                  src={att.previewUrl}
                                  alt={att.name}
                                  className="max-h-48 rounded-xl border border-neutral-200 object-cover"
                                />
                              ) : (
                                <div
                                  key={att.id}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-neutral-100 px-2.5 py-1 text-xs text-black"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                  <span className="max-w-[160px] truncate">{att.name}</span>
                                </div>
                              )
                            )}
                          </div>
                        )}

                        {isUser ? (
                          <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                            {msg.content}
                          </p>
                        ) : msg.content ? (
                          <MarkdownRenderer content={msg.content} />
                        ) : (
                          <div className="flex items-center gap-1.5 py-2">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-black" />
                            <span className="h-2 w-2 animate-pulse rounded-full bg-neutral-400 [animation-delay:150ms]" />
                            <span className="h-2 w-2 animate-pulse rounded-full bg-neutral-300 [animation-delay:300ms]" />
                          </div>
                        )}

                        {!isUser && msg.content && !isStreaming && (
                          <div className="mt-2 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-neutral-500 hover:bg-neutral-100 hover:text-black transition-colors"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-black" />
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
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-neutral-500 hover:bg-neutral-100 hover:text-black transition-colors"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Regenerate</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
            )}
          </div>
        </main>

        {/* Error Banner */}
        {errorMsg && (
          <div className="mx-auto mb-2 max-w-3xl px-4">
            <div className="flex items-center justify-between rounded-xl border border-neutral-300 bg-neutral-100 px-3.5 py-2 text-xs text-black">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="ml-2 text-neutral-500 hover:text-black"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Composer */}
        <footer className="border-t border-neutral-200 bg-white px-3.5 py-3 md:px-6">
          <div className="mx-auto max-w-3xl">
            {attachments.length > 0 && (
              <div className="mb-2.5 flex flex-wrap gap-2">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="relative inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-1.5 pr-7 text-xs"
                  >
                    {att.previewUrl ? (
                      <img
                        src={att.previewUrl}
                        alt={att.name}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                    ) : (
                      <FileText className="h-5 w-5 text-neutral-600" />
                    )}
                    <span className="max-w-[140px] truncate text-neutral-800">
                      {att.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeAttachment(att.id)}
                      className="absolute right-1.5 top-1.5 rounded-full bg-black p-0.5 text-white"
                      aria-label="Remove attachment"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-end gap-2 rounded-2xl border border-neutral-300 bg-white px-2.5 py-2 shadow-xs focus-within:border-black">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = "";
                }}
              />
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = "";
                }}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl p-2 text-neutral-600 hover:bg-neutral-100 hover:text-black transition-colors"
                aria-label="Upload file"
                title="Upload file"
              >
                <Paperclip className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="rounded-xl p-2 text-neutral-600 hover:bg-neutral-100 hover:text-black transition-colors"
                aria-label="Upload image"
                title="Upload image"
              >
                <ImageIcon className="h-5 w-5" />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message TRA AI..."
                className="max-h-40 flex-1 resize-none bg-transparent py-2 text-[15px] text-black placeholder:text-neutral-400 focus:outline-none"
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black text-white hover:bg-neutral-800 transition-colors"
                  aria-label="Stop generating"
                  title="Stop generating"
                >
                  <Square className="h-4 w-4 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={!input.trim() && attachments.length === 0}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black text-white transition-colors hover:bg-neutral-800 disabled:bg-neutral-200 disabled:text-neutral-400"
                  aria-label="Send message"
                  title="Send"
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

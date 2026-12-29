"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";

export default function PlaygroundPage() {
  const [method, setMethod] = useState("GET");
  const [endpoint, setEndpoint] = useState("/api/v1/ping");
  const [apiKey, setApiKey] = useState("");
  const [headersText, setHeadersText] = useState('{\n  "Content-Type": "application/json"\n}');
  const [bodyText, setBodyText] = useState('{\n  "message": "Hello TRA API Studio"\n}');
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [responseText, setResponseText] = useState("");
  const [loading, setLoading] = useState(false);

  async function runRequest(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResponseText("");
    setStatusCode(null);

    try {
      let parsedHeaders: Record<string, string> = {};
      try {
        parsedHeaders = JSON.parse(headersText || "{}");
      } catch {
        parsedHeaders = {};
      }
      if (apiKey.trim()) {
        parsedHeaders["Authorization"] = `Bearer ${apiKey.trim()}`;
      }

      const res = await fetch(endpoint, {
        method,
        headers: parsedHeaders,
        body: method !== "GET" ? bodyText : undefined,
      });

      setStatusCode(res.status);
      const text = await res.text();
      try {
        setResponseText(JSON.stringify(JSON.parse(text), null, 2));
      } catch {
        setResponseText(text);
      }
    } catch (err) {
      setResponseText(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="border-b border-neutral-200 px-4 py-3.5 md:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D97757] text-sm font-bold text-white">
              T
            </span>
            <span className="text-base font-bold">API Playground</span>
          </div>
          <nav className="flex items-center gap-4 text-sm font-medium text-neutral-600">
            <Link href="/" className="rounded-lg bg-black px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800">Back to DOPIE</Link>
            <Link href="/apikey/dashboard" className="hover:text-black">Dashboard</Link>
            <Link href="/apikey/docs" className="hover:text-black">Docs</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 md:px-8">
        <form onSubmit={runRequest} className="space-y-4 rounded-2xl border border-neutral-200 p-5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm font-semibold outline-none focus:border-[#D97757]"
            >
              <option>GET</option>
              <option>POST</option>
              <option>PUT</option>
              <option>DELETE</option>
            </select>
            <input
              type="text"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              className="flex-1 rounded-xl border border-neutral-200 px-3 py-2 font-mono text-sm outline-none focus:border-[#D97757]"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#D97757] px-5 py-2 text-sm font-semibold text-white hover:bg-[#c56647] disabled:opacity-60"
            >
              <Play className="h-4 w-4" />
              <span>{loading ? "Sending..." : "Send"}</span>
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-600">
              Bearer API Key (tra_live_...)
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste your TRA API key"
              className="w-full rounded-xl border border-neutral-200 px-3 py-2 font-mono text-xs outline-none focus:border-[#D97757]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">Headers (JSON)</label>
              <textarea
                rows={4}
                value={headersText}
                onChange={(e) => setHeadersText(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 p-3 font-mono text-xs outline-none focus:border-[#D97757]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">JSON Body</label>
              <textarea
                rows={4}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 p-3 font-mono text-xs outline-none focus:border-[#D97757]"
              />
            </div>
          </div>
        </form>

        <section className="rounded-2xl border border-neutral-200 p-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold">Response</h2>
            {statusCode !== null && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  statusCode < 400 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                }`}
              >
                Status: {statusCode}
              </span>
            )}
          </div>
          <pre className="min-h-[140px] overflow-x-auto rounded-xl bg-neutral-50 p-4 font-mono text-xs text-neutral-800">
            {responseText || "Click Send to test the endpoint."}
          </pre>
        </section>
      </main>
    </div>
  );
}

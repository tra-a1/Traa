"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Search, Shield } from "lucide-react";
import { TraLogo } from "@/components/TraLogo";
import apisData from "@/data/public-apis.json";

interface PublicApi {
  name: string;
  url: string;
  desc: string;
  auth: string;
  https: string;
  cors: string;
  category: string;
}

const ALL_APIS = apisData as PublicApi[];

export default function PublicApisPage() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = useMemo(() => {
    const set = new Set(ALL_APIS.map((a) => a.category));
    return ["All", ...Array.from(set).sort()];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_APIS.filter((a) => {
      if (selectedCategory !== "All" && a.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.desc.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory]);

  const visible = filtered.slice(0, 80);

  return (
    <div className="min-h-screen bg-white text-black">
      <header className="border-b border-neutral-200 px-4 py-3.5 md:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-3">
            <TraLogo size={32} />
            <div>
              <h1 className="text-base font-bold tracking-tight">Dopie Public APIs</h1>
              <p className="text-xs text-neutral-500">
                {ALL_APIS.length.toLocaleString()} Free APIs (រួមទាំង Security)
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Chat</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 md:px-8">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 2,985 APIs (e.g. Security, Weather, Crypto)..."
              className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-black focus:bg-white"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
            className="rounded-2xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-black focus:bg-white"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-neutral-500">
          <span>
            Showing {visible.length} of {filtered.length.toLocaleString()} APIs
          </span>
          <button
            type="button"
            onClick={() => setSelectedCategory("Security")}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 font-medium text-black hover:bg-neutral-100"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Security APIs</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((api, idx) => (
            <a
              key={`${api.name}-${idx}`}
              href={api.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-2xl border border-neutral-200 p-4 transition hover:border-black"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-bold">{api.name}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-neutral-400 group-hover:text-black" />
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-neutral-600">{api.desc}</p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-neutral-500">
                <span className="rounded-md bg-neutral-100 px-2 py-0.5 font-medium text-black">
                  {api.category}
                </span>
                <span>Auth: {api.auth || "No"}</span>
                <span>HTTPS: {api.https}</span>
              </div>
            </a>
          ))}
        </div>
      </main>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Cpu,
  Database,
  FileText,
  Globe,
  HardDrive,
  Info,
  Key,
  Lock,
  Mic,
  Plug,
  Shield,
  Sliders,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { TraLogo } from "@/components/TraLogo";

interface DopieSettings {
  personality: string;
  responseLanguage: string;
  theme: "light" | "dark" | "system";
  accentColor: string;
  fontSize: "small" | "medium" | "large";
  defaultModel: string;
  notifications: boolean;
  voiceEnabled: boolean;
}

const DEFAULT_SETTINGS: DopieSettings = {
  personality: "Balanced",
  responseLanguage: "Auto (Khmer / English)",
  theme: "light",
  accentColor: "#000000",
  fontSize: "medium",
  defaultModel: "gemini-3.5-flash-lite",
  notifications: true,
  voiceEnabled: true,
};

type SectionId =
  | "menu"
  | "account"
  | "switch"
  | "upgrade"
  | "customize"
  | "general"
  | "usage"
  | "notifications"
  | "voice"
  | "safety"
  | "security"
  | "storage"
  | "privacy"
  | "history"
  | "about";

export default function SettingsPage() {
  const [authUser, setAuthUser] = useState<{ name: string; email: string } | null>(null);
  const [geminiKey, setGeminiKey] = useState("");
  const [geminiConnected, setGeminiConnected] = useState(false);
  const [geminiMsg, setGeminiMsg] = useState("");
  useEffect(() => {
    fetch("/api/gemini-connect").then((r) => r.json()).then((d) => { if (d?.connected) setGeminiConnected(true); }).catch(() => {});
    fetch("/api/auth/me").then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (d?.user?.email) setAuthUser(d.user);
    }).catch(() => {});
  }, []);
const [section, setSection] = useState<SectionId>("menu");
  const [profileName, setProfileName] = useState("Guest");
  const [editName, setEditName] = useState("");
  const [settings, setSettings] = useState<DopieSettings>(DEFAULT_SETTINGS);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    try {
      const p = localStorage.getItem("dopie_profile");
      if (p) {
        const parsed = JSON.parse(p);
        if (parsed?.name) {
          setProfileName(parsed.name);
          setEditName(parsed.name);
        }
      }
      const s = localStorage.getItem("dopie_settings");
      if (s) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(s) });
      }
    } catch {
      // ignore
    }
  }, []);

  function saveSettings(next: DopieSettings) {
    setSettings(next);
    localStorage.setItem("dopie_settings", JSON.stringify(next));
    setSavedMsg("Saved");
    setTimeout(() => setSavedMsg(""), 1500);
  }

  function saveProfileName(e: React.FormEvent) {
    e.preventDefault();
    if (!editName.trim()) return;
    const trimmed = editName.trim();
    setProfileName(trimmed);
    localStorage.setItem(
      "dopie_profile",
      JSON.stringify({ name: trimmed, updatedAt: new Date().toISOString() })
    );
    setSavedMsg("Display name updated");
    setTimeout(() => setSavedMsg(""), 1500);
  }

  const initials = profileName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const menuGroups: Array<{
    title: string;
    items: Array<{
      id: string;
      label: string;
      sub?: string;
      icon: React.ReactNode;
      href?: string;
    }>;
  }> = [
    {
      title: "Account",
      items: [
        { id: "account", label: "Account", sub: profileName, icon: <User className="h-4 w-4" /> },
        { id: "switch", label: "Switch account", icon: <Users className="h-4 w-4" /> },
        { id: "upgrade", label: "Upgrade DOPIE", sub: "Free Tier", icon: <Sparkles className="h-4 w-4" /> },
      ],
    },
    {
      title: "Preferences",
      items: [
        { id: "customize", label: "Customize DOPIE", icon: <Sliders className="h-4 w-4" /> },
        { id: "general", label: "General", icon: <Globe className="h-4 w-4" /> },
        { id: "usage", label: "Usage and limits", icon: <Cpu className="h-4 w-4" /> },
        { id: "notifications", label: "Notifications", icon: <Bell className="h-4 w-4" /> },
        { id: "voice", label: "Voice", icon: <Mic className="h-4 w-4" /> },
      ],
    },
    {
      title: "Connections & Developer",
      items: [
        { id: "mcp", label: "MCP Connections", icon: <Plug className="h-4 w-4" />, href: "/mcp" },
        { id: "apikeys", label: "API Keys", icon: <Key className="h-4 w-4" />, href: "/apikey" },
      ],
    },
    {
      title: "Privacy & Security",
      items: [
        { id: "safety", label: "Safety and wellbeing", icon: <Shield className="h-4 w-4" /> },
        { id: "security", label: "Security and login", icon: <Lock className="h-4 w-4" /> },
        { id: "storage", label: "Storage", icon: <HardDrive className="h-4 w-4" /> },
        { id: "privacy", label: "Privacy center", icon: <FileText className="h-4 w-4" /> },
        { id: "history", label: "History and data", icon: <Database className="h-4 w-4" /> },
        { id: "about", label: "About DOPIE", sub: "v1.0.0", icon: <Info className="h-4 w-4" /> },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-white text-black">
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white px-4 py-3.5 md:px-8">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div className="flex items-center gap-3">
            {section === "menu" ? (
              <Link
                href="/"
                className="grid h-9 w-9 place-items-center rounded-full hover:bg-neutral-100"
                aria-label="Back to DOPIE"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setSection("menu")}
                className="grid h-9 w-9 place-items-center rounded-full hover:bg-neutral-100"
                aria-label="Back to Settings"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <h1 className="text-base font-bold tracking-tight">
              {section === "menu" ? "Settings" : section.charAt(0).toUpperCase() + section.slice(1)}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {savedMsg && <span className="text-xs font-medium text-emerald-600">{savedMsg}</span>}
            <TraLogo size={28} />
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-xl px-4 pt-4">
        <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white p-4">
          <div>
            <p className="text-sm font-semibold text-black">{authUser ? authUser.name : "Guest Account"}</p>
            <p className="text-xs text-neutral-500">{authUser ? authUser.email : "Sign in with your Google Account"}</p>
          </div>
          {authUser ? (
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                setAuthUser(null);
              }}
              className="rounded-xl border border-neutral-300 px-3 py-1.5 text-xs font-medium text-black hover:bg-neutral-50"
            >
              Sign Out
            </button>
          ) : (
            <a
              href="/api/google-oauth"
              className="rounded-xl bg-black px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800"
            >
              Sign in with Google
            </a>
          )}
        </div>
        <div className="mt-3 rounded-2xl border border-neutral-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-black">Gemini AI Account</p>
              <p className="text-xs text-neutral-500">{geminiConnected ? "Connected (Helium & DOPIE)" : "Connect your own Gemini API Key"}</p>
            </div>
            {geminiConnected && (
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/gemini-connect", { method: "DELETE" });
                  setGeminiConnected(false);
                  setGeminiMsg("Disconnected");
                }}
                className="rounded-xl border border-neutral-300 px-3 py-1.5 text-xs font-medium text-black"
              >
                Disconnect
              </button>
            )}
          </div>
          {!geminiConnected && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setGeminiMsg("");
                const res = await fetch("/api/gemini-connect", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ apiKey: geminiKey }),
                });
                const d = await res.json();
                if (res.ok && d.connected) {
                  setGeminiConnected(true);
                  setGeminiKey("");
                  setGeminiMsg("Connected!");
                } else {
                  setGeminiMsg(d.error || "Invalid key");
                }
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="Paste Gemini API Key..."
                className="flex-1 rounded-xl border border-neutral-300 px-3 py-1.5 text-xs text-black outline-none focus:border-black"
              />
              <button type="submit" className="rounded-xl bg-black px-3 py-1.5 text-xs font-medium text-white">
                Connect
              </button>
            </form>
          )}
          {geminiMsg && <p className="mt-2 text-xs font-medium text-black">{geminiMsg}</p>}
        </div>
      </div>
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-6 md:px-8">
        {section === "menu" && (
          <>
            <div className="flex items-center gap-3.5 rounded-2xl border border-neutral-200 p-4">
              <div className="grid h-12 w-12 place-items-center rounded-full bg-black text-sm font-bold text-white">
                {initials || "D"}
              </div>
              <div>
                <p className="text-sm font-bold">{profileName}</p>
                <p className="text-xs text-neutral-500">DOPIE Local Profile</p>
              </div>
            </div>

            {menuGroups.map((group) => (
              <div key={group.title} className="space-y-1.5">
                <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  {group.title}
                </p>
                <div className="divide-y divide-neutral-100 rounded-2xl border border-neutral-200 bg-white">
                  {group.items.map((item) =>
                    item.href ? (
                      <Link
                        key={item.id}
                        href={item.href}
                        className="flex items-center justify-between px-4 py-3.5 text-sm hover:bg-neutral-50"
                      >
                        <span className="flex items-center gap-3 font-medium">
                          {item.icon}
                          <span>{item.label}</span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-neutral-400" />
                      </Link>
                    ) : (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSection(item.id as SectionId)}
                        className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm hover:bg-neutral-50"
                      >
                        <span className="flex items-center gap-3 font-medium">
                          {item.icon}
                          <span>{item.label}</span>
                        </span>
                        <span className="flex items-center gap-2 text-xs text-neutral-400">
                          {item.sub && <span>{item.sub}</span>}
                          <ChevronRight className="h-4 w-4" />
                        </span>
                      </button>
                    )
                  )}
                </div>
              </div>
            ))}
          </>
        )}

        {section === "account" && (
          <div className="space-y-4 rounded-2xl border border-neutral-200 p-5">
            <div className="flex items-center gap-3">
              <div className="grid h-14 w-14 place-items-center rounded-full bg-black text-base font-bold text-white">
                {initials || "D"}
              </div>
              <div>
                <p className="text-base font-bold">{profileName}</p>
                <p className="text-xs text-neutral-500">Guest Profile · Saved locally</p>
              </div>
            </div>
            <form onSubmit={saveProfileName} className="space-y-3 pt-2">
              <label className="block text-xs font-medium text-neutral-600">Edit Display Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 text-sm outline-none focus:border-black"
              />
              <button
                type="submit"
                className="rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
              >
                Save Name
              </button>
            </form>
          </div>
        )}

        {section === "customize" && (
          <div className="space-y-4 rounded-2xl border border-neutral-200 p-5 text-sm">
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">AI Personality</label>
              <select
                value={settings.personality}
                onChange={(e) => saveSettings({ ...settings, personality: e.target.value })}
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 outline-none"
              >
                <option>Balanced</option>
                <option>Concise</option>
                <option>Detailed & Educational</option>
                <option>Creative</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">Response Language</label>
              <select
                value={settings.responseLanguage}
                onChange={(e) => saveSettings({ ...settings, responseLanguage: e.target.value })}
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 outline-none"
              >
                <option>Auto (Khmer / English)</option>
                <option>Khmer</option>
                <option>English</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">Theme</label>
              <select
                value={settings.theme}
                onChange={(e) =>
                  saveSettings({ ...settings, theme: e.target.value as DopieSettings["theme"] })
                }
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 outline-none"
              >
                <option value="light">Light (Pure White)</option>
                <option value="system">System</option>
              </select>
            </div>
          </div>
        )}

        {section === "general" && (
          <div className="space-y-4 rounded-2xl border border-neutral-200 p-5 text-sm">
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">Font Size</label>
              <select
                value={settings.fontSize}
                onChange={(e) =>
                  saveSettings({ ...settings, fontSize: e.target.value as DopieSettings["fontSize"] })
                }
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 outline-none"
              >
                <option value="small">Small</option>
                <option value="medium">Medium (Default)</option>
                <option value="large">Large</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">Default AI Model</label>
              <input
                type="text"
                readOnly
                value="DOPIE Fast (gemini-3.5-flash-lite)"
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-neutral-600"
              />
            </div>
          </div>
        )}

        {["notifications", "voice"].includes(section) && (
          <div className="rounded-2xl border border-neutral-200 p-5 text-sm">
            <label className="flex items-center justify-between">
              <span className="font-medium">
                {section === "notifications" ? "Enable Notifications" : "Enable Voice Input"}
              </span>
              <input
                type="checkbox"
                checked={section === "notifications" ? settings.notifications : settings.voiceEnabled}
                onChange={(e) =>
                  saveSettings(
                    section === "notifications"
                      ? { ...settings, notifications: e.target.checked }
                      : { ...settings, voiceEnabled: e.target.checked }
                  )
                }
                className="h-4 w-4 accent-black"
              />
            </label>
          </div>
        )}

        {["switch", "upgrade", "usage", "safety", "security", "storage", "privacy", "history", "about"].includes(
          section
        ) && (
          <div className="space-y-3 rounded-2xl border border-neutral-200 p-5 text-sm text-neutral-700">
            {section === "about" && (
              <>
                <p className="font-bold text-black">DOPIE v1.0.0</p>
                <p className="text-xs text-neutral-500">
                  Created by យន់ សុភត្រ្តា (Sopheaktra Yorn) · វិទ្យាល័យសម្ដេចម៉ែ (Samdech Mae High School).
                </p>
              </>
            )}
            {section === "switch" && (
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem("dopie_profile");
                  window.location.href = "/";
                }}
                className="rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white"
              >
                Switch / Reset Guest Profile
              </button>
            )}
            {section === "history" && (
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem("tra_ai_sessions_v1");
                  setSavedMsg("Chat history cleared");
                }}
                className="rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                Clear Local Chat History
              </button>
            )}
            {!["about", "switch", "history"].includes(section) && (
              <p className="text-xs text-neutral-600">
                All {section} preferences are active and protected under DOPIE security policies.
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

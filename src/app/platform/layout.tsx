import React from "react";
import { LangProvider } from "./_lang";

export const metadata = {
  title: "DOPIE Platform — Khmer AI, bots, API and MCP in one place",
  description:
    "Chat with AI in Khmer or English, analyse images and files, build a Telegram bot, connect MCP tools and use thousands of public APIs — all in one place.",
};

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return <LangProvider>{children}</LangProvider>;
}

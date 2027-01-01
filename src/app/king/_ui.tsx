"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

/* ------------------------------------------------------------------ layout */

export function Card({
  title,
  desc,
  action,
  children,
  className = "",
  bodyClassName = "",
}: {
  title?: React.ReactNode;
  desc?: React.ReactNode;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${className}`}
    >
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 px-5 py-4 md:px-6 md:py-5">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold tracking-tight text-neutral-900 md:text-[15px]">{title}</h2>}
            {desc && <p className="mt-1 text-xs leading-relaxed text-neutral-500">{desc}</p>}
          </div>
          {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function PageHead({
  title,
  desc,
  action,
}: {
  title: string;
  desc?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-neutral-900 sm:text-2xl md:text-[28px]">{title}</h1>
        {desc && <p className="mt-1 max-w-2xl text-xs leading-relaxed text-neutral-500 sm:text-[13px]">{desc}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "neutral",
  onClick,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon?: React.ReactNode;
  tone?: "neutral" | "amber" | "emerald" | "sky" | "violet" | "rose";
  onClick?: () => void;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-neutral-100 text-neutral-700",
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
    sky: "bg-sky-50 text-sky-700",
    violet: "bg-violet-50 text-violet-700",
    rose: "bg-rose-50 text-rose-700",
  };
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`group w-full rounded-2xl border border-neutral-200/80 bg-white p-4 text-left shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition md:p-5 ${
        onClick ? "hover:border-neutral-300 hover:shadow-[0_2px_8px_rgba(16,24,40,0.06)]" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">{label}</p>
        {icon && (
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${tones[tone]}`}>{icon}</span>
        )}
      </div>
      <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-neutral-900 md:text-[28px]">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-neutral-400">{hint}</p>}
    </Tag>
  );
}

/* ---------------------------------------------------------------- controls */

export function Button({
  children,
  variant = "ghost",
  size = "md",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger" | "subtle";
  size?: "sm" | "md";
}) {
  const variants: Record<string, string> = {
    primary: "bg-neutral-900 text-white hover:bg-neutral-800 border-transparent",
    ghost: "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50",
    subtle: "border border-transparent bg-neutral-100 text-neutral-700 hover:bg-neutral-200",
    danger: "border border-red-200 bg-white text-red-600 hover:bg-red-50",
  };
  const sizes: Record<string, string> = {
    sm: "px-2.5 py-1.5 text-[11px]",
    md: "px-3.5 py-2 text-xs md:px-4 md:py-2.5 md:text-[13px]",
  };
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Chip({
  active,
  children,
  onClick,
  count,
}: {
  active?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
        active
          ? "bg-neutral-900 text-white"
          : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900"
      }`}
    >
      {children}
      {typeof count === "number" && (
        <span
          className={`rounded-full px-1.5 text-[10px] tabular-nums ${
            active ? "bg-white/20 text-white" : "bg-neutral-100 text-neutral-500"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "amber" | "emerald" | "sky" | "red" | "violet";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-neutral-100 text-neutral-700",
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
    sky: "bg-sky-50 text-sky-700",
    red: "bg-red-50 text-red-700",
    violet: "bg-violet-50 text-violet-700",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium text-neutral-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-neutral-400">{hint}</span>}
    </label>
  );
}

export const inputCx =
  "w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 md:px-3.5 md:py-2.5 md:text-[15px]";

export function Empty({ icon, title, desc }: { icon?: React.ReactNode; title: string; desc?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-5 py-12 text-center">
      {icon && <span className="grid h-10 w-10 place-items-center rounded-xl bg-neutral-100 text-neutral-400">{icon}</span>}
      <p className="text-sm font-medium text-neutral-700">{title}</p>
      {desc && <p className="max-w-sm text-xs text-neutral-500">{desc}</p>}
    </div>
  );
}

export function Loading({ label = "កំពុងទាញ..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 px-5 py-12 text-xs text-neutral-500">
      <Loader2 className="h-4 w-4 animate-spin" />
      {label}
    </div>
  );
}

/* ------------------------------------------------------------------ tables */

export function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  );
}

export function THead({ cols }: { cols: React.ReactNode[] }) {
  return (
    <thead>
      <tr className="border-b border-neutral-100 bg-neutral-50/70 text-[11px] uppercase tracking-wide text-neutral-500">
        {cols.map((c, i) => (
          <th key={i} className="whitespace-nowrap px-5 py-2.5 font-medium">
            {c}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function TRow({ children }: { children: React.ReactNode }) {
  return <tr className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/60">{children}</tr>;
}

export function TD({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <td className={`px-5 py-3 text-xs text-neutral-600 ${className}`}>{children}</td>;
}

export function Pager({
  page,
  hasMore,
  onPrev,
  onNext,
}: {
  page: number;
  hasMore: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-neutral-100 px-5 py-3">
      <Button size="sm" onClick={onPrev} disabled={page === 0}>
        <ChevronLeft className="h-3.5 w-3.5" />
        មុន
      </Button>
      <span className="text-[11px] text-neutral-500">ទំព័រ {page + 1}</span>
      <Button size="sm" onClick={onNext} disabled={!hasMore}>
        បន្ទាប់
        <ChevronRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

export function toastFlash(set: (m: string) => void) {
  return (msg: string) => set(msg);
}

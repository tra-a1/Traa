"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  is_active: boolean;
}

interface AdminKey {
  id: string;
  name: string;
  key_prefix: string;
  status: string;
  rate_limit_per_min: number;
}

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [keys, setKeys] = useState<AdminKey[]>([]);
  const [error, setError] = useState("");

  async function loadAdmin() {
    const res = await fetch("/api/admin");
    if (!res.ok) {
      setError("Admin access required.");
      return;
    }
    const data = await res.json();
    setUsers(data.users || []);
    setKeys(data.keys || []);
  }

  useEffect(() => {
    loadAdmin();
  }, []);

  async function toggleUser(id: string, is_active: boolean) {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "user", id, is_active: !is_active }),
    });
    loadAdmin();
  }

  async function updateKey(id: string, status?: string, rate_limit_per_min?: number) {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "key", id, status, rate_limit_per_min }),
    });
    loadAdmin();
  }

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="border-b border-neutral-200 px-4 py-3.5 md:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D97757] text-sm font-bold text-white">
              T
            </span>
            <span className="text-base font-bold">TRA Admin Dashboard</span>
          </div>
          <Link href="/dashboard" className="text-sm font-medium text-neutral-600 hover:text-black">
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-8">
        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>
        ) : (
          <>
            <section className="rounded-2xl border border-neutral-200 p-5">
              <h2 className="mb-3 text-sm font-bold">Users ({users.length})</h2>
              <div className="divide-y divide-neutral-100 text-xs">
                {users.map((u) => (
                  <div key={u.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold">{u.name} ({u.role})</p>
                      <p className="text-neutral-500">{u.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleUser(u.id, u.is_active)}
                      className={`rounded-lg px-3 py-1 font-medium ${
                        u.is_active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                      }`}
                    >
                      {u.is_active ? "Active" : "Disabled"}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-neutral-200 p-5">
              <h2 className="mb-3 text-sm font-bold">API Keys & Rate Limits ({keys.length})</h2>
              <div className="divide-y divide-neutral-100 text-xs">
                {keys.map((k) => (
                  <div key={k.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <p className="font-semibold">{k.name}</p>
                      <p className="font-mono text-neutral-500">{k.key_prefix}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateKey(k.id, undefined, k.rate_limit_per_min === 60 ? 120 : 60)}
                        className="rounded-lg border border-neutral-200 px-2.5 py-1 hover:bg-neutral-100"
                      >
                        Limit: {k.rate_limit_per_min}/min
                      </button>
                      <button
                        type="button"
                        onClick={() => updateKey(k.id, k.status === "active" ? "revoked" : "active")}
                        className={`rounded-lg px-2.5 py-1 font-medium ${
                          k.status === "active" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {k.status === "active" ? "Disable Key" : "Enable Key"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

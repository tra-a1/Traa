import React from "react";
import Link from "next/link";

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="border-b border-neutral-200 px-4 py-3.5 md:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D97757] text-sm font-bold text-white">
              T
            </span>
            <span className="text-base font-bold">TRA API Documentation</span>
          </div>
          <nav className="flex items-center gap-4 text-sm font-medium text-neutral-600">
            <Link href="/" className="rounded-lg bg-black px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800">Back to DOPIE</Link>
            <Link href="/apikey/dashboard" className="hover:text-black">Dashboard</Link>
            <Link href="/apikey/playground" className="hover:text-black">Playground</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-8 md:px-8">
        <section className="space-y-2">
          <h1 className="text-2xl font-bold">Introduction & Authentication</h1>
          <p className="text-sm text-neutral-600">
            Authenticate every request using your API key in the <code className="rounded bg-neutral-100 px-1.5 py-0.5">Authorization</code> header:
          </p>
          <pre className="overflow-x-auto rounded-xl bg-neutral-50 p-4 font-mono text-xs">
            Authorization: Bearer tra_live_your_secret_key
          </pre>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold">Endpoints</h2>
          <div className="rounded-xl border border-neutral-200 p-4 text-sm">
            <p className="font-mono font-semibold text-[#D97757]">GET /api/v1/ping</p>
            <p className="mt-1 text-xs text-neutral-600">Health check and key verification.</p>
          </div>
          <div className="rounded-xl border border-neutral-200 p-4 text-sm">
            <p className="font-mono font-semibold text-[#D97757]">GET | POST | PUT | DELETE /api/v1/echo</p>
            <p className="mt-1 text-xs text-neutral-600">Echoes back your HTTP method and JSON payload.</p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold">JavaScript Example</h2>
          <pre className="overflow-x-auto rounded-xl bg-neutral-50 p-4 font-mono text-xs">{`const res = await fetch("https://traa.cc.cd/api/v1/ping", {
  headers: { Authorization: "Bearer tra_live_..." }
});
const data = await res.json();
console.log(data);`}</pre>

          <h2 className="pt-2 text-lg font-bold">Python Example</h2>
          <pre className="overflow-x-auto rounded-xl bg-neutral-50 p-4 font-mono text-xs">{`import requests

res = requests.get(
    "https://traa.cc.cd/api/v1/ping",
    headers={"Authorization": "Bearer tra_live_..."}
)
print(res.json())`}</pre>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">Error Codes</h2>
          <ul className="list-disc space-y-1 pl-5 text-xs text-neutral-600">
            <li><strong>401 Unauthorized</strong> — Missing Bearer API key.</li>
            <li><strong>403 Forbidden</strong> — Invalid or revoked API key.</li>
            <li><strong>429 Too Many Requests</strong> — Per-minute rate limit exceeded.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}

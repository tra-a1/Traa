/**
 * Static copy + derived numbers for the public DOPIE platform page.
 *
 * The API catalogue is real (src/data/public-apis.json, 2985 entries); the
 * numbers stay true because the page recomputes them at build time.
 */

import apisData from "@/data/public-apis.json";

export interface PublicApiLite {
  name: string;
  url: string;
  desc: string;
  auth: string;
  https: string;
  cors: string;
  category: string;
}

export const API_CATALOG = apisData as PublicApiLite[];

export const API_COUNT = API_CATALOG.length;

export const API_CATEGORY_COUNT = new Set(API_CATALOG.map((a) => a.category)).size;

/** A handful of categories worth showing on the page. */
export const API_CATEGORIES = (() => {
  const counts = new Map<string, number>();
  for (const a of API_CATALOG) counts.set(a.category, (counts.get(a.category) || 0) + 1);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
})();

export const API_SAMPLE = API_CATALOG.filter((a) =>
  ["Animals", "Art & Design", "Books", "Business", "Cloud Storage & File Sharing", "Cryptocurrency", "Weather"].includes(
    a.category
  )
).slice(0, 8);

export const MODEL_NAMES = [
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.5-pro",
];

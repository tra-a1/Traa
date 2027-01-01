// Single source of truth for the models TRA AI exposes.
// Both /api/chat and /api/mcp read from here, so names and ids can never drift apart.
export interface TraModel {
  id: string;
  name: string;
  description: string;
}

export const TRA_MODELS: TraModel[] = [
  {
    id: "gemini-3.5-flash-lite",
    name: "Dopie Fast",
    description: "Low-latency model for everyday chat.",
  },
  {
    id: "gemini-2.5-pro",
    name: "Dopie Pro",
    description: "Deeper reasoning for harder questions.",
  },
];

export const DEFAULT_MODEL_ID = TRA_MODELS[0].id;

export const ALLOWED_MODEL_IDS = new Set(TRA_MODELS.map((m) => m.id));

/**
 * Ordered, de-duplicated list of models to try for one request:
 * the requested model first (when allowed), then the remaining models once each.
 */
export function modelCandidates(requested: string): string[] {
  const first = ALLOWED_MODEL_IDS.has(requested) ? requested : DEFAULT_MODEL_ID;
  return [first, ...TRA_MODELS.map((m) => m.id).filter((id) => id !== first)];
}

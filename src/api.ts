import { APP_KEY, PROXY_URL } from './config';

export type Game = {
  id: number;
  name: string;
  year: number | null;
  url: string;
  thumbnail?: string | null;
  image?: string | null;
  minPlayers?: number | null;
  maxPlayers?: number | null;
  playTime?: number | null;
  minAge?: number | null;
  rating?: number | null;
  rank?: number | null;
  designers?: string[];
  blurb?: string | null;
};

export type LookupResult = {
  ean: string;
  status: 'ok' | 'unknown_barcode' | 'lookup_failed';
  rawName?: string;
  cleanName?: string;
  bggStatus?: string;
  candidates?: Game[];
  searchUrl?: string;
};

export type SearchResult = {
  query: string;
  bggStatus: string;
  candidates: Game[];
  searchUrl: string;
};

async function request<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const r = await fetch(`${PROXY_URL}${path}`, {
      headers: { 'x-app-key': APP_KEY },
      signal: controller.signal,
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error ?? `Error ${r.status}`);
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

export const lookupBarcode = (ean: string) =>
  request<LookupResult>(`/lookup?ean=${encodeURIComponent(ean)}`);

export const searchGames = (q: string) =>
  request<SearchResult>(`/search?q=${encodeURIComponent(q)}`);

export function errorText(e: unknown): string {
  if (e instanceof Error && e.name === 'AbortError') {
    return 'The server did not answer in time. Check your connection.';
  }
  return e instanceof Error ? `Request failed: ${e.message}` : 'Request failed.';
}
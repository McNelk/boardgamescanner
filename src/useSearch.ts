import { useCallback, useRef, useState } from 'react';
import { errorText, searchGames, type SearchResult } from './api';

export function useSearch() {
  const [res, setRes] = useState<SearchResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const run = useCallback(async (q: string) => {
    const text = q.trim();
    const id = ++seq.current;
    if (!text) {
      setRes(null);
      setBusy(false);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await searchGames(text);
      if (id === seq.current) setRes(r);
    } catch (e) {
      if (id === seq.current) setError(errorText(e));
    } finally {
      if (id === seq.current) setBusy(false);
    }
  }, []);

  const clear = useCallback(() => {
    seq.current++;
    setRes(null);
    setError(null);
    setBusy(false);
  }, []);

  return { res, busy, error, run, clear };
}

export type SearchState = ReturnType<typeof useSearch>;
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { errorMessage } from "@/lib/api-errors";

type QueryState<T> = { requestKey: string; data?: T; error?: string };

/**
 * Fetch data for a query key, race-safe.
 *
 * - `key` must encode every input the fetcher uses; a new key triggers a new request.
 * - Responses for an outdated key are ignored, so a slow old request can't overwrite new data.
 * - While a new key loads, the previous data stays available (no flicker); `loading` is derived.
 * - `reload()` refetches the current key (e.g. after a mutation).
 */
export function useApiQuery<T>(key: string, fetcher: () => Promise<T>) {
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const [version, setVersion] = useState(0);
  const [state, setState] = useState<QueryState<T> | null>(null);
  const requestKey = `${key}#${version}`;

  useEffect(() => {
    let cancelled = false;
    fetcherRef
      .current()
      .then((data) => {
        if (!cancelled) setState({ requestKey, data });
      })
      .catch((err: unknown) => {
        if (!cancelled) setState({ requestKey, error: errorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return {
    data: state?.data,
    error: state?.error,
    loading: state?.requestKey !== requestKey,
    reload,
  };
}

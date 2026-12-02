'use client';

import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { type ApiError, toApiError } from './http';

/**
 * The states a data-loading screen can be in.
 * "Empty" is a success with no items — each screen decides what empty means.
 */
export type QueryState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: ApiError };

export type QueryResult<T> = QueryState<T> & {
  /** Fetch again (e.g. a "Try again" button). */
  reload: () => void;
  /** Replace the data without a round-trip (e.g. after approving a request). */
  setData: (data: T) => void;
};

/**
 * Loads data when `key` changes. `key` must describe every input of `fetcher`
 * (e.g. JSON of the filters), so a new key triggers a new request.
 * Older in-flight requests are aborted, so a slow response cannot overwrite a newer one.
 */
export function useApiQuery<T>(
  key: string,
  fetcher: (signal: AbortSignal) => Promise<T>,
): QueryResult<T> {
  const [reloadCount, setReloadCount] = useState(0);
  const [settled, setSettled] = useState<{ key: string; state: QueryState<T> } | null>(null);
  const requestKey = `${key}#${reloadCount}`;
  const load = useEffectEvent((signal: AbortSignal) => fetcher(signal));

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => setSettled({ key: requestKey, state: { status: 'success', data } }),
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setSettled({ key: requestKey, state: { status: 'error', error: toApiError(error) } });
        }
      },
    );
    return () => controller.abort();
  }, [requestKey]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const setData = useCallback(
    (data: T) => setSettled({ key: requestKey, state: { status: 'success', data } }),
    [requestKey],
  );

  // Until the response for the current key arrives, the screen is loading
  const state: QueryState<T> =
    settled?.key === requestKey ? settled.state : { status: 'loading' };

  return { ...state, reload, setData };
}

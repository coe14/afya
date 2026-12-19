import { useCallback, useEffect, useState } from 'react';
import { api, type RequestOptions } from '../lib/apiClient';
import type { PaginationMeta } from '../types/api';

export type QueryState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: unknown }
  | { status: 'success'; data: T; meta?: PaginationMeta };

/**
 * Loads data with GET when the component appears.
 *
 *   const { state, reload } = useApiQuery<{ services: Service[] }>('/services', { limit: 2 });
 *   if (state.status === 'loading') ...
 *
 * The request is cancelled if the component disappears first.
 */
export function useApiQuery<T>(path: string | null, query?: RequestOptions['query']) {
  const [state, setState] = useState<QueryState<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // A string version of the query, so the effect only re-runs when its VALUES change.
  const queryKey = JSON.stringify(query ?? {});

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();

    api
      .get<T>(path, { query: JSON.parse(queryKey) as RequestOptions['query'], signal: controller.signal })
      .then((response) => setState({ status: 'success', data: response.data, meta: response.meta }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ status: 'error', error });
      });

    return () => controller.abort();
  }, [path, queryKey, attempt]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((count) => count + 1);
  }, []);

  // Update a saved form without unmounting sibling forms and losing their drafts.
  function replaceData(data: T) {
    setState({ status: 'success', data });
  }

  return { state, reload, replaceData };
}

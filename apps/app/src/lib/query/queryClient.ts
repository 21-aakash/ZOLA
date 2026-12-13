import { QueryClient, dehydrate, hydrate } from '@tanstack/react-query';

const CACHE_KEY = 'zola_query_cache_v1';

export function createAppQueryClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 10 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });

  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      hydrate(client, JSON.parse(raw));
    }
  } catch {
    // Ignore corrupted cache
  }

  client.getQueryCache().subscribe(() => {
    try {
      const state = dehydrate(client, {
        shouldDehydrateQuery: (q) => q.state.status === 'success',
      });
      localStorage.setItem(CACHE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  });

  return client;
}

export function clearQueryCache(client: QueryClient): void {
  client.clear();
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore
  }
}

import { useEffect, useState } from 'react';
import { getErrorMessage } from '../api/client';
import { providersApi } from '../api/endpoints';
import { mapProviderSummary } from '../api/mappers';
import { useSession } from '../session/SessionContext';
import type { ProviderProfile } from '../types/biscato';

type LoadStatus = 'loading' | 'ready' | 'error';

const PROVIDERS_PAGE_SIZE = 100;

export function useProviders() {
  const { user } = useSession();
  const [providers, setProviders] = useState<ProviderProfile[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    providersApi
      .list({ pageSize: PROVIDERS_PAGE_SIZE }, controller.signal)
      .then((page) => {
        setProviders(page.items.map(mapProviderSummary));
        setError(null);
        setStatus('ready');
      })
      .catch((caught) => {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(caught));
        setStatus('error');
      });
    return () => controller.abort();
  }, [user?.id]);

  return { providers, setProviders, status, error };
}

import { useCallback, useEffect, useState } from "react";
import { api } from "../../api/client.js";

export interface IntegrationState {
  hasApiKey: boolean;
  publicPageEnabled: boolean;
  publicPath: string;
}

/** The API-key / public-page switch state, shared by the cards on Settings > Connections so they never disagree. */
export function useIntegration() {
  const [state, setState] = useState<IntegrationState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getIntegration().then(setState).catch(() => setError("Could not load integration settings."));
  }, []);

  /** Runs a change, then re-reads the state; failures show as `error`. */
  const run = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      setState(await api.getIntegration());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }, []);

  return { state, busy, error, setError, run };
}

export type Integration = ReturnType<typeof useIntegration>;

import { useState } from "react";
import { api } from "../../api/client.js";
import { copyText } from "../../clipboard.js";
import { SettingsCard, SwitchRow } from "../SettingsCard.js";
import type { Integration } from "./useIntegration.js";

/** API key for linking SweevElements. The plaintext key is only ever shown right after generating it. */
export function SweevLinkCard({ integration }: { integration: Integration }) {
  const { state, busy, error, setError, run } = integration;
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function copy(text: string) {
    if (await copyText(text)) {
      setError(null);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } else {
      setError("Copy failed. Select the key and copy it manually.");
    }
  }

  return (
    <SettingsCard title="SweevElements link" help="Let SweevElements read your quotes with an API key">
      {!state ? (
        <p className={error ? "error-text" : "hint"} style={{ margin: 0 }} role={error ? "alert" : "status"}>
          {error ?? "Loading…"}
        </p>
      ) : (
        <div className="fields">
          <p className="hint" style={{ margin: 0 }}>
            In SweevElements open <strong>Settings &rarr; Connections</strong> and enter this app&apos;s address (for example{" "}
            <code>http://192.168.1.10:8766</code>) plus an API key. SweevElements then serves your quotes at <code>/&lt;channel&gt;/quotes</code>{" "}
            next to the tip page. The key only allows reading quote numbers, text, author, game and date.
          </p>
          {newKey && (
            <div className="fields" style={{ gap: 12 }}>
              <input
                className="input"
                readOnly
                value={newKey}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="New API key"
                style={{ fontFamily: "var(--font-mono)" }}
              />
              <p className="hint" style={{ margin: 0 }}>
                Copy this key now. It is not shown again, only a hash is stored.
              </p>
              <div className="row">
                <button className="btn" type="button" onClick={() => copy(newKey)}>
                  {copied ? "Copied" : "Copy key"}
                </button>
                <button className="btn btn-ghost" type="button" onClick={() => setNewKey(null)}>
                  Hide
                </button>
              </div>
            </div>
          )}
          <div className="row row-wrap">
            <button
              className="btn btn-primary"
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  setNewKey((await api.generateApiKey()).apiKey);
                })
              }
            >
              {state.hasApiKey ? "Regenerate API key" : "Generate API key"}
            </button>
            {state.hasApiKey && (
              <button
                className="btn btn-danger"
                type="button"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await api.revokeApiKey();
                    setNewKey(null);
                  })
                }
              >
                Revoke key
              </button>
            )}
          </div>
          {state.hasApiKey && (
            <p className="hint" style={{ margin: 0 }}>
              Regenerating or revoking disconnects any app using the old key.
            </p>
          )}
          {error && (
            <p className="error-text" role="alert" style={{ margin: 0 }}>
              {error}
            </p>
          )}
        </div>
      )}
    </SettingsCard>
  );
}

/** Publish switch and address of the standalone public quotes page (the page used without SweevElements). */
export function PublicPageSwitchCard({ integration }: { integration: Integration }) {
  const { state, busy, error, run } = integration;
  const publicUrl = state ? `${window.location.origin}${state.publicPath}` : "";

  return (
    <SettingsCard title="Public quotes page" help="A read-only list of quotes anyone can open, without SweevElements">
      {!state ? (
        <p className={error ? "error-text" : "hint"} style={{ margin: 0 }} role={error ? "alert" : "status"}>
          {error ?? "Loading…"}
        </p>
      ) : (
        <div className="fields">
          <SwitchRow
            label="Publish a read-only list of quotes"
            help="Shows quote number, text, author, game and date. It never shows who added a quote."
            checked={state.publicPageEnabled}
            disabled={busy}
            onChange={(on) => run(() => api.setPublicPageEnabled(on).then(() => undefined))}
          />
          {state.publicPageEnabled && (
            <p className="hint" style={{ margin: 0 }}>
              Address:{" "}
              <a className="link" href={publicUrl} target="_blank" rel="noreferrer">
                {publicUrl}
              </a>
            </p>
          )}
          {error && (
            <p className="error-text" role="alert" style={{ margin: 0 }}>
              {error}
            </p>
          )}
        </div>
      )}
    </SettingsCard>
  );
}

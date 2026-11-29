import { useEffect, useState, type FormEvent } from "react";
import type { TwitchSettings } from "@quotation/shared";
import { api } from "../../api/client.js";
import { SettingsCard } from "../SettingsCard.js";

/** Channel, Twitch app credentials and the bot authorization. */
export default function TwitchCard() {
  const [twitch, setTwitch] = useState<TwitchSettings | null>(null);
  const [channel, setChannel] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getTwitchSettings().then((t) => {
      setTwitch(t);
      setChannel(t.channel);
      setClientId(t.clientId);
    });
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.updateTwitchSettings({
        channel,
        clientId,
        ...(clientSecret ? { clientSecret } : {}),
      });
      setClientSecret("");
      setTwitch(await api.getTwitchSettings());
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleDisconnectAuth() {
    await api.disconnectTwitchAuth();
    setTwitch(await api.getTwitchSettings());
  }

  return (
    <SettingsCard title="Twitch" help="Your channel, the Twitch app the bot signs in with, and the bot's authorization">
      <form className="fields" onSubmit={handleSave}>
        <div className="grid-2">
          <div>
            <label className="label" htmlFor="tw-channel">
              Channel
            </label>
            <input id="tw-channel" className="input" value={channel} onChange={(e) => setChannel(e.target.value)} placeholder="yourchannel" />
            <p className="hint">
              Your Twitch username, e.g. twitch.tv/<strong>yourchannel</strong>
            </p>
          </div>
          <div>
            <label className="label" htmlFor="tw-client-id">
              Client ID
            </label>
            <input id="tw-client-id" className="input" value={clientId} onChange={(e) => setClientId(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="tw-client-secret">
            Client secret
          </label>
          <input
            id="tw-client-secret"
            className="input"
            type="password"
            value={clientSecret}
            onChange={(e) => setClientSecret(e.target.value)}
            placeholder={twitch?.hasClientSecret ? "•••••••• (saved — leave blank to keep)" : ""}
            autoComplete="off"
          />
          <p className="hint">
            Get your Client ID and Client Secret by registering an app at{" "}
            <a className="link" href="https://dev.twitch.tv/console/apps" target="_blank" rel="noreferrer">
              dev.twitch.tv/console/apps
            </a>
            .
          </p>
        </div>
        <div className="info-box">
          <p className="info-box-title">OAuth Redirect URLs</p>
          <p className="hint" style={{ margin: 0 }}>
            When registering the app, add these under <strong>OAuth Redirect URLs</strong> (you can list more than one — add both if you use
            this both locally and on a server):
          </p>
          <ul className="info-box-list">
            <li>
              Local dev: <code>http://localhost:8766/twitch/callback</code>
            </li>
            <li>
              Your server: <code>https://your-server-address:8766/twitch/callback</code>
            </li>
          </ul>
          <p className="hint" style={{ margin: 0 }}>
            Replace <code>your-server-address</code> with the domain or IP you'll actually reach this WebUI at once deployed. Leave the port as{" "}
            <code>8766</code> unless you changed it in your deployment config.
          </p>
          <p className="hint" style={{ margin: 0 }}>
            Twitch requires that server URL to be <strong>https</strong> — it won't accept plain http for anything but literal localhost. If
            you're not behind a reverse proxy with a real certificate (e.g. reaching this over a bare LAN IP), see the README's "HTTPS for
            Twitch OAuth without a reverse proxy" section for a bundled self-signed option instead.
          </p>
        </div>
        {error && (
          <p className="error-text" role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        )}
        <div className="row row-wrap">
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saved ? "Saved" : saving ? "Saving…" : "Save"}
          </button>
          {twitch?.botLogin && (
            <>
              <span className="hint" style={{ margin: 0 }}>
                Bot authorized as {twitch.botLogin}
              </span>
              <button type="button" className="btn btn-danger" onClick={handleDisconnectAuth}>
                Remove authorization
              </button>
            </>
          )}
        </div>
      </form>
    </SettingsCard>
  );
}

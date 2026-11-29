import { useState, type FormEvent } from "react";
import { api } from "../../api/client.js";
import { useAuth } from "../../context/AuthContext.js";
import { IconLogout } from "../../icons.js";
import { SettingsCard } from "../SettingsCard.js";
import ThemeTiles from "../ThemeTiles.js";
import PublicPageAppearance from "../PublicPageAppearance.js";
import { useIntegration } from "./useIntegration.js";

function PasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setMsg({ text: "Password updated.", ok: true });
    } catch (err) {
      setMsg({ text: err instanceof Error ? err.message : "Failed to change password", ok: false });
    }
  }

  return (
    <SettingsCard title="WebUI password" help="The password you sign in to this app with">
      <form className="fields" onSubmit={handleChangePassword}>
        <div className="grid-2">
          <div>
            <label className="label" htmlFor="pw-current">
              Current password
            </label>
            <input
              id="pw-current"
              className="input"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          <div>
            <label className="label" htmlFor="pw-new">
              New password
            </label>
            <input
              id="pw-new"
              className="input"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
        </div>
        {msg && (
          <p className={msg.ok ? "hint" : "error-text"} role={msg.ok ? "status" : "alert"} style={{ margin: 0 }}>
            {msg.text}
          </p>
        )}
        <div>
          <button className="btn" type="submit" disabled={!currentPassword || !newPassword}>
            Update password
          </button>
        </div>
      </form>
    </SettingsCard>
  );
}

/** Settings > General: this app's theme, the public quotes page's look, and the WebUI password. */
export default function GeneralSettings() {
  const { logout } = useAuth();
  const integration = useIntegration();
  return (
    <>
      <SettingsCard title="Appearance" help="Light or dark for this app. The public quotes page has its own look below">
        <p className="label">Theme</p>
        <ThemeTiles />
      </SettingsCard>

      <PublicPageAppearance enabled={integration.state?.publicPageEnabled ?? null} publicPath={integration.state?.publicPath ?? "/public/quotes"} />

      <PasswordCard />

      <SettingsCard className="only-phone" title="Session"help="Sign out of this browser">
        <button type="button" className="btn" onClick={() => logout()}>
          <IconLogout />
          Log out
        </button>
      </SettingsCard>
    </>
  );
}

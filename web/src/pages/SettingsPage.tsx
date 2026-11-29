import { NavLink } from "react-router-dom";
import { SETTINGS_PAGES } from "../components/Nav.js";
import CommandsSettings from "../components/settings/CommandsSettings.js";
import ConnectionsSettings from "../components/settings/ConnectionsSettings.js";
import GeneralSettings from "../components/settings/GeneralSettings.js";

export type SettingsPageId = (typeof SETTINGS_PAGES)[number]["id"];

const SUBTITLES: Record<SettingsPageId, string> = {
  general: "Appearance and WebUI password",
  commands: "Who can use each chat command, and what it says back",
  connections: "Connect Twitch and SweevElements, and set up the public quotes page",
};

/**
 * Shell for the Settings sub-pages (the sidebar's Settings accordion switches between them), modelled on
 * SweevElements' Settings. The cards of each sub-page must stay direct children of `.settings-grid`: they have
 * no margin and rely on its gap. Below 1024px the sidebar has no room for the accordion, so the pill strip
 * under the subtitle reaches the other sub-pages.
 */
export default function SettingsPage({ page }: { page: SettingsPageId }) {
  const current = SETTINGS_PAGES.find((p) => p.id === page) ?? SETTINGS_PAGES[0];
  return (
    <div className="settings-page">
      <h1>{current.label}</h1>
      <p className="settings-subtitle">{SUBTITLES[current.id]}</p>
      <nav className="settings-subnav" aria-label="Settings pages">
        {SETTINGS_PAGES.map((p) => (
          <NavLink key={p.id} to={p.to} className="settings-subnav-link">
            {p.label}
          </NavLink>
        ))}
      </nav>
      <div className="settings-grid">
        {page === "general" && <GeneralSettings />}
        {page === "commands" && <CommandsSettings />}
        {page === "connections" && <ConnectionsSettings />}
      </div>
    </div>
  );
}

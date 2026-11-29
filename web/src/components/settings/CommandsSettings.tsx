import { useEffect, useState } from "react";
import { ROLES, type CommandConfig, type CommandName, type Role } from "@quotation/shared";
import { api } from "../../api/client.js";
import { SettingsCard, SwitchRow } from "../SettingsCard.js";

const COMMAND_HELP: Record<CommandName, string> = {
  addquote: "Saves a new quote from chat",
  quote: "Shows a quote, or a random one",
  editquote: "Changes the text of an existing quote",
  removequote: "Deletes a quote by its number",
};

function draftOf(config: CommandConfig) {
  return {
    enabled: config.enabled,
    permissionLevel: config.permissionLevel as Role,
    aliases: config.aliases.join(", "),
    cooldownGlobalSec: config.cooldownGlobalSec,
    cooldownUserSec: config.cooldownUserSec,
    modsBypassCooldown: config.modsBypassCooldown,
    responseTemplate: config.responseTemplate,
    errorTemplate: config.errorTemplate,
  };
}

/** One command as a flat card: every setting is visible, nothing collapses. Changes apply when Save is pressed. */
function CommandCard({ config, onSave }: { config: CommandConfig; onSave: (name: CommandName, patch: Partial<CommandConfig>) => Promise<void> }) {
  const name = config.commandName;
  const [draft, setDraft] = useState(() => draftOf(config));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patch = (p: Partial<typeof draft>) => {
    setDraft((d) => ({ ...d, ...p }));
    setSaved(false);
  };
  const dirty = JSON.stringify(draft) !== JSON.stringify(draftOf(config));

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await onSave(name, {
        ...draft,
        aliases: draft.aliases
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsCard
      mono
      title={`!${name}`}
      help={COMMAND_HELP[name]}
      headerRight={
        <input
          type="checkbox"
          className="switch"
          role="switch"
          aria-label={`Enable !${name}`}
          checked={draft.enabled}
          onChange={(e) => patch({ enabled: e.target.checked })}
        />
      }
    >
      <div className="fields">
        <div className="grid-2">
          <div>
            <label className="label" htmlFor={`cmd-${name}-perm`}>
              Minimum permission
            </label>
            <select id={`cmd-${name}-perm`} className="input" value={draft.permissionLevel} onChange={(e) => patch({ permissionLevel: e.target.value as Role })}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor={`cmd-${name}-alias`}>
              Aliases (comma-separated)
            </label>
            <input id={`cmd-${name}-alias`} className="input" value={draft.aliases} onChange={(e) => patch({ aliases: e.target.value })} placeholder="none" />
          </div>
          <div>
            <label className="label" htmlFor={`cmd-${name}-gcd`}>
              Global cooldown (seconds)
            </label>
            <input
              id={`cmd-${name}-gcd`}
              type="number"
              min={0}
              className="input"
              value={draft.cooldownGlobalSec}
              onChange={(e) => patch({ cooldownGlobalSec: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="label" htmlFor={`cmd-${name}-ucd`}>
              Per-user cooldown (seconds)
            </label>
            <input
              id={`cmd-${name}-ucd`}
              type="number"
              min={0}
              className="input"
              value={draft.cooldownUserSec}
              onChange={(e) => patch({ cooldownUserSec: Number(e.target.value) })}
            />
          </div>
        </div>

        <SwitchRow
          label="Moderators and the broadcaster bypass cooldowns"
          checked={draft.modsBypassCooldown}
          onChange={(modsBypassCooldown) => patch({ modsBypassCooldown })}
        />

        <div>
          <label className="label" htmlFor={`cmd-${name}-resp`}>
            Response format
          </label>
          <input id={`cmd-${name}-resp`} className="input" value={draft.responseTemplate} onChange={(e) => patch({ responseTemplate: e.target.value })} />
          <p className="hint">Placeholders: {"{id} {text} {author} {game} {date}"}</p>
        </div>

        <div>
          <label className="label" htmlFor={`cmd-${name}-err`}>
            Not-found message
          </label>
          <input id={`cmd-${name}-err`} className="input" value={draft.errorTemplate} onChange={(e) => patch({ errorTemplate: e.target.value })} />
        </div>

        {error && (
          <p className="error-text" role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        )}
        <div className="row">
          <button className="btn btn-primary" type="button" onClick={handleSave} disabled={saving}>
            {saved ? "Saved" : saving ? "Saving…" : "Save"}
          </button>
          {dirty && !saving && <span className="hint" style={{ margin: 0 }}>Unsaved changes</span>}
        </div>
      </div>
    </SettingsCard>
  );
}

/** Settings > Commands: the four chat commands. */
export default function CommandsSettings() {
  const [commands, setCommands] = useState<CommandConfig[] | null>(null);
  const [loadError, setLoadError] = useState(false);

  const load = () => {
    setLoadError(false);
    api.getCommandConfigs().then(setCommands).catch(() => setLoadError(true));
  };
  useEffect(load, []);

  async function handleSave(name: CommandName, patch: Partial<CommandConfig>) {
    const updated = await api.updateCommandConfig(name, patch);
    setCommands((prev) => (prev ?? []).map((c) => (c.commandName === name ? updated : c)));
  }

  if (loadError) {
    return (
      <SettingsCard title="Commands" help="Could not load the command settings">
        <div className="row">
          <button className="btn" type="button" onClick={load}>
            Retry
          </button>
        </div>
      </SettingsCard>
    );
  }
  if (!commands) {
    return (
      <SettingsCard title="Commands" help="Loading…">
        <p className="hint" style={{ margin: 0 }} role="status">
          Loading…
        </p>
      </SettingsCard>
    );
  }
  return (
    <>
      {commands.map((c) => (
        <CommandCard key={c.commandName} config={c} onSave={handleSave} />
      ))}
    </>
  );
}

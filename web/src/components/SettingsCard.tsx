import type { ReactNode } from "react";

/**
 * Flat settings card, same anatomy as SweevElements' SettingsCard: a header strip (title, one-line help,
 * optional right-hand control) over a padded body. Cards must stay direct children of `.settings-grid`
 * (no margin of their own, the grid supplies the gap).
 */
export function SettingsCard({
  title,
  help,
  headerRight,
  mono,
  className,
  children,
}: {
  title: string;
  help?: string;
  headerRight?: ReactNode;
  /** Title in the mono face (command names). */
  mono?: boolean;
  /** Extra class on the card (e.g. `only-phone`). */
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section className={`settings-card${className ? ` ${className}` : ""}`}>
      <div className="settings-card-head">
        <div className="settings-card-heading">
          <h2 className={`settings-card-title${mono ? " mono" : ""}`}>{title}</h2>
          {help && <p className="settings-card-help">{help}</p>}
        </div>
        {headerRight}
      </div>
      <div className="settings-card-body">{children}</div>
    </section>
  );
}

/** Labelled on/off row: copy on the left, the switch on the right. The whole row is the label, so the switch has an accessible name. */
export function SwitchRow({
  label,
  help,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  help?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className={`switch-row${disabled ? " disabled" : ""}`}>
      <span className="switch-row-copy">
        <span className="switch-row-label">{label}</span>
        {help && <span className="switch-row-help">{help}</span>}
      </span>
      <input type="checkbox" className="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

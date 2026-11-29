import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { api, type PublicPageSettings } from "../api/client.js";
import { IconChevronDown } from "../icons.js";
import Collapse from "./Collapse.js";

const TITLE_MAX = 50;
const HEADER_TYPES = ["image/png", "image/jpeg", "image/webp"];
const HEADER_MAX_BYTES = 2 * 1024 * 1024;

type SaveState = "idle" | "saving" | "saved" | "error";

/** Tiny aria-hidden mock of the public quotes page; the scope class re-applies that theme's tokens. */
function PageMock() {
  return (
    <svg viewBox="0 0 72 46" aria-hidden="true" focusable="false">
      <rect className="mock-bg" width="72" height="46" />
      <rect className="mock-card" x="14" y="5" width="44" height="14" rx="3" />
      <rect className="mock-text" x="19" y="10" width="18" height="3" rx="1.5" />
      <rect className="mock-text-soft" x="19" y="15" width="28" height="2" rx="1" />
      <rect className="mock-card" x="14" y="23" width="44" height="8" rx="3" />
      <rect className="mock-accent" x="18" y="26" width="6" height="2.5" rx="1.25" />
      <rect className="mock-card" x="14" y="34" width="44" height="8" rx="3" />
      <rect className="mock-accent" x="18" y="37" width="6" height="2.5" rx="1.25" />
    </svg>
  );
}

/** A small radiogroup of buttons with roving tabindex and arrow keys. */
function Radios<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  function onKeyDown(e: KeyboardEvent, index: number) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  }
  return (
    <div className="row" style={{ gap: 8 }} role="radiogroup" aria-label={label}>
      {options.map((o, i) => (
        <button
          key={o.value}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={value === o.value ? 0 : -1}
          className={`btn${value === o.value ? " btn-primary" : ""}`}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => onKeyDown(e, i)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div>
      <label className="row" style={{ gap: 8 }}>
        <input type="checkbox" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span>{label}</span>
      </label>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

/**
 * How the standalone public quotes page looks: title, density, what each quote shows, header and theme.
 * Changes autosave (text after a short pause); the status line announces the result.
 */
export default function PublicPageAppearance() {
  const [expanded, setExpanded] = useState(false);
  const [settings, setSettings] = useState<PublicPageSettings | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [publicPath, setPublicPath] = useState("/public/quotes");
  const [loadError, setLoadError] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const pending = useRef<Partial<PublicPageSettings>>({});
  const timer = useRef<number | undefined>(undefined);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const savedTimer = useRef<number | undefined>(undefined);
  const fileInput = useRef<HTMLInputElement>(null);
  const [headerVersion, setHeaderVersion] = useState<number | null>(null);
  const [headerBusy, setHeaderBusy] = useState(false);
  const [headerError, setHeaderError] = useState<string | null>(null);

  function load() {
    setLoadError(false);
    Promise.all([api.getPublicPageSettings(), api.getIntegration(), api.getPublicHeaderInfo()])
      .then(([s, i, h]) => {
        setSettings(s);
        setHeaderVersion(h.hasHeader ? h.version : null);
        setEnabled(i.publicPageEnabled);
        setPublicPath(i.publicPath);
      })
      .catch(() => setLoadError(true));
  }
  useEffect(load, []);

  function flush() {
    window.clearTimeout(timer.current);
    const patch = pending.current;
    pending.current = {};
    if (Object.keys(patch).length === 0) return;
    setSaveState("saving");
    // One request at a time, in order, so a slow earlier save cannot overwrite a newer one.
    chain.current = chain.current.then(async () => {
      try {
        const saved = await api.updatePublicPageSettings(patch);
        if (Object.keys(pending.current).length === 0) {
          setSettings(saved);
          setSaveState("saved");
          setSaveError(null);
          window.clearTimeout(savedTimer.current);
          savedTimer.current = window.setTimeout(() => setSaveState("idle"), 2000);
        }
      } catch (err) {
        setSaveState("error");
        setSaveError(err instanceof Error ? err.message : "Could not save.");
      }
    });
  }

  function change(patch: Partial<PublicPageSettings>, delayMs = 0) {
    setSettings((s) => (s ? { ...s, ...patch } : s));
    pending.current = { ...pending.current, ...patch };
    window.clearTimeout(timer.current);
    if (delayMs > 0) timer.current = window.setTimeout(flush, delayMs);
    else flush();
  }

  async function uploadHeader(file: File | undefined) {
    if (!file) return;
    setHeaderError(null);
    // The server re-checks everything from the file bytes; these only save a round trip.
    if (!HEADER_TYPES.includes(file.type)) {
      setHeaderError("Use a PNG, JPEG or WebP image.");
      return;
    }
    if (file.size > HEADER_MAX_BYTES) {
      setHeaderError(`That image is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 2 MB.`);
      return;
    }
    setHeaderBusy(true);
    try {
      const r = await api.uploadPublicHeader(file);
      setHeaderVersion(r.hasHeader ? r.version : null);
    } catch (err) {
      setHeaderError(err instanceof Error ? err.message : "Could not upload the image.");
    } finally {
      setHeaderBusy(false);
    }
  }

  async function removeHeader() {
    setHeaderError(null);
    setHeaderBusy(true);
    try {
      await api.deletePublicHeader();
      setHeaderVersion(null);
    } catch (err) {
      setHeaderError(err instanceof Error ? err.message : "Could not remove the image.");
    } finally {
      setHeaderBusy(false);
    }
  }

  // Do not lose a typed-but-unsaved change when the card unmounts.
  useEffect(() => () => flush(), []);

  const publicUrl = `${window.location.origin}${publicPath}`;
  const summary = settings ? `${settings.theme === "light" ? "Light" : "Dark"} · ${settings.density === "compact" ? "Compact" : "Comfortable"}` : "";
  const toggleExpanded = () => setExpanded((v) => !v);

  return (
    <div className="panel">
      <div
        className="panel-header panel-header-toggle"
        onClick={toggleExpanded}
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleExpanded();
          }
        }}
      >
        <span className="panel-title">Public quotes page</span>
        <div className="row" style={{ gap: 8 }}>
          {!expanded && (
            <span className="hint" style={{ margin: 0 }}>
              {summary}
            </span>
          )}
          <button
            className={`collapse-toggle${expanded ? " expanded" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              toggleExpanded();
            }}
            title={expanded ? "Collapse" : "Expand"}
          >
            <IconChevronDown />
          </button>
        </div>
      </div>
      <Collapse open={expanded}>
        <div className="panel-body">
          {loadError && (
            <div className="stack">
              <p className="error-text">Could not load the public page settings.</p>
              <div>
                <button className="btn" type="button" onClick={load}>
                  Retry
                </button>
              </div>
            </div>
          )}
          {!loadError && !settings && <p className="hint">Loading…</p>}
          {settings && (
            <div className="stack">
              <p className="hint" role="status" aria-live="polite" style={{ margin: 0, minHeight: "1.5em" }}>
                {saveState === "saving" && "Saving…"}
                {saveState === "saved" && "Saved"}
                {saveState === "error" && <span className="error-text">{saveError ?? "Could not save."}</span>}
                {saveState === "idle" && !enabled && "The page is switched off. Turn it on under Integrations & public page."}
              </p>

              <div>
                <label className="label" htmlFor="pp-title">
                  Page title
                </label>
                <input
                  id="pp-title"
                  className="input"
                  value={settings.title}
                  maxLength={TITLE_MAX}
                  placeholder="Quotes"
                  onChange={(e) => change({ title: e.target.value }, 600)}
                  onBlur={flush}
                />
                <p className="hint">
                  {settings.title.length}/{TITLE_MAX}. Leave empty for &ldquo;Quotes&rdquo;.
                </p>
              </div>

              <div>
                <p className="label">Density</p>
                <Radios
                  label="Density"
                  value={settings.density}
                  options={[
                    { value: "comfortable", label: "Comfortable" },
                    { value: "compact", label: "Compact" },
                  ]}
                  onChange={(density) => change({ density })}
                />
                <p className="hint">Compact fits about twice as many quotes on screen.</p>
              </div>

              <div className="stack" style={{ gap: 12 }}>
                <p className="label" style={{ margin: 0 }}>
                  Show on each quote
                </p>
                <Toggle label="Author" checked={settings.showAuthor} onChange={(showAuthor) => change({ showAuthor })} />
                <Toggle label="Game" checked={settings.showGame} onChange={(showGame) => change({ showGame })} />
                <Toggle label="Date" checked={settings.showDate} onChange={(showDate) => change({ showDate })} />
              </div>

              <div className="stack" style={{ gap: 12 }}>
                <p className="label" style={{ margin: 0 }}>
                  Header
                </p>
                <div>
                  <p className="label" id="pp-header-label">
                    Header image
                  </p>
                  <div className="header-image-row">
                    <div className="header-thumb">
                      {headerVersion !== null ? (
                        <img src={`/api/settings/public-page/header?v=${headerVersion}`} alt="Current header image" />
                      ) : (
                        <span className="hint" style={{ margin: 0 }}>
                          No image
                        </span>
                      )}
                    </div>
                    <div className="stack" style={{ gap: 8 }}>
                      <div className="row" style={{ gap: 8 }}>
                        <button type="button" className="btn" disabled={headerBusy} aria-describedby="pp-header-help" onClick={() => fileInput.current?.click()}>
                          {headerBusy ? "Working…" : headerVersion !== null ? "Replace image" : "Upload image"}
                        </button>
                        {headerVersion !== null && (
                          <button type="button" className="btn btn-ghost" disabled={headerBusy} onClick={() => void removeHeader()}>
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        ref={fileInput}
                        type="file"
                        hidden
                        accept="image/png,image/jpeg,image/webp"
                        aria-labelledby="pp-header-label"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          void uploadHeader(file);
                        }}
                      />
                      <p className="hint" id="pp-header-help" style={{ margin: 0 }}>
                        PNG, JPEG or WebP, up to 2 MB. Wide images work best.
                      </p>
                    </div>
                  </div>
                  {headerError && (
                    <p className="error-text" role="alert" style={{ marginTop: 8 }}>
                      {headerError}
                    </p>
                  )}
                </div>
                <Toggle
                  label="Show header image"
                  hint="Uses the image above, shown behind your avatar. Without one the page shows its gradient."
                  checked={settings.showHeaderImage}
                  onChange={(showHeaderImage) => change({ showHeaderImage })}
                />
                <Toggle
                  label="Avatar"
                  hint="Your Twitch profile picture, shown when Twitch is connected."
                  checked={settings.showAvatar}
                  onChange={(showAvatar) => change({ showAvatar })}
                />
              </div>

              <div>
                <p className="label">Theme</p>
                <div className="theme-tiles" role="radiogroup" aria-label="Public page theme">
                  {(["dark", "light"] as const).map((value, i, all) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={settings.theme === value}
                      tabIndex={settings.theme === value ? 0 : -1}
                      className="theme-tile"
                      onClick={() => change({ theme: value })}
                      onKeyDown={(e) => {
                        const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                        if (!step) return;
                        e.preventDefault();
                        const next = all[(i + step + all.length) % all.length];
                        change({ theme: next });
                        const group = e.currentTarget.parentElement;
                        window.setTimeout(() => group?.querySelector<HTMLButtonElement>(`[aria-checked="true"]`)?.focus(), 0);
                      }}
                    >
                      <span className={`theme-tile-preview theme-scope-${value}`}>
                        <PageMock />
                      </span>
                      <span className="theme-tile-caption">{value === "dark" ? "Dark" : "Light"}</span>
                    </button>
                  ))}
                </div>
                <p className="hint">Applies to the public page only, not to this app.</p>
              </div>

              {enabled && (
                <p className="hint" style={{ margin: 0 }}>
                  <a className="link" href={publicUrl} target="_blank" rel="noopener noreferrer">
                    Open quotes page
                  </a>
                </p>
              )}
            </div>
          )}
        </div>
      </Collapse>
    </div>
  );
}

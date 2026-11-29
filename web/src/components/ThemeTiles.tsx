import { useRef, type KeyboardEvent } from "react";
import { useTheme, type Theme } from "../theme.js";

/** Tiny aria-hidden mock of the app shell. The scope class on the wrapper re-applies that theme's tokens,
 *  so each mock always shows its own mode using live token values, whatever theme the page is in. */
function Mock() {
  return (
    <svg viewBox="0 0 72 46" aria-hidden="true" focusable="false">
      <rect className="mock-bg" width="72" height="46" />
      <rect className="mock-sidebar" width="16" height="46" />
      <rect className="mock-line" x="16" width="0.5" height="46" />
      <rect className="mock-logo" x="3.5" y="4" width="9" height="9" rx="2.5" />
      <rect className="mock-pill" x="2.5" y="18" width="11" height="4.5" rx="2.25" />
      <rect className="mock-text-soft" x="2.5" y="27" width="11" height="3" rx="1.5" />
      <rect className="mock-text" x="22" y="6" width="26" height="4" rx="2" />
      <rect className="mock-card" x="22" y="16" width="22" height="24" rx="3" />
      <rect className="mock-card" x="48" y="16" width="22" height="24" rx="3" />
      <rect className="mock-accent" x="25" y="20" width="9" height="3" rx="1.5" />
      <rect className="mock-text-soft" x="25" y="27" width="15" height="2.5" rx="1.25" />
      <rect className="mock-accent" x="51" y="20" width="9" height="3" rx="1.5" />
      <rect className="mock-text-soft" x="51" y="27" width="15" height="2.5" rx="1.25" />
    </svg>
  );
}

const OPTIONS: { value: Theme; label: string }[] = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
];

/** Two preview tiles acting as one radiogroup (roving tabindex, arrow keys), like SweevElements' Appearance settings. */
export default function ThemeTiles() {
  const [theme, setTheme] = useTheme();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent, index: number) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + OPTIONS.length) % OPTIONS.length;
    setTheme(OPTIONS[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div className="theme-tiles" role="radiogroup" aria-label="Theme">
      {OPTIONS.map((o, i) => (
        <button
          key={o.value}
          ref={(el) => { refs.current[i] = el; }}
          type="button"
          role="radio"
          aria-checked={theme === o.value}
          tabIndex={theme === o.value ? 0 : -1}
          className="theme-tile"
          onClick={() => setTheme(o.value)}
          onKeyDown={(e) => onKeyDown(e, i)}
        >
          <span className={`theme-tile-preview theme-scope-${o.value}`}>
            <Mock />
          </span>
          <span className="theme-tile-caption">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

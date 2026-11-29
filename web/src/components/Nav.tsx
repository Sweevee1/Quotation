import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { IconArchive, IconChevronDown, IconDashboard, IconLogout, IconQuotes, IconSettings } from "../icons.js";
import { useMediaQuery } from "../useMediaQuery.js";
import Collapse from "./Collapse.js";

/** `kind` marks the one item that is not a plain route link: Settings (inline accordion of its sub-pages on wide
 *  screens, a plain link to the first sub-page elsewhere; active for every /settings/* path). */
type NavItem = { to: string; label: string; end?: boolean; icon: ReactNode; kind?: "settings" };

const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Dashboard", end: true, icon: <IconDashboard /> },
  { to: "/quotes", label: "Quotes", icon: <IconQuotes /> },
  { to: "/backups", label: "Backups", icon: <IconArchive /> },
  { to: "/settings/general", label: "Settings", icon: <IconSettings />, kind: "settings" },
];

export const SETTINGS_PAGES = [
  { id: "general", to: "/settings/general", label: "General" },
  { id: "commands", to: "/settings/commands", label: "Commands" },
  { id: "connections", to: "/settings/connections", label: "Connections" },
] as const;

/** Settings is current on every /settings/* page (a NavLink alone would only match its own `to`). */
function useSettingsActive() {
  return useLocation().pathname.startsWith("/settings");
}

function ItemContent({ item, trailing }: { item: NavItem; trailing?: ReactNode }) {
  return (
    <>
      <span className="nav-icon">{item.icon}</span>
      <span className="nav-label">{item.label}</span>
      {trailing}
    </>
  );
}

/** Plain Settings link (icon rail, phone bottom bar): the sub-pages are reachable from the page's own pill strip. */
function SettingsNavLink({ item }: { item: NavItem }) {
  const active = useSettingsActive();
  return (
    <Link to={item.to} className={`nav-item${active ? " active" : ""}`} title={item.label} aria-current={active ? "page" : undefined}>
      <ItemContent item={item} />
    </Link>
  );
}

/**
 * Settings as an inline accordion (wide sidebar only), like SweevElements: the row toggles in place (it does not
 * navigate) and its sub-pages drop down as plain rows. Opens by itself on /settings/*; a manual collapse sticks
 * while moving between sub-pages. Closed rows are inert and visibility:hidden (see Collapse), so Tab skips them.
 * Escape inside the group collapses it and returns focus to the header.
 */
function SettingsAccordion({ item }: { item: NavItem }) {
  const onSettings = useSettingsActive();
  const panelId = useId();
  const headerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(onSettings);
  useEffect(() => {
    if (onSettings) setOpen(true);
  }, [onSettings]);

  const headerClass = ["nav-item", "nav-item-button", onSettings && !open ? "active" : "", onSettings && open ? "nav-parent-current" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`nav-group${open ? " open" : ""}`}>
      <button ref={headerRef} type="button" className={headerClass} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((o) => !o)}>
        <ItemContent
          item={item}
          trailing={
            <span className="nav-chevron" aria-hidden="true">
              <IconChevronDown />
            </span>
          }
        />
      </button>
      <Collapse open={open} id={panelId}>
        <div
          className="nav-group-links"
          role="group"
          aria-label="Settings pages"
          onKeyDown={(e) => {
            if (e.key === "Escape" && open) {
              e.preventDefault();
              setOpen(false);
              headerRef.current?.focus();
            }
          }}
        >
          {SETTINGS_PAGES.map((p) => (
            <NavLink key={p.to} to={p.to} className="nav-sublink">
              {p.label}
            </NavLink>
          ))}
        </div>
      </Collapse>
    </div>
  );
}

function SettingsItem({ item, accordion }: { item: NavItem; accordion: boolean }) {
  const wide = useMediaQuery("(min-width: 1024px)");
  return accordion && wide ? <SettingsAccordion item={item} /> : <SettingsNavLink item={item} />;
}

/** One route list, rendered twice: in the sidebar (220px, or a 68px icon rail) and in the phone bottom bar.
 *  CSS shows whichever fits. The active item is a plain background swap (no gliding pill), as in SweevElements. */
function NavList({ className, label, footer, accordion }: { className: string; label: string; footer?: ReactNode; accordion: boolean }) {
  return (
    <nav className={className} aria-label={label}>
      <div className="nav-list">
        {NAV_ITEMS.map((item) =>
          item.kind === "settings" ? (
            <SettingsItem key={item.to} item={item} accordion={accordion} />
          ) : (
            <NavLink key={item.to} to={item.to} end={item.end} className="nav-item" title={item.label}>
              <ItemContent item={item} />
            </NavLink>
          ),
        )}
      </div>
      {footer}
    </nav>
  );
}

export function Sidebar({ onLogout }: { onLogout: () => void }) {
  return (
    <aside className="app-sidebar">
      <div className="sidebar-logo">
        <div className="brand-mark" aria-hidden="true">Q</div>
        <span className="brand-text">Quotation</span>
      </div>
      <NavList
        className="sidebar-nav"
        label="Main"
        accordion
        footer={
          <div className="sidebar-foot">
            <button type="button" className="nav-item nav-item-button" onClick={onLogout} title="Log out">
              <span className="nav-icon"><IconLogout /></span>
              <span className="nav-label">Log out</span>
            </button>
          </div>
        }
      />
    </aside>
  );
}

export function BottomNav() {
  return <NavList className="bottom-nav" label="Main (compact)" accordion={false} />;
}

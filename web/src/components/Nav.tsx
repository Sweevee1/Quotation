import { useRef, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { IconArchive, IconDashboard, IconLogout, IconQuotes, IconSettings } from "../icons.js";
import { useNavPill } from "../motion.js";

const NAV_ITEMS: { to: string; label: string; end?: boolean; icon: ReactNode }[] = [
  { to: "/", label: "Dashboard", end: true, icon: <IconDashboard /> },
  { to: "/quotes", label: "Quotes", icon: <IconQuotes /> },
  { to: "/backups", label: "Backups", icon: <IconArchive /> },
  { to: "/settings", label: "Settings", icon: <IconSettings /> },
];

/** One route list, rendered twice: in the sidebar (220px, or a 68px icon rail) and in the phone bottom bar.
 *  CSS shows whichever fits. A single pill glides under the active item. */
function NavList({ className, label, footer }: { className: string; label: string; footer?: ReactNode }) {
  const { pathname } = useLocation();
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  useNavPill(listRef, pillRef, pathname === "/" ? "/" : `/${pathname.split("/")[1]}`);

  return (
    <nav className={className} aria-label={label}>
      <div className="nav-list" ref={listRef}>
        <span className="nav-pill" ref={pillRef} aria-hidden="true" />
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className="nav-item" title={item.label}>
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </NavLink>
        ))}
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
  return <NavList className="bottom-nav" label="Main (compact)" />;
}

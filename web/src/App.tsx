import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext.js";
import { BotEventsProvider } from "./context/BotEventsContext.js";
import { BottomNav, Sidebar } from "./components/Nav.js";
import LoginPage from "./pages/LoginPage.js";
import DashboardPage from "./pages/DashboardPage.js";
import QuotesPage from "./pages/QuotesPage.js";
import BackupsPage from "./pages/BackupsPage.js";
import SettingsPage from "./pages/SettingsPage.js";

function Main() {
  const { pathname } = useLocation();
  // Every /settings/* path shares one key, so moving between its sub-pages does not replay the page fade.
  const pageKey = pathname.startsWith("/settings") ? "/settings" : pathname;
  return (
    <main className="app-main">
      {/* Keyed by route: each page switch replays the opacity-only fade (CSS .page-enter, no transform). */}
      <div key={pageKey} className="page-enter">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/quotes" element={<QuotesPage />} />
          <Route path="/backups" element={<BackupsPage />} />
          <Route path="/settings" element={<Navigate to="/settings/general" replace />} />
          <Route path="/settings/general" element={<SettingsPage page="general" />} />
          <Route path="/settings/commands" element={<SettingsPage page="commands" />} />
          <Route path="/settings/connections" element={<SettingsPage page="connections" />} />
          <Route path="/settings/*" element={<Navigate to="/settings/general" replace />} />
        </Routes>
      </div>
    </main>
  );
}

export default function App() {
  const { authed, logout } = useAuth();

  if (authed === null) {
    return <div className="login-screen" role="status">Loading…</div>;
  }

  if (!authed) {
    return <LoginPage />;
  }

  return (
    <BotEventsProvider>
      <div className="app-shell">
        <Sidebar onLogout={() => logout()} />
        <Main />
        <BottomNav />
      </div>
    </BotEventsProvider>
  );
}

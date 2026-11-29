import { useRef } from "react";
import { Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext.js";
import { BotEventsProvider } from "./context/BotEventsContext.js";
import { BottomNav, Sidebar } from "./components/Nav.js";
import { usePageEntrance } from "./motion.js";
import LoginPage from "./pages/LoginPage.js";
import DashboardPage from "./pages/DashboardPage.js";
import QuotesPage from "./pages/QuotesPage.js";
import BackupsPage from "./pages/BackupsPage.js";
import SettingsPage from "./pages/SettingsPage.js";

function Main() {
  const ref = useRef<HTMLElement>(null);
  usePageEntrance(ref);
  return (
    <main className="app-main" ref={ref}>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/quotes" element={<QuotesPage />} />
        <Route path="/backups" element={<BackupsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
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

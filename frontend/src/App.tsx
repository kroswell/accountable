import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { SignInPage } from "./auth/SignInPage";
import {
  type AuthUser,
  initializeAuth,
  signOut,
  subscribeAuth,
} from "./auth/supabase";
import { GlobalSearch } from "./components/ui/GlobalSearch";
import { UserMenu } from "./components/ui/UserMenu";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { PipelinePage } from "./features/pipeline/PipelinePage";
import {
  DealCreateDialog,
  RecordDetailPage,
  RecordListPage,
} from "./features/shared/RecordPages";
import { useTheme } from "./theme/useTheme";

const nav = [
  ["Dashboard", "/"],
  ["Organizations", "/organizations"],
  ["Contacts", "/contacts"],
  ["Deals", "/deals"],
  ["Pipeline", "/pipeline"],
];

export function App() {
  const queryClient = useQueryClient();
  const [addingDeal, setAddingDeal] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeAuth((nextUser) => {
      if (!active) return;
      setUser(nextUser);
      if (!nextUser) {
        queryClient.clear();
      }
    });
    initializeAuth()
      .then((initialUser) => {
        if (!active) return;
        setUser(initialUser);
        setIsAuthReady(true);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setIsAuthReady(true);
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [queryClient]);

  if (!isAuthReady) {
    return (
      <main className="signin-shell">
        <p className="muted">Loading...</p>
      </main>
    );
  }

  if (!user) {
    return <SignInPage />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/">
          Accountable
        </Link>
        <nav aria-label="Primary navigation">
          {nav.map(([label, path]) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <GlobalSearch />
        <button
          className="primary-button top-create"
          onClick={() => setAddingDeal(true)}
        >
          + New deal
        </button>
        <UserMenu
          user={user}
          theme={theme}
          onSelectTheme={setTheme}
          onSignOut={() => {
            void signOut();
          }}
        />
      </header>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route
          path="/organizations"
          element={<RecordListPage kind="organizations" />}
        />
        <Route
          path="/organizations/:id"
          element={<RecordDetailPage kind="organizations" />}
        />
        <Route path="/contacts" element={<RecordListPage kind="contacts" />} />
        <Route
          path="/contacts/:id"
          element={<RecordDetailPage kind="contacts" />}
        />
        <Route path="/deals" element={<RecordListPage kind="deals" />} />
        <Route path="/deals/:id" element={<RecordDetailPage kind="deals" />} />
        <Route path="/pipeline" element={<PipelinePage />} />
        <Route
          path="*"
          element={
            <main className="page">
              <h1>Page not found</h1>
              <Link to="/">Return to dashboard</Link>
            </main>
          }
        />
      </Routes>
      {addingDeal && <DealCreateDialog onClose={() => setAddingDeal(false)} />}
    </div>
  );
}

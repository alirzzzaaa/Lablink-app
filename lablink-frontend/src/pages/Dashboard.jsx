import { useState, useEffect, useRef } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext";

const NAV = [
  {
    to: "/admin", end: true, label: "Dashboard", shortcut: "1",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" />
        <rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" />
      </svg>
    ),
  },
  {
    to: "/admin/labs", label: "Lab Certification", shortcut: "2",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2M6.453 15h11.094M8.5 2h7" />
      </svg>
    ),
  },
  {
    to: "/admin/bookings", label: "Sample Orders", shortcut: "3",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2m4 7h4m-4 5h4m-8-5h.01M8 16h.01" />
      </svg>
    ),
  },
  {
    to: "/admin/users", label: "Researchers", shortcut: "4",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
];

const BREADCRUMB_MAP = {
  "/admin":          "Dashboard",
  "/admin/labs":     "Lab Certification",
  "/admin/bookings": "Sample Orders",
  "/admin/users":    "Researchers",
};

export default function Dashboard() {
  const { fullName, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const mainRef = useRef(null);

  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("admin_sidebar") === "collapsed"; } catch { return false; }
  });

  const [notification, setNotification] = useState(null);

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem("admin_sidebar", next ? "collapsed" : "expanded"); } catch {}
      return next;
    });
  };

  useEffect(() => {
    const handler = (e) => {
      if (e.altKey && e.key === "b") { e.preventDefault(); toggleSidebar(); }
      if (e.altKey && !isNaN(e.key)) {
        const idx = parseInt(e.key) - 1;
        if (NAV[idx]) { e.preventDefault(); navigate(NAV[idx].to); }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [navigate]);

  useEffect(() => { mainRef.current?.focus(); }, [location.pathname]);

  const handleLogout = () => { logout(); navigate("/login"); };

  const initials = fullName?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "A";
  const currentLabel = BREADCRUMB_MAP[location.pathname] || "Page";

  return (
    <div className="flex min-h-screen bg-[#f0f4f8]">

      {/* Skip link */}
      <a href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-[#0a4a3a] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg">
        Skip to main content
      </a>

      {/* ── Sidebar ── */}
      <aside
        role="navigation"
        aria-label="Admin navigation"
        className={`relative flex shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-300 ease-in-out ${collapsed ? "w-[68px]" : "w-64"}`}
      >
        {/* Logo + burger */}
        <div className={`flex items-center border-b border-slate-100 ${collapsed ? "justify-center px-3 py-4" : "justify-between px-4 py-4"}`}>
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl text-white font-black text-base shrink-0"
                style={{ background: "linear-gradient(135deg,#0a4a3a,#10b981)" }}>
                L
              </div>
              <div>
                <div className="font-bold text-slate-900 text-sm leading-tight">LabLink</div>
                <div className="text-[10px] text-slate-400 leading-tight">Admin Console</div>
              </div>
            </div>
          )}
          <button
            onClick={toggleSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={`${collapsed ? "Expand" : "Collapse"} sidebar (Alt+B)`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M3 12h18M3 6h18M3 18h18" />
            </svg>
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 space-y-0.5" aria-label="Admin menu">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={collapsed ? `${item.label} (Alt+${item.shortcut})` : `Alt+${item.shortcut}`}
              aria-label={item.label}
              className={({ isActive }) =>
                `group relative flex items-center rounded-xl transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-teal-400 ${
                  collapsed ? "justify-center px-0 py-2.5 mx-1" : "gap-3 px-3 py-2.5"
                } ${isActive ? "text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`
              }
              style={({ isActive }) => isActive ? { background: "#0a4a3a" } : {}}
            >
              <span className="shrink-0">{item.icon}</span>
              {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
              {collapsed && (
                <span className="pointer-events-none absolute left-full ml-2 z-50 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                  {item.label}
                  <span className="ml-1.5 text-slate-400">Alt+{item.shortcut}</span>
                </span>
              )}
              {!collapsed && (
                <span className="ml-auto text-[10px] text-slate-300 font-mono">⌥{item.shortcut}</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User card + logout */}
        <div className={`border-t border-slate-100 ${collapsed ? "px-2 py-3" : "p-4"}`}>
          {collapsed ? (
            <div className="flex flex-col items-center gap-2">
              <div title={fullName}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-xs font-bold text-white cursor-default">
                {initials}
              </div>
              <button onClick={handleLogout} aria-label="Logout" title="Logout"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-400">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                </svg>
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-3 rounded-xl bg-slate-50 px-3 py-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-sm font-bold text-white">
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-800 truncate">{fullName}</div>
                  <div className="text-xs text-slate-400">Administrator</div>
                </div>
              </div>
              <button onClick={handleLogout}
                aria-label="Logout from LabLink"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-400">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                </svg>
                Logout
              </button>
            </>
          )}
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex flex-1 flex-col min-w-0">

        {/* Top bar */}
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/90 px-6 py-3 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-400">LabLink Admin</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-300">
              <path d="m9 18 6-6-6-6" />
            </svg>
            <span className="font-semibold text-slate-700">{currentLabel}</span>
          </div>
          <div className="flex items-center gap-3">
            <button aria-label="Notifications" title="Notifications"
              className="relative flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-400">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-500" aria-label="Pending actions" />
            </button>
            <button aria-label="Help" title="Help & Documentation"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-400">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01" />
              </svg>
            </button>
            <div className="h-5 w-px bg-slate-200" />
            <span className="text-xs text-slate-500 hidden sm:block">Hi, <span className="font-semibold text-slate-700">{fullName?.split(" ")[0]}</span></span>
          </div>
        </header>

        {/* Inline notification */}
        {notification && (
          <div role="alert" aria-live="polite"
            className={`mx-6 mt-4 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
              notification.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"
            }`}>
            <span>{notification.message}</span>
            <button onClick={() => setNotification(null)} aria-label="Dismiss notification"
              className="ml-auto text-current opacity-60 hover:opacity-100">✕</button>
          </div>
        )}

        {/* Page content */}
        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          aria-label={`${currentLabel} page`}
          className="flex-1 overflow-y-auto focus:outline-none"
        >
          <div className="mx-auto max-w-6xl px-6 py-8">
            <Outlet context={{ setNotification }} />
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-100 bg-white px-6 py-3 text-xs text-slate-400 flex items-center justify-between">
          <span>LabLink Pakistan © {new Date().getFullYear()}</span>
          <span className="hidden sm:block">Press <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-500">Alt+B</kbd> to toggle sidebar</span>
        </footer>
      </div>
    </div>
  );
}

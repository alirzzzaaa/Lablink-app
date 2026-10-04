import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import API_BASE from "../../api";

const STATUS_BADGE = {
  PENDING:   "text-yellow-600 bg-yellow-50 border border-yellow-200",
  APPROVED:  "text-emerald-600 bg-emerald-50 border border-emerald-200",
  REJECTED:  "text-orange-600 bg-orange-50 border border-orange-200",
  REQUESTED: "text-yellow-600 bg-yellow-50 border border-yellow-200",
  TESTING:   "text-blue-600 bg-blue-50 border border-blue-200",
  COMPLETED: "text-emerald-600 bg-emerald-50 border border-emerald-200",
};
const STATUS_LABEL = {
  PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected",
  REQUESTED: "Requested", TESTING: "Active", COMPLETED: "Completed",
};

const BAR_DATA = [
  { month: "Aug", pct: 42 }, { month: "Sep", pct: 65 }, { month: "Oct", pct: 55 },
  { month: "Nov", pct: 80 }, { month: "Dec", pct: 70 }, { month: "Jan", pct: 100 },
];
const PROGRESS_DATA = [
  { label: "Lab Verifications",  pct: 78, color: "#10b981" },
  { label: "Booking Approvals",  pct: 61, color: "#10b981" },
  { label: "User Registrations", pct: 44, color: "#374151" },
  { label: "Reports Generated",  pct: 29, color: "#6b7a8d" },
];

function UsersIcon({ size = 16 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </g>
    </svg>
  );
}
function FlaskIcon({ size = 16 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24">
      <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"
        d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2M6.453 15h11.094M8.5 2h7" />
    </svg>
  );
}
function ClockIcon({ size = 16 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5">
        <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
      </g>
    </svg>
  );
}
function ClipboardIcon({ size = 16 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5">
        <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2m4 7h4m-4 5h4m-8-5h.01M8 16h.01" />
      </g>
    </svg>
  );
}
function ActivityIcon({ size = 16 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24">
      <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  );
}

const STAT_CARDS = [
  { key: "total_users",     label: "Researchers",    badge: "+3",  badgeGreen: true,  Icon: UsersIcon },
  { key: "total_labs",      label: "Certified Labs", badge: "+1",  badgeGreen: true,  Icon: FlaskIcon },
  { key: "pending_labs",    label: "Pending Review", badge: "!",   badgeGreen: false, Icon: ClockIcon },
  { key: "total_bookings",  label: "Total Bookings", badge: "+0%", badgeGreen: true,  Icon: ClipboardIcon },
  { key: "active_bookings", label: "Active Tests",   badge: "+2",  badgeGreen: true,  Icon: ActivityIcon },
];

export default function AdminHome() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [stats, setStats] = useState(null);
  const [recentLabs, setRecentLabs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const h = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${API_BASE}/users/me`, { headers: h }),
      fetch(`${API_BASE}/admin/stats`, { headers: h }),
      fetch(`${API_BASE}/admin/labs`, { headers: h }),
    ]).then(async ([uR, sR, lR]) => {
      if (!uR.ok || !sR.ok) throw new Error("Failed to load dashboard");
      const [u, s] = await Promise.all([uR.json(), sR.json()]);
      const labs = lR.ok ? await lR.json() : [];
      setUserData(u); setStats(s); setRecentLabs(labs.slice(0, 4));
    }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
    </div>
  );
  if (error) return <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  const statValues = {
    total_users: stats?.total_users ?? 0, total_labs: stats?.total_labs ?? 0,
    pending_labs: stats?.pending_labs ?? 0, total_bookings: stats?.total_bookings ?? 0,
    active_bookings: stats?.active_bookings ?? 0,
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-900/20 p-7"
        style={{ background: "linear-gradient(135deg,#1a3a2e 0%,#1e4535 60%,#163320 100%)" }}>
        <div className="pointer-events-none absolute right-0 top-0 h-40 w-80 rounded-full opacity-20"
          style={{ background: "radial-gradient(ellipse at center,#10b981 0%,transparent 70%)", transform: "translate(30%,-30%)" }} />
        <div className="flex items-center gap-2 mb-3">
          <span className="h-2 w-2 rounded-full bg-emerald-400 inline-block" />
          <span className="text-xs font-medium text-emerald-400 tracking-wide">Admin Console Active</span>
        </div>
        <div className="text-2xl font-semibold text-white">Welcome, {userData?.full_name}</div>
        <div className="mt-1 text-sm text-white/60">Oversee lab certifications, researcher accounts, and platform-wide sample operations.</div>
        <div className="mt-4 flex gap-2">
          <span className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/60">Platform Administrator</span>
          <span className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/60">{userData?.email}</span>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-5 gap-4">
        {STAT_CARDS.map((sc) => (
          <div key={sc.key} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                <sc.Icon size={16} />
              </div>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${sc.badgeGreen ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-500"}`}>
                {sc.badge}
              </span>
            </div>
            <div>
              <div className="text-3xl font-semibold text-slate-900">{statValues[sc.key]}</div>
              <div className="mt-1 text-sm text-slate-500">{sc.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="font-semibold text-slate-800">Bookings Over Time</div>
          <div className="text-sm text-slate-500">Last 6 months</div>
          <div className="mt-4 flex items-end gap-2.5 h-28">
            {BAR_DATA.map((b) => (
              <div key={b.month} className="flex flex-1 flex-col items-center gap-1.5 h-full">
                <div className="flex flex-1 w-full items-end">
                  <div className="w-full rounded-t bg-emerald-500/80" style={{ height: `${b.pct}%` }} />
                </div>
                <span className="text-xs text-slate-400">{b.month}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="font-semibold text-slate-800">Platform Activity by Category</div>
          <div className="mt-4 flex flex-col gap-3.5">
            {PROGRESS_DATA.map((p) => (
              <div key={p.label}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-slate-600">{p.label}</span>
                  <span className="font-medium text-slate-800">{p.pct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${p.pct}%`, background: p.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent lab registrations */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-semibold text-slate-800">Recent Lab Registrations</div>
            <div className="text-sm text-slate-500">Latest lab certification requests</div>
          </div>
          <button onClick={() => navigate("/admin/labs")}
            className="text-sm font-medium text-teal-600 hover:underline">
            View all →
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {recentLabs.map((lab) => (
            <div key={lab.id} className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                <FlaskIcon size={15} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-800">{lab.name}</div>
                <div className="text-xs text-slate-400">{lab.techniques?.split(",")[0]} · {lab.city}</div>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[lab.status] || "bg-slate-100 text-slate-600"}`}>
                {STATUS_LABEL[lab.status] || lab.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

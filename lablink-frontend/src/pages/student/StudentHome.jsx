import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import API_BASE from "../../api";

const STATUS_BADGE = {
  REQUESTED:       "text-yellow-600 bg-yellow-50 border border-yellow-200",
  CONFIRMED:       "text-teal-600 bg-teal-50 border border-teal-200",
  SAMPLE_RECEIVED: "text-blue-600 bg-blue-50 border border-blue-200",
  TESTING:         "text-blue-600 bg-blue-50 border border-blue-200",
  REPORT_READY:    "text-teal-600 bg-teal-50 border border-teal-200",
  COMPLETED:       "text-emerald-600 bg-emerald-50 border border-emerald-200",
  CANCELLED:       "text-orange-600 bg-orange-50 border border-orange-200",
};
const STATUS_LABEL = {
  REQUESTED: "Requested", CONFIRMED: "Active", SAMPLE_RECEIVED: "In Transit",
  TESTING: "Testing", REPORT_READY: "Ready", COMPLETED: "Completed", CANCELLED: "Cancelled",
};

function FlaskIcon({ size = 15 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24">
      <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
        d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2M6.453 15h11.094M8.5 2h7" />
    </svg>
  );
}
function MicroscopeIcon({ size = 15 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24">
      <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
        d="M6 18h8M3 22h18m-7 0a7 7 0 1 0 0-14h-1m-4 6h2m-2-2a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Zm3-6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3" />
    </svg>
  );
}
function AtomIcon({ size = 15 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
        <circle cx="12" cy="12" r="1" />
        <path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9c-4.54-4.52-9.87-6.54-11.9-4.5c-2.04 2.03-.02 7.36 4.5 11.9c4.54 4.52 9.87 6.54 11.9 4.5" />
        <path d="M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9c-2.03-2.04-7.36-.02-11.9 4.5c-4.52 4.54-6.54 9.87-4.5 11.9c2.03 2.04 7.36.02 11.9-4.5" />
      </g>
    </svg>
  );
}
function DnaIcon({ size = 15 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24">
      <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
        d="m10 16l1.5 1.5M14 8l-1.5-1.5M15 2c-1.798 1.998-2.518 3.995-2.807 5.993M16.5 10.5l1 1M17 6l-2.891-2.891M2 15c6.667-6 13.333 0 20-6m-2 0l.891.891M3.109 14.109L4 15m2.5-2.5l1 1M7 18l2.891 2.891M9 22c1.798-1.998 2.518-3.995 2.807-5.993" />
    </svg>
  );
}

const BOOKING_ICONS = [FlaskIcon, MicroscopeIcon, AtomIcon, DnaIcon];

const BAR_DATA = [
  { month: "Aug", pct: 37.5 }, { month: "Sep", pct: 68.75 }, { month: "Oct", pct: 52.5 },
  { month: "Nov", pct: 85 },   { month: "Dec", pct: 63.75 }, { month: "Jan", pct: 100 },
];
const PROGRESS_DATA = [
  { label: "Molecular Biology",    pct: 72, color: "#10b981" },
  { label: "Genomics",             pct: 54, color: "#10b981" },
  { label: "Analytical Chemistry", pct: 38, color: "#374151" },
  { label: "Biochemistry",         pct: 21, color: "#6b7a8d" },
];

export default function StudentHome() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const h = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${API_BASE}/users/me`, { headers: h }),
      fetch(`${API_BASE}/student/stats`, { headers: h }),
      fetch(`${API_BASE}/student/bookings`, { headers: h }),
    ]).then(async ([uR, sR, bR]) => {
      if (!uR.ok || !sR.ok || !bR.ok) throw new Error("Failed to load dashboard");
      const [u, s, b] = await Promise.all([uR.json(), sR.json(), bR.json()]);
      setUserData(u); setStats(s); setBookings(b);
    }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-500 border-t-transparent" />
    </div>
  );
  if (error) return <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  const statCards = [
    { label: "Total Bookings",   value: stats?.total_bookings ?? 0,   badge: "+0%",  badgeGreen: true },
    { label: "Active Tests",     value: stats?.active_orders ?? 0,    badge: "+1",   badgeGreen: true },
    { label: "Reports Ready",    value: stats?.completed_orders ?? 0, badge: "—",    badgeGreen: false },
    { label: "Recommendations",  value: 4,                            badge: "+2",   badgeGreen: true },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-900/20 p-7"
        style={{ background: "linear-gradient(135deg,#1a3a2e 0%,#1e4535 60%,#163320 100%)" }}>
        <div className="pointer-events-none absolute right-0 top-0 h-40 w-80 rounded-full opacity-20"
          style={{ background: "radial-gradient(ellipse at center,#10b981 0%,transparent 70%)", transform: "translate(30%,-30%)" }} />
        <div className="flex items-center gap-2 mb-3">
          <span className="h-2 w-2 rounded-full bg-emerald-400 inline-block" />
          <span className="text-xs font-medium text-emerald-400 tracking-wide">Research Portal Active</span>
        </div>
        <div className="text-2xl font-semibold text-white">Welcome, {userData?.full_name}</div>
        <div className="mt-1 text-sm text-white/60">Access certified labs for molecular biology, genomics, and analytical chemistry research.</div>
        <div className="mt-4 flex gap-2">
          <span className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/60">CUI Researcher</span>
          <span className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/60">{userData?.email}</span>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-5">
        {statCards.map((sc) => (
          <div key={sc.label} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                <FlaskIcon size={16} />
              </div>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${sc.badgeGreen ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-500"}`}>
                {sc.badge}
              </span>
            </div>
            <div>
              <div className="text-3xl font-semibold text-slate-900">{sc.value}</div>
              <div className="mt-1 text-sm text-slate-500">{sc.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-2 gap-5">
        {/* Bar chart */}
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

        {/* Progress chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="font-semibold text-slate-800">Lab Usage by Category</div>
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

      {/* Recent bookings */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-semibold text-slate-800">Recent Lab Requests</div>
            <div className="text-sm text-slate-500">Your latest sample submissions</div>
          </div>
          <button onClick={() => navigate("/user/bookings")}
            className="text-sm font-medium text-teal-600 hover:underline">
            View all →
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {bookings.length === 0 ? (
            [
              { name: "BioTech Research Lab",  sub: "PCR · Normal",          status: "REQUESTED",  Icon: FlaskIcon },
              { name: "Genomics Core Lab",      sub: "Sequencing · Priority", status: "TESTING",    Icon: MicroscopeIcon },
              { name: "Chemistry Analysis Lab", sub: "HPLC · Standard",      status: "COMPLETED",  Icon: AtomIcon },
              { name: "Molecular Biology Lab",  sub: "XRD · Normal",         status: "CANCELLED",  Icon: DnaIcon },
            ].map((row, i) => (
              <div key={i} className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                  <row.Icon size={15} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-800">{row.name}</div>
                  <div className="text-xs text-slate-400">{row.sub}</div>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[row.status]}`}>
                  {STATUS_LABEL[row.status]}
                </span>
              </div>
            ))
          ) : (
            bookings.slice(0, 5).map((b, i) => {
              const Icon = BOOKING_ICONS[i % BOOKING_ICONS.length];
              return (
                <div key={b.id} className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                    <Icon size={15} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-800">{b.lab_name}</div>
                    <div className="text-xs text-slate-400">{b.technique} · {b.urgency}</div>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[b.status] || "bg-slate-100 text-slate-600"}`}>
                    {STATUS_LABEL[b.status] || b.status}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

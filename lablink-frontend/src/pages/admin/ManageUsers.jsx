import { useEffect, useState } from "react";
import { useAuth } from "../../AuthContext";
import API_BASE from "../../api";

const COLORS = [
  "from-teal-500 to-emerald-500", "from-violet-500 to-purple-500",
  "from-blue-500 to-cyan-500", "from-amber-400 to-orange-400", "from-rose-500 to-pink-500",
];

export default function ManageUsers() {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/admin/users`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => { if (!r.ok) throw new Error("Failed to load users"); return r.json(); })
      .then(setUsers).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
    </div>
  );
  if (error) return <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  const filtered = users.filter(
    (u) => u.full_name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Researcher Accounts</h2>
        <p className="mt-1 text-sm text-slate-500">{users.length} registered biology and medical researchers on the platform.</p>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" placeholder="Search researcher by name or email..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm outline-none shadow-sm focus:border-violet-400 focus:ring-2 focus:ring-violet-100" />
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-teal-50 border border-teal-100 px-4 py-2.5">
          <div className="h-2 w-2 rounded-full bg-teal-500" />
          <span className="text-sm font-semibold text-teal-700">{filtered.length} researchers</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl bg-white py-12 text-center shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
            <svg className="h-7 w-7 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="mt-3 font-semibold text-slate-700">No researchers found</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
            <div className="grid grid-cols-12 text-xs font-semibold uppercase tracking-widest text-slate-400">
              <span className="col-span-1">#</span>
              <span className="col-span-4">Researcher</span>
              <span className="col-span-4">Institutional Email</span>
              <span className="col-span-2">Institution</span>
              <span className="col-span-1">Role</span>
            </div>
          </div>
          <div className="divide-y divide-slate-50">
            {filtered.map((u, i) => {
              const color = COLORS[i % COLORS.length];
              const initials = u.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
              const institution = u.email.includes("@cui") ? "CUI" : u.email.includes("@nust") ? "NUST" : u.email.includes("@lums") ? "LUMS" : "Other";
              return (
                <div key={u.id} className="grid grid-cols-12 items-center px-5 py-3.5 hover:bg-slate-50 transition">
                  <span className="col-span-1 text-sm text-slate-400">{i + 1}</span>
                  <div className="col-span-4 flex items-center gap-3">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${color} text-xs font-bold text-white shadow-sm`}>
                      {initials}
                    </div>
                    <span className="text-sm font-semibold text-slate-900">{u.full_name}</span>
                  </div>
                  <span className="col-span-4 text-sm text-slate-500">{u.email}</span>
                  <span className="col-span-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">{institution}</span>
                  </span>
                  <span className="col-span-1">
                    <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-semibold text-teal-700">{u.role}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

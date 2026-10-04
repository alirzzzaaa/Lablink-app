import { useEffect, useState } from "react";
import { useAuth } from "../../AuthContext";
import API_BASE from "../../api";

const STATUS_META = {
  PENDING:  { color: "bg-amber-100 text-amber-700 border-amber-200",      dot: "bg-amber-400" },
  APPROVED: { color: "bg-emerald-100 text-emerald-700 border-emerald-200", dot: "bg-emerald-400" },
  REJECTED: { color: "bg-red-100 text-red-700 border-red-200",            dot: "bg-red-400" },
};

export default function ManageLabs() {
  const { token } = useAuth();
  const [labs, setLabs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");

  const load = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/labs`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Failed to load labs");
      setLabs(await res.json());
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [token]);

  const handleAction = async (id, action) => {
    await fetch(`${API_BASE}/admin/labs/${id}/${action}`, {
      method: "PUT", headers: { Authorization: `Bearer ${token}` },
    });
    load();
  };

  if (loading) return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
    </div>
  );
  if (error) return <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  const counts = { ALL: labs.length, PENDING: 0, APPROVED: 0, REJECTED: 0 };
  labs.forEach((l) => { if (counts[l.status] !== undefined) counts[l.status]++; });
  const filtered = filter === "ALL" ? labs : labs.filter((l) => l.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Lab Certification</h2>
          <p className="mt-1 text-sm text-slate-500">Review and certify bio-research laboratory registrations.</p>
        </div>
        {counts.PENDING > 0 && (
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2">
            <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-sm font-semibold text-amber-700">{counts.PENDING} awaiting certification</span>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        {["ALL", "PENDING", "APPROVED", "REJECTED"].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${filter === f ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
            {f === "APPROVED" ? "CERTIFIED" : f}
            <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-xs ${filter === f ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}`}>{counts[f]}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl bg-white py-12 text-center shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
            <svg className="h-7 w-7 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
          </div>
          <p className="mt-3 font-semibold text-slate-700">No labs in this category</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((lab) => {
            const meta = STATUS_META[lab.status] || STATUS_META.PENDING;
            return (
              <div key={lab.id} className="rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-500 shadow-sm">
                      <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-slate-900">{lab.name}</p>
                        <span className={`flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.color}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                          {lab.status === "APPROVED" ? "CERTIFIED" : lab.status}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
                        <span>{lab.city}</span>
                        <span>PKR {lab.price_per_test?.toLocaleString()}/test</span>
                        <span>{lab.turnaround_days} day turnaround</span>
                        <span>Reliability: {lab.reliability_score?.toFixed(1)}/5.0</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {lab.techniques.split(",").map((t) => (
                          <span key={t} className="rounded-full bg-violet-50 border border-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700">{t.trim()}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                  {lab.status === "PENDING" && (
                    <div className="flex shrink-0 flex-col gap-2">
                      <button onClick={() => handleAction(lab.id, "approve")}
                        className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105">
                        Certify
                      </button>
                      <button onClick={() => handleAction(lab.id, "reject")}
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100">
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { useAuth } from "../../AuthContext";
import API_BASE from "../../api";

const STATUS_META = {
  REQUESTED:       { color: "bg-amber-100 text-amber-700",     dot: "bg-amber-400",   label: "Requested" },
  CONFIRMED:       { color: "bg-teal-100 text-teal-700",       dot: "bg-teal-400",    label: "Confirmed" },
  SAMPLE_RECEIVED: { color: "bg-violet-100 text-violet-700",   dot: "bg-violet-400",  label: "Sample Received" },
  TESTING:         { color: "bg-blue-100 text-blue-700",       dot: "bg-blue-400",    label: "In Analysis" },
  REPORT_READY:    { color: "bg-green-100 text-green-700",     dot: "bg-green-400",   label: "Report Ready" },
  COMPLETED:       { color: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-400", label: "Completed" },
  CANCELLED:       { color: "bg-red-100 text-red-700",         dot: "bg-red-400",     label: "Cancelled" },
};

const ALL_STATUSES = ["REQUESTED", "CONFIRMED", "SAMPLE_RECEIVED", "TESTING", "REPORT_READY", "COMPLETED", "CANCELLED"];

export default function AdminBookings() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");

  const load = () => {
    fetch(`${API_BASE}/admin/bookings`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => { if (!r.ok) throw new Error("Failed to load bookings"); return r.json(); })
      .then(setBookings).catch((e) => setError(e.message)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [token]);

  const handleStatusChange = async (id, status) => {
    await fetch(`${API_BASE}/admin/bookings/${id}/status`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  };

  if (loading) return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
    </div>
  );
  if (error) return <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  const filterTabs = ["ALL", "REQUESTED", "CONFIRMED", "TESTING", "COMPLETED", "CANCELLED"];
  const filtered = filter === "ALL" ? bookings : bookings.filter((b) => b.status === filter);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Sample Orders</h2>
        <p className="mt-1 text-sm text-slate-500">Monitor all researcher sample submissions and analysis requests across the platform.</p>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {filterTabs.map((s) => {
          const count = s === "ALL" ? bookings.length : bookings.filter((b) => b.status === s).length;
          const meta = STATUS_META[s];
          return (
            <button key={s} onClick={() => setFilter(s)}
              className={`rounded-xl px-3 py-2.5 text-center transition ${filter === s ? "bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow" : "bg-white text-slate-600 hover:bg-slate-50 shadow-sm"}`}>
              {meta && <div className={`mx-auto mb-1 h-1.5 w-1.5 rounded-full ${filter === s ? "bg-white" : meta.dot}`} />}
              <p className={`text-lg font-black ${filter === s ? "text-white" : "text-slate-900"}`}>{count}</p>
              <p className={`text-[10px] font-medium ${filter === s ? "text-white/80" : "text-slate-400"}`}>
                {s === "ALL" ? "All" : (meta?.label || s)}
              </p>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl bg-white py-12 text-center shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
            <svg className="h-7 w-7 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="mt-3 font-semibold text-slate-700">No sample orders found</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
            <div className="grid grid-cols-12 text-xs font-semibold uppercase tracking-widest text-slate-400">
              <span className="col-span-1">#</span>
              <span className="col-span-3">Laboratory</span>
              <span className="col-span-2">Researcher</span>
              <span className="col-span-2">Technique</span>
              <span className="col-span-1">Priority</span>
              <span className="col-span-2">Status</span>
              <span className="col-span-1">Update</span>
            </div>
          </div>
          <div className="divide-y divide-slate-50">
            {filtered.map((b, i) => {
              const meta = STATUS_META[b.status] || { color: "bg-slate-100 text-slate-600", dot: "bg-slate-400", label: b.status };
              return (
                <div key={b.id} className="grid grid-cols-12 items-center px-5 py-3.5 hover:bg-slate-50 transition">
                  <span className="col-span-1 text-sm text-slate-400">{i + 1}</span>
                  <div className="col-span-3 flex items-center gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 shadow-sm">
                      <svg className="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                      </svg>
                    </div>
                    <span className="text-sm font-semibold text-slate-900 truncate">{b.lab_name}</span>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-slate-700 truncate">{b.student_name}</p>
                    <p className="text-xs text-slate-400 truncate">{b.student_email}</p>
                  </div>
                  <span className="col-span-2 text-sm text-slate-500">{b.technique}</span>
                  <span className="col-span-1">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${b.urgency === "URGENT" ? "bg-red-100 text-red-600" : "bg-slate-100 text-slate-500"}`}>
                      {b.urgency === "URGENT" ? "Urgent" : "Std"}
                    </span>
                  </span>
                  <span className="col-span-2">
                    <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.color}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                  </span>
                  <span className="col-span-1">
                    <select value={b.status} onChange={(e) => handleStatusChange(b.id, e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs outline-none focus:border-violet-400">
                      {ALL_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                    </select>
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

import { useEffect, useState } from "react";
import { useAuth } from "../../AuthContext";
import API_BASE from "../../api";

const STEPS = ["REQUESTED", "CONFIRMED", "SAMPLE_RECEIVED", "TESTING", "REPORT_READY", "COMPLETED"];
const STEP_LABELS = ["Booking Confirmed", "Lab Confirmed", "Sample Received", "Testing in Progress", "Quality Review", "Report Ready"];
const STEP_DESC = [
  "Your booking request has been submitted.",
  "The laboratory has accepted your request.",
  "Sample received at laboratory facility.",
  "Analysis is currently in progress.",
  "Results under review by senior analyst.",
  "Final report is available for download.",
];

const STATUS_META = {
  REQUESTED:       { color: "bg-amber-100 text-amber-700",     label: "Requested" },
  CONFIRMED:       { color: "bg-blue-100 text-blue-700",       label: "Confirmed" },
  SAMPLE_RECEIVED: { color: "bg-violet-100 text-violet-700",   label: "Sample Received" },
  TESTING:         { color: "bg-blue-100 text-blue-800",       label: "Testing in Progress" },
  REPORT_READY:    { color: "bg-green-100 text-green-700",     label: "Report Ready" },
  COMPLETED:       { color: "bg-emerald-100 text-emerald-700", label: "Completed" },
  CANCELLED:       { color: "bg-red-100 text-red-700",         label: "Cancelled" },
};

export default function MyBookings() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE}/student/bookings`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => { if (!r.ok) throw new Error("Failed to load bookings"); return r.json(); })
      .then((data) => { setBookings(data); if (data.length > 0) setSelected(data[0].id); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-500 border-t-transparent" />
    </div>
  );
  if (error) return <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  if (bookings.length === 0) return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">My Orders</h2>
        <p className="mt-1 text-sm text-slate-500">Track your sample from submission to report delivery.</p>
      </div>
      <div className="flex flex-col items-center rounded-2xl bg-white py-20 text-center shadow-sm">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-teal-50">
          <svg className="h-10 w-10 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <p className="mt-4 text-lg font-bold text-slate-700">No orders yet</p>
        <p className="mt-1 text-sm text-slate-400">Go to Find Labs to submit your first sample.</p>
      </div>
    </div>
  );

  const activeBooking = bookings.find((b) => b.id === selected) || bookings[0];
  const stepIdx = STEPS.indexOf(activeBooking.status);
  const meta = STATUS_META[activeBooking.status] || { color: "bg-slate-100 text-slate-600", label: activeBooking.status };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Orders</h2>
          <p className="mt-1 text-sm text-slate-500">Track your sample from submission to report delivery.</p>
        </div>
        <span className="rounded-full bg-teal-100 px-3 py-1 text-sm font-semibold text-teal-700">
          {bookings.length} order{bookings.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Order tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {bookings.map((b) => (
          <button key={b.id} onClick={() => setSelected(b.id)}
            className={`shrink-0 rounded-xl border-2 px-4 py-2.5 text-left transition ${selected === b.id ? "border-[#0a4a3a] text-white" : "border-slate-200 bg-white text-slate-700 hover:border-teal-300"}`}
            style={selected === b.id ? { background: "#0a4a3a" } : {}}>
            <p className="text-sm font-semibold truncate max-w-[160px]">{b.lab_name}</p>
            <p className={`mt-0.5 text-xs ${selected === b.id ? "text-emerald-300" : "text-slate-400"}`}>
              {b.technique} · #{b.id}
            </p>
          </button>
        ))}
      </div>

      {/* Order header */}
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-2xl font-bold text-slate-800">{activeBooking.technique} Analysis</h3>
            <p className="mt-1 text-sm text-slate-500">Order ID: #LAB-{activeBooking.id}</p>
            <div className="mt-2 flex items-center gap-2 text-sm text-slate-600">
              <svg className="h-4 w-4 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
              <span className="font-medium">{activeBooking.lab_name}</span>
            </div>
          </div>
          <span className={`rounded-full px-4 py-2 text-sm font-bold ${meta.color}`}>{meta.label}</span>
        </div>
      </div>

      {/* Timeline */}
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-bold text-slate-800">Order Timeline</h3>
        {activeBooking.status === "CANCELLED" ? (
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700 font-medium">
            This booking was cancelled.
          </div>
        ) : (
          <div className="relative pl-12">
            <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-slate-200" />
            <div className="absolute left-5 top-0 w-0.5 bg-gradient-to-b from-emerald-500 to-teal-500 transition-all"
              style={{ height: stepIdx >= 0 ? `${(stepIdx / (STEPS.length - 1)) * 100}%` : "0%" }} />
            {STEPS.map((step, i) => {
              const done = i < stepIdx;
              const current = i === stepIdx;
              const pending = i > stepIdx;
              return (
                <div key={step} className="relative mb-8 last:mb-0">
                  <div className={`absolute -left-7 flex h-5 w-5 items-center justify-center rounded-full border-4 transition ${
                    current ? "border-[#0a4a3a] bg-[#0a4a3a] shadow-lg shadow-teal-200" :
                    done    ? "border-emerald-500 bg-emerald-500" : "border-slate-300 bg-white"
                  }`}>
                    {done && <svg className="h-2.5 w-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>}
                  </div>
                  <div>
                    <h4 className={`text-base font-semibold ${current ? "text-[#0a4a3a]" : done ? "text-slate-800" : "text-slate-400"}`}>
                      {done ? "✓ " : ""}{STEP_LABELS[i]}
                    </h4>
                    <p className={`mt-0.5 text-xs ${pending ? "text-slate-400" : "text-slate-500"}`}>
                      {pending ? "Pending" : "Completed"}
                    </p>
                    <p className={`mt-1 text-sm leading-relaxed ${pending ? "text-slate-400" : "text-slate-600"}`}>
                      {STEP_DESC[i]}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Details grid */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">Order Details</h3>
          {[
            { label: "Test Type",  value: activeBooking.technique },
            { label: "Priority",   value: activeBooking.urgency },
            { label: "Booking ID", value: `#LAB-${activeBooking.id}` },
            { label: "Laboratory", value: activeBooking.lab_name },
          ].map((row) => (
            <div key={row.label} className="flex justify-between border-b border-slate-100 py-2.5 last:border-0">
              <span className="text-sm text-slate-500">{row.label}</span>
              <span className="text-sm font-semibold text-slate-800">{row.value}</span>
            </div>
          ))}
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">Sample Journey</h3>
          {[
            { label: "Submitted",      value: "Upon booking" },
            { label: "Current Status", value: meta.label },
            { label: "Urgency Level",  value: activeBooking.urgency === "URGENT" ? "Urgent" : "Standard" },
            { label: "Notes",          value: activeBooking.notes || "None" },
          ].map((row) => (
            <div key={row.label} className="flex justify-between border-b border-slate-100 py-2.5 last:border-0">
              <span className="text-sm text-slate-500">{row.label}</span>
              <span className="text-sm font-semibold text-slate-800 max-w-[160px] text-right truncate">{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <button className="flex-1 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white transition"
          style={{ background: "#0a4a3a" }}>
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          Chat with Lab
        </button>
        <button className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-slate-100 py-3 text-sm font-bold text-slate-700 hover:bg-slate-200 transition">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          View Chain of Custody
        </button>
        <button className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-slate-100 py-3 text-sm font-bold text-slate-700 hover:bg-red-50 hover:text-red-600 transition">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          Report Issue
        </button>
      </div>
    </div>
  );
}

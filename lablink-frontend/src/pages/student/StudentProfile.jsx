import { useEffect, useState } from "react";
import { useAuth } from "../../AuthContext";
import API_BASE from "../../api";

const guidelines = [
  { icon: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z", text: "Ensure sample integrity before submission to the lab." },
  { icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z", text: "Cancel bookings at least 24 hours in advance." },
  { icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", text: "Provide accurate technique requirements when booking." },
  { icon: "M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z", text: "Rate and review labs after report delivery." },
  { icon: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z", text: "Contact support for any chain-of-custody concerns." },
];

export default function StudentProfile() {
  const { token } = useAuth();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/users/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => { if (!r.ok) throw new Error("Failed to load profile"); return r.json(); })
      .then(setUserData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-500 border-t-transparent" />
    </div>
  );
  if (error) return <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  const initials = userData?.full_name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Researcher Profile</h2>
        <p className="mt-1 text-sm text-slate-500">Your institutional account and research access details.</p>
      </div>

      {/* Profile card */}
      <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
        <div className="h-24 relative overflow-hidden" style={{ background: "linear-gradient(to right,#0a4a3a,#0d5c47,#0f6b52)" }}>
          <div className="absolute right-6 top-2 h-20 w-20 rounded-full border border-white/10 opacity-40" />
          <div className="absolute right-14 top-6 h-10 w-10 rounded-full border border-white/10 opacity-40" />
        </div>
        <div className="px-6 pb-6">
          <div className="-mt-10 mb-4 flex items-end justify-between">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-2xl font-black text-white shadow-lg border-4 border-white">
              {initials}
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
              Verified Researcher
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-900">{userData?.full_name}</h3>
          <p className="text-sm text-slate-500">{userData?.email}</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {[
              { label: "Account ID",   value: `#${userData?.id}` },
              { label: "Role",         value: userData?.role },
              { label: "Institution",  value: "CUI" },
              { label: "Access Level", value: "Full Research" },
            ].map((row) => (
              <div key={row.label} className="rounded-xl bg-slate-50 px-4 py-3">
                <p className="text-xs text-slate-400">{row.label}</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-800">{row.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Available techniques */}
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">Available Techniques</p>
        <div className="flex flex-wrap gap-2">
          {["HPLC", "PCR", "FTIR", "SEM", "TEM", "XRD", "GC-MS", "DNA Sequencing", "AAS", "ICP-MS"].map((t) => (
            <span key={t} className="rounded-full bg-teal-50 border border-teal-100 px-3 py-1 text-xs font-medium text-teal-700">{t}</span>
          ))}
        </div>
      </div>

      {/* Guidelines */}
      <div className="rounded-2xl p-5 shadow-sm" style={{ background: "linear-gradient(135deg,#0a4a3a,#0d5c47)" }}>
        <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-emerald-300">Lab Usage Guidelines</p>
        <div className="space-y-3">
          {guidelines.map((g, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <svg className="h-3.5 w-3.5 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={g.icon} />
                </svg>
              </div>
              <p className="text-sm text-emerald-100/80 leading-relaxed">{g.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

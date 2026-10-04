import { useState } from "react";
import { useAuth } from "../../AuthContext";
import API_BASE from "../../api";

const TECHNIQUES = ["HPLC", "PCR", "FTIR", "SEM", "TEM", "XRD", "GC-MS", "DNA Sequencing", "AAS", "ICP-MS"];
const RANK_META = [
  { label: "Best Match",  bg: "from-teal-500 to-emerald-500",  ring: "ring-2 ring-teal-200",  bar: "from-teal-500 to-emerald-500" },
  { label: "2nd Choice",  bg: "from-slate-500 to-slate-600",   ring: "",                       bar: "from-slate-400 to-slate-500" },
  { label: "3rd Choice",  bg: "from-violet-500 to-purple-500", ring: "",                       bar: "from-violet-400 to-purple-400" },
];

export default function Recommendations() {
  const { token } = useAuth();
  const [technique, setTechnique] = useState("");
  const [urgency, setUrgency] = useState("NORMAL");
  const [labs, setLabs] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [bookingLab, setBookingLab] = useState(null);
  const [bookTech, setBookTech] = useState("");
  const [bookNotes, setBookNotes] = useState("");
  const [bookLoading, setBookLoading] = useState(false);
  const [bookSuccess, setBookSuccess] = useState("");
  const [bookError, setBookError] = useState("");

  const handleFind = async () => {
    setLoading(true); setError(""); setLabs([]);
    try {
      const p = new URLSearchParams({ urgency });
      if (technique) p.append("technique", technique);
      const res = await fetch(`${API_BASE}/labs/recommended?${p}`);
      if (!res.ok) throw new Error("Failed to load recommendations");
      setLabs(await res.json()); setSearched(true);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const openBook = (lab) => {
    setBookingLab(lab);
    setBookTech(technique || lab.techniques.split(",")[0].trim());
    setBookNotes(""); setBookSuccess(""); setBookError("");
  };

  const submitBook = async () => {
    setBookLoading(true); setBookError("");
    try {
      const res = await fetch(`${API_BASE}/student/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ lab_id: bookingLab.id, technique: bookTech, urgency, notes: bookNotes }),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.detail || "Booking failed"); }
      setBookSuccess("Booking submitted! The lab will confirm shortly.");
    } catch (e) { setBookError(e.message); }
    finally { setBookLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Smart Recommendations</h2>
        <p className="mt-1 text-sm text-slate-500">Get the top 3 best-matched labs ranked by reliability score and urgency.</p>
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Technique needed</label>
            <select value={technique} onChange={(e) => setTechnique(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100">
              <option value="">Any Technique</option>
              {TECHNIQUES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Urgency</label>
            <div className="grid grid-cols-2 gap-2">
              {[{ v: "NORMAL", label: "Normal" }, { v: "URGENT", label: "Urgent" }].map((u) => (
                <button key={u.v} onClick={() => setUrgency(u.v)}
                  className={`flex items-center justify-center rounded-xl border py-2.5 text-sm font-semibold transition ${urgency === u.v ? "border-teal-400 bg-teal-50 text-teal-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}>
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <button onClick={handleFind} disabled={loading}
          className="mt-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 px-6 py-2.5 text-sm font-bold text-white shadow transition hover:brightness-105 disabled:opacity-60">
          {loading ? "Finding best labs..." : "Find Best Labs"}
        </button>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {searched && (
        labs.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl bg-white py-12 text-center shadow-sm">
            <p className="font-semibold text-slate-700">No labs found</p>
            <p className="text-sm text-slate-400">Try a different technique or remove urgency filter.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-3">
            {labs.map((lab, idx) => {
              const rank = RANK_META[idx] || RANK_META[2];
              return (
                <div key={lab.id} className={`relative flex flex-col rounded-2xl bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md overflow-hidden ${rank.ring}`}>
                  <div className={`h-1.5 w-full bg-gradient-to-r ${rank.bar}`} />
                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className={`rounded-full bg-gradient-to-r ${rank.bg} px-2.5 py-0.5 text-[10px] font-bold text-white`}>{rank.label}</span>
                        <p className="mt-2 font-bold text-slate-900">{lab.name}</p>
                        <p className="text-xs text-slate-400">{lab.city}</p>
                      </div>
                      <div className="flex items-center gap-1 rounded-xl bg-amber-50 px-2 py-1">
                        <span className="text-amber-400">★</span>
                        <span className="text-sm font-bold text-amber-700">{lab.reliability_score.toFixed(1)}</span>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {lab.techniques.split(",").map((t) => (
                        <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{t.trim()}</span>
                      ))}
                    </div>
                    <div className="mt-3 flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <span>PKR {lab.price_per_test.toLocaleString()}</span>
                      <span>{lab.turnaround_days} day{lab.turnaround_days !== 1 ? "s" : ""}</span>
                    </div>
                    <button onClick={() => openBook(lab)}
                      className={`mt-4 w-full rounded-xl bg-gradient-to-r ${rank.bg} py-2.5 text-sm font-bold text-white shadow transition hover:brightness-105`}>
                      Book Now
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Booking modal */}
      {bookingLab && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-teal-500 to-emerald-500 px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-teal-100">Booking Request</p>
                <h3 className="font-bold text-white">{bookingLab.name}</h3>
              </div>
              <button onClick={() => setBookingLab(null)} className="rounded-xl bg-white/20 p-2 text-white hover:bg-white/30">✕</button>
            </div>
            <div className="p-6">
              {bookSuccess ? (
                <div className="flex flex-col items-center py-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
                    <svg className="h-8 w-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <p className="mt-3 font-semibold text-slate-900">Booking Submitted!</p>
                  <p className="mt-1 text-sm text-slate-500">{bookSuccess}</p>
                  <button onClick={() => setBookingLab(null)} className="mt-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 px-6 py-2 text-sm font-bold text-white">Done</button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Technique</label>
                    <select value={bookTech} onChange={(e) => setBookTech(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-400">
                      {bookingLab.techniques.split(",").map((t) => <option key={t} value={t.trim()}>{t.trim()}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Notes (optional)</label>
                    <textarea rows={3} value={bookNotes} onChange={(e) => setBookNotes(e.target.value)}
                      placeholder="Sample details, special requirements..."
                      className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-400" />
                  </div>
                  {bookError && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600">{bookError}</p>}
                  <div className="flex gap-3">
                    <button onClick={() => setBookingLab(null)} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
                    <button onClick={submitBook} disabled={bookLoading}
                      className="flex-1 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 py-2.5 text-sm font-bold text-white shadow hover:brightness-105 disabled:opacity-60">
                      {bookLoading ? "Submitting..." : "Confirm Booking"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import { useAuth } from "../../AuthContext";
import API_BASE from "../../api";

const TECHNIQUES = ["HPLC", "PCR", "FTIR", "SEM", "TEM", "XRD", "GC-MS", "DNA Sequencing", "AAS", "ICP-MS"];
const CITIES = ["Lahore", "Karachi", "Islamabad", "Faisalabad", "Peshawar", "Quetta"];

function BookingModal({ lab, onClose, token }) {
  const [technique, setTechnique] = useState(lab.techniques.split(",")[0].trim());
  const [urgency, setUrgency] = useState("NORMAL");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API_BASE}/student/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ lab_id: lab.id, technique, urgency, notes }),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.detail || "Booking failed"); }
      setSuccess(true);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between"
          style={{ background: "linear-gradient(to right,#0a4a3a,#0f6b52)" }}>
          <div>
            <p className="text-xs text-emerald-300">Booking Request</p>
            <h3 className="text-lg font-bold text-white">{lab.name}</h3>
          </div>
          <button onClick={onClose} className="rounded-lg bg-white/20 px-3 py-1.5 text-sm text-white hover:bg-white/30">✕</button>
        </div>
        <div className="p-6">
          {success ? (
            <div className="flex flex-col items-center py-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
                <svg className="h-8 w-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="mt-3 text-lg font-bold text-slate-900">Booking Submitted!</p>
              <p className="mt-1 text-sm text-slate-500">The lab will confirm your request shortly.</p>
              <button onClick={onClose} className="mt-5 rounded-lg px-8 py-2.5 text-sm font-bold text-white"
                style={{ background: "#0a4a3a" }}>Done</button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Technique</label>
                <select value={technique} onChange={(e) => setTechnique(e.target.value)}
                  className="w-full rounded-lg border-2 border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500">
                  {lab.techniques.split(",").map((t) => <option key={t} value={t.trim()}>{t.trim()}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Priority</label>
                <div className="grid grid-cols-2 gap-2">
                  {[{ v: "NORMAL", label: "Standard" }, { v: "URGENT", label: "Urgent" }].map((u) => (
                    <button key={u.v} type="button" onClick={() => setUrgency(u.v)}
                      className={`rounded-lg border-2 py-2.5 text-sm font-semibold transition ${urgency === u.v ? "border-teal-500 bg-teal-50 text-teal-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}>
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Notes (optional)</label>
                <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)}
                  placeholder="Sample type, quantity, special requirements..."
                  className="w-full resize-none rounded-lg border-2 border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500" />
              </div>
              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
              <div className="flex gap-3 pt-1">
                <button onClick={onClose} className="flex-1 rounded-lg border-2 border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
                <button onClick={submit} disabled={loading}
                  className="flex-1 rounded-lg py-2.5 text-sm font-bold text-white disabled:opacity-60"
                  style={{ background: "#0a4a3a" }}>
                  {loading ? "Submitting..." : "Confirm Booking"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SearchLabs() {
  const { token } = useAuth();
  const [searchText, setSearchText] = useState("");
  const [city, setCity] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [maxDays, setMaxDays] = useState("");
  const [minScore, setMinScore] = useState("");
  const [labs, setLabs] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [bookingLab, setBookingLab] = useState(null);
  const [favorites, setFavorites] = useState([]);

  const handleSearch = async (e) => {
    e?.preventDefault(); setLoading(true); setError(""); setLabs([]);
    try {
      const p = new URLSearchParams();
      if (searchText) p.append("technique", searchText);
      if (city) p.append("city", city);
      if (maxPrice) p.append("max_price", maxPrice);
      if (maxDays) p.append("max_days", maxDays);
      const res = await fetch(`${API_BASE}/labs?${p}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Search failed");
      let data = await res.json();
      if (minScore) data = data.filter((l) => l.reliability_score >= parseFloat(minScore));
      setLabs(data); setSearched(true);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const toggleFav = (id) => setFavorites((f) => f.includes(id) ? f.filter((x) => x !== id) : [...f, id]);

  return (
    <div>
      {/* Search bar */}
      <div className="rounded-2xl bg-white p-6 shadow-sm mb-6">
        <h2 className="mb-4 text-xl font-bold text-slate-800">Find Laboratories</h2>
        <form onSubmit={handleSearch}>
          <div className="flex gap-3 mb-4">
            <input type="text" value={searchText} onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search for tests (HPLC, PCR, FTIR, SEM...)"
              className="flex-1 rounded-lg border-2 border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500 transition" />
            <button type="submit" disabled={loading}
              className="rounded-lg px-8 py-3 text-sm font-bold text-white disabled:opacity-60 transition"
              style={{ background: "#0a4a3a" }}>
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-600">City</label>
              <select value={city} onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg border-2 border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500">
                <option value="">All Cities</option>
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-600">Max Price (PKR)</label>
              <input type="number" placeholder="e.g. 5000" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full rounded-lg border-2 border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-600">Max Delivery Days</label>
              <select value={maxDays} onChange={(e) => setMaxDays(e.target.value)}
                className="w-full rounded-lg border-2 border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500">
                <option value="">Any</option>
                <option value="1">1 day</option>
                <option value="3">1–3 days</option>
                <option value="7">4–7 days</option>
              </select>
            </div>
          </div>
        </form>
      </div>

      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="flex gap-6">
        {/* Sidebar */}
        <aside className="w-60 shrink-0">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h3 className="mb-5 text-base font-bold text-slate-800">Advanced Filters</h3>
            <div className="mb-5">
              <h4 className="mb-3 text-sm font-semibold text-slate-600">Reliability Score</h4>
              <div className="space-y-2.5">
                {[{ label: "4.5+ ★★★★★", val: "4.5" }, { label: "4.0 – 4.5 ★★★★", val: "4.0" }, { label: "3.5 – 4.0 ★★★", val: "3.5" }].map((r) => (
                  <label key={r.val} className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
                    <input type="radio" name="score" value={r.val} checked={minScore === r.val}
                      onChange={() => setMinScore(minScore === r.val ? "" : r.val)} className="accent-teal-600" />
                    {r.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="mb-5">
              <h4 className="mb-3 text-sm font-semibold text-slate-600">Technique</h4>
              <div className="space-y-2">
                {TECHNIQUES.slice(0, 6).map((t) => (
                  <label key={t} className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
                    <input type="checkbox" checked={searchText === t}
                      onChange={() => setSearchText(searchText === t ? "" : t)} className="accent-teal-600" />
                    {t}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <h4 className="mb-3 text-sm font-semibold text-slate-600">Lab Type</h4>
              <div className="space-y-2">
                {["University Labs", "Private Labs", "Research Centers"].map((t) => (
                  <label key={t} className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
                    <input type="checkbox" className="accent-teal-600" /> {t}
                  </label>
                ))}
              </div>
            </div>
            {searched && (
              <button onClick={handleSearch}
                className="mt-5 w-full rounded-lg py-2.5 text-sm font-bold text-white"
                style={{ background: "#0a4a3a" }}>
                Apply Filters
              </button>
            )}
          </div>
        </aside>

        {/* Results */}
        <div className="flex-1">
          {searched ? (
            <>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-800">
                  {labs.length} Laborator{labs.length !== 1 ? "ies" : "y"} Found
                </h2>
                <select className="rounded-lg border-2 border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500">
                  <option>Sort by: Best Match</option>
                  <option>Highest Rating</option>
                  <option>Lowest Price</option>
                  <option>Fastest Delivery</option>
                </select>
              </div>

              {labs.length === 0 ? (
                <div className="flex flex-col items-center rounded-2xl bg-white py-16 text-center shadow-sm">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                    <svg className="h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <p className="mt-3 text-lg font-bold text-slate-700">No labs found</p>
                  <p className="mt-1 text-sm text-slate-400">Try adjusting your search or filters</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {labs.map((lab) => (
                    <div key={lab.id} className="rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-xl font-bold text-slate-800">{lab.name}</h3>
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-700">✓ Verified</span>
                            <span className="text-sm text-slate-500">{lab.city}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0 ml-4">
                          <div className="text-4xl font-black" style={{ color: "#0a4a3a" }}>{lab.reliability_score.toFixed(1)}</div>
                          <div className="text-amber-400 text-lg">{"★".repeat(Math.round(lab.reliability_score))}</div>
                          <div className="text-xs text-slate-400">reliability score</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-4 border-t border-b border-slate-100 py-4 mb-4">
                        <div className="text-center">
                          <p className="text-xs text-slate-500 mb-1">Price / Test</p>
                          <p className="text-lg font-bold text-slate-800">PKR {lab.price_per_test.toLocaleString()}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500 mb-1">Delivery Time</p>
                          <p className="text-lg font-bold text-slate-800">{lab.turnaround_days} day{lab.turnaround_days !== 1 ? "s" : ""}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500 mb-1">Techniques</p>
                          <p className="text-lg font-bold text-slate-800">{lab.techniques.split(",").length}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-500 mb-1">Calibration</p>
                          <p className="text-lg font-bold text-emerald-600">✓ Current</p>
                        </div>
                      </div>

                      <div className="mb-4 flex flex-wrap gap-1.5">
                        {lab.techniques.split(",").map((t) => (
                          <span key={t} className="rounded-full bg-teal-50 border border-teal-100 px-2.5 py-0.5 text-xs font-medium text-teal-700">{t.trim()}</span>
                        ))}
                      </div>

                      <div className="flex gap-3">
                        <button onClick={() => setBookingLab(lab)}
                          className="flex-1 rounded-lg py-2.5 text-sm font-bold text-white transition"
                          style={{ background: "#0a4a3a" }}>
                          Book Now
                        </button>
                        <button className="rounded-lg bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200 transition">
                          Compare
                        </button>
                        <button onClick={() => toggleFav(lab.id)}
                          className={`rounded-lg border-2 px-4 py-2.5 text-lg transition ${favorites.includes(lab.id) ? "border-red-300 bg-red-50 text-red-500" : "border-slate-200 text-slate-400 hover:border-red-200 hover:text-red-400"}`}>
                          ♥
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center rounded-2xl bg-white py-20 text-center shadow-sm">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-teal-50">
                <svg className="h-10 w-10 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <p className="mt-4 text-lg font-bold text-slate-700">Search for Laboratories</p>
              <p className="mt-1 text-sm text-slate-400">Enter a technique or city above to find verified labs</p>
            </div>
          )}
        </div>
      </div>

      {bookingLab && <BookingModal lab={bookingLab} onClose={() => setBookingLab(null)} token={token} />}
    </div>
  );
}

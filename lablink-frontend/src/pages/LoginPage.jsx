import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import API_BASE from "../api";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setIsLoading(true);
    try {
      const formData = new URLSearchParams();
      formData.append("username", email);
      formData.append("password", password);
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString(),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const msg = data.detail || "Login failed";
        throw new Error(
          msg === "No account found with this email" ? "No account found with this email address." :
          msg === "Incorrect password" ? "Incorrect password. Please try again." : msg
        );
      }
      const data = await res.json();
      const role = (data.role || "").toUpperCase();
      if (isAdminLogin && role !== "ADMIN") throw new Error("This account is not an admin.");
      if (!isAdminLogin && role !== "STUDENT") throw new Error("This account is not a student.");
      login(data.access_token, role, data.full_name);
      navigate(role === "ADMIN" ? "/admin" : "/user");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally { setIsLoading(false); }
  };

  return (
    <div className="flex min-h-screen">

      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[52%] flex-col justify-between bg-gradient-to-br from-[#0a4a3a] via-[#0d5c47] to-[#0f6b52] p-12 relative overflow-hidden">
        <div className="absolute top-[-80px] left-[-80px] h-[320px] w-[320px] rounded-full border border-white/10" />
        <div className="absolute top-[-40px] left-[-40px] h-[220px] w-[220px] rounded-full border border-white/10" />
        <div className="absolute bottom-[-100px] right-[-100px] h-[400px] w-[400px] rounded-full border border-white/10" />
        <div className="absolute bottom-[-60px] right-[-60px] h-[280px] w-[280px] rounded-full border border-white/10" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full border border-white/5" />
        {["top-[15%] left-[20%]", "top-[30%] left-[70%]", "top-[60%] left-[15%]", "top-[75%] left-[60%]", "top-[45%] left-[45%]", "top-[20%] left-[55%]"].map((pos, i) => (
          <div key={i} className={`absolute ${pos} h-2 w-2 rounded-full bg-emerald-400/40`} />
        ))}

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
          </div>
          <div>
            <span className="text-lg font-bold text-white">LabLink</span>
            <p className="text-[11px] text-emerald-300">Pakistan Bio-Research Network</p>
          </div>
        </div>

        <div className="relative z-10">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-400/20 px-3 py-1">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium text-emerald-300">Verified Research Platform</span>
          </div>
          <h1 className="mt-3 text-4xl font-black leading-tight text-white">
            Your Gateway to<br />
            <span className="text-emerald-300">Certified Bio-Labs</span>
          </h1>
          <p className="mt-4 text-base text-emerald-100/80 leading-relaxed">
            Connect with Pakistan's top molecular biology, genomics, and analytical chemistry laboratories for your research needs.
          </p>
          <div className="mt-8 space-y-3">
            {[
              { icon: "M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18", title: "PCR · HPLC · DNA Sequencing", desc: "Access 10+ analytical techniques" },
              { icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4", title: "Sample Chain-of-Custody", desc: "Track from collection to report" },
              { icon: "M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z", title: "Reliability Scores", desc: "Peer-reviewed lab ratings" },
            ].map((f) => (
              <div key={f.title} className="flex items-center gap-3 rounded-2xl bg-white/8 px-4 py-3 backdrop-blur-sm border border-white/10">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20">
                  <svg className="h-4 w-4 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={f.icon} />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{f.title}</p>
                  <p className="text-xs text-emerald-200/70">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-xs text-emerald-300/60">Serving CUI, NUST, LUMS, UET & 20+ universities</p>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 items-center justify-center bg-[#f8fafc] px-6 py-12 lg:px-14">
        <div className="w-full max-w-md">

          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
            </div>
            <span className="text-xl font-black text-slate-900">LabLink</span>
          </div>

          <div className="mb-1 text-xs font-semibold uppercase tracking-widest text-teal-600">Research Portal</div>
          <h2 className="text-2xl font-bold text-slate-900">
            {isAdminLogin ? "Administrator Access" : "Sign in to your account"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isAdminLogin ? "Manage labs, users and platform operations." : "Access your lab bookings and research tools."}
          </p>

          <div className="mt-6 flex rounded-xl bg-slate-200/60 p-1">
            {[{ label: "Student / Researcher", value: false }, { label: "Administrator", value: true }].map((t) => (
              <button key={t.label} type="button"
                onClick={() => { setIsAdminLogin(t.value); setError(""); }}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${isAdminLogin === t.value ? "bg-white text-slate-900 shadow" : "text-slate-500 hover:text-slate-700"}`}>
                {t.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
              <svg className="mt-0.5 h-4 w-4 shrink-0 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Institutional Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder={isAdminLogin ? "admin@lablink.pk" : "you@cui.edu.pk"}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-50 shadow-sm" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} value={password}
                  onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-50 shadow-sm" />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {showPassword
                      ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      : <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></>
                    }
                  </svg>
                </button>
              </div>
            </div>

            <button type="submit" disabled={isLoading}
              className="w-full rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 py-3 text-sm font-bold text-white shadow-lg shadow-teal-100 transition hover:brightness-105 disabled:opacity-60">
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Authenticating...
                </span>
              ) : "Sign In"}
            </button>
          </form>

          <div className="mt-6 rounded-xl bg-teal-50 border border-teal-100 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-teal-700">Demo Credentials</p>
            <div className="space-y-1 text-xs text-slate-600">
              <p><span className="font-medium text-slate-700">Student:</span> <span className="font-mono">sara@cui.edu.pk</span> / <span className="font-mono">sara123</span></p>
              <p><span className="font-medium text-slate-700">Admin:</span> <span className="font-mono">admin@lablink.pk</span> / <span className="font-mono">admin123</span></p>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            Don't have an account?{" "}
            <Link to="/register" className="font-semibold text-teal-600 hover:underline">Sign up</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

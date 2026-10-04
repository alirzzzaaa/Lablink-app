import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import API_BASE from "../api";

const LeftPanel = () => (
  <div className="hidden lg:flex lg:w-[52%] flex-col justify-between bg-gradient-to-br from-[#0a4a3a] via-[#0d5c47] to-[#0f6b52] p-12 relative overflow-hidden">
    <div className="absolute top-[-80px] left-[-80px] h-[320px] w-[320px] rounded-full border border-white/10" />
    <div className="absolute bottom-[-100px] right-[-100px] h-[400px] w-[400px] rounded-full border border-white/10" />
    {["top-[15%] left-[20%]", "top-[30%] left-[70%]", "top-[60%] left-[15%]", "top-[75%] left-[60%]"].map((pos, i) => (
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
        <span className="text-xs font-medium text-emerald-300">Join the Research Network</span>
      </div>
      <h1 className="mt-3 text-4xl font-black leading-tight text-white">
        Start Your<br /><span className="text-emerald-300">Research Journey</span>
      </h1>
      <p className="mt-4 text-base text-emerald-100/80 leading-relaxed">
        Create your researcher account and get instant access to Pakistan's top certified bio-labs.
      </p>
    </div>
    <p className="relative z-10 text-xs text-emerald-300/60">Serving CUI, NUST, LUMS, UET & 20+ universities</p>
  </div>
);

export default function RegisterPage() {
  const navigate = useNavigate();

  // Step 1 state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Step 2 state
  const [step, setStep] = useState(1); // 1 = form, 2 = otp
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const otpRefs = useRef([]);

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Step 1 — send OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) { setError("Passwords do not match."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, email, password, role: "STUDENT" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Failed to send OTP");
      setStep(2);
      startResendTimer();
    } catch (err) {
      setError(err.message);
    } finally { setIsLoading(false); }
  };

  // Step 2 — verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    const otpCode = otp.join("");
    if (otpCode.length < 6) { setError("Please enter the complete 6-digit code."); return; }
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: otpCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Verification failed");
      navigate("/login", { state: { registered: true } });
    } catch (err) {
      setError(err.message);
    } finally { setIsLoading(false); }
  };

  const handleOtpChange = (i, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[i] = val.slice(-1);
    setOtp(next);
    if (val && i < 5) otpRefs.current[i + 1]?.focus();
  };

  const handleOtpKeyDown = (i, e) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
  };

  const handleResend = async () => {
    setError(""); setOtp(["", "", "", "", "", ""]);
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, email, password, role: "STUDENT" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Failed to resend OTP");
      startResendTimer();
    } catch (err) { setError(err.message); }
    finally { setIsLoading(false); }
  };

  const startResendTimer = () => {
    setResendTimer(60);
    const interval = setInterval(() => {
      setResendTimer((t) => { if (t <= 1) { clearInterval(interval); return 0; } return t - 1; });
    }, 1000);
  };

  const ErrorBox = () => error ? (
    <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
      <svg className="mt-0.5 h-4 w-4 shrink-0 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
      <span>{error}</span>
    </div>
  ) : null;

  return (
    <div className="flex min-h-screen">
      <LeftPanel />

      <div className="flex flex-1 items-center justify-center bg-[#f8fafc] px-6 py-12 lg:px-14">
        <div className="w-full max-w-md">

          {/* Step indicator */}
          <div className="mb-6 flex items-center gap-3">
            {[1, 2].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${step >= s ? "bg-teal-600 text-white" : "bg-slate-200 text-slate-400"}`}>
                  {step > s ? "✓" : s}
                </div>
                <span className={`text-xs font-medium ${step >= s ? "text-teal-600" : "text-slate-400"}`}>
                  {s === 1 ? "Your Details" : "Verify Email"}
                </span>
                {s < 2 && <div className={`h-px w-8 ${step > s ? "bg-teal-400" : "bg-slate-200"}`} />}
              </div>
            ))}
          </div>

          {step === 1 ? (
            <>
              <div className="mb-1 text-xs font-semibold uppercase tracking-widest text-teal-600">Step 1 of 2</div>
              <h2 className="text-2xl font-bold text-slate-900">Create your account</h2>
              <p className="mt-1 text-sm text-slate-500">We'll send a verification code to your email.</p>

              <ErrorBox />

              <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Full Name</label>
                  <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ali Raza" required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-50 shadow-sm" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Institutional Email</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@cui.edu.pk" required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-50 shadow-sm" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
                  <div className="relative">
                    <input type={showPassword ? "text" : "password"} value={password}
                      onChange={(e) => setPassword(e.target.value)} placeholder="Min. 6 characters" required
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-11 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-50 shadow-sm" />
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
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Confirm Password</label>
                  <input type={showPassword ? "text" : "password"} value={confirm}
                    onChange={(e) => setConfirm(e.target.value)} placeholder="Re-enter password" required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-50 shadow-sm" />
                </div>
                <button type="submit" disabled={isLoading}
                  className="w-full rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 py-3 text-sm font-bold text-white shadow-lg shadow-teal-100 transition hover:brightness-105 disabled:opacity-60">
                  {isLoading
                    ? <span className="flex items-center justify-center gap-2"><svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>Sending code...</span>
                    : "Send Verification Code →"}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-1 text-xs font-semibold uppercase tracking-widest text-teal-600">Step 2 of 2</div>
              <h2 className="text-2xl font-bold text-slate-900">Verify your email</h2>
              <p className="mt-1 text-sm text-slate-500">
                We sent a 6-digit code to <span className="font-semibold text-slate-700">{email}</span>
              </p>

              <ErrorBox />

              <form onSubmit={handleVerifyOtp} className="mt-6">
                <label className="mb-3 block text-sm font-medium text-slate-700">Enter verification code</label>
                <div className="flex gap-3 justify-between">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => (otpRefs.current[i] = el)}
                      type="text" inputMode="numeric" maxLength={1} value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      className="h-14 w-12 rounded-xl border-2 border-slate-200 bg-white text-center text-xl font-bold text-slate-900 outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-50 shadow-sm"
                    />
                  ))}
                </div>

                <button type="submit" disabled={isLoading}
                  className="mt-6 w-full rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 py-3 text-sm font-bold text-white shadow-lg shadow-teal-100 transition hover:brightness-105 disabled:opacity-60">
                  {isLoading
                    ? <span className="flex items-center justify-center gap-2"><svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>Verifying...</span>
                    : "Verify & Create Account"}
                </button>
              </form>

              <div className="mt-4 flex items-center justify-between text-sm">
                <button onClick={() => { setStep(1); setError(""); setOtp(["","","","","",""]); }}
                  className="text-slate-500 hover:text-slate-700">← Change email</button>
                <button onClick={handleResend} disabled={resendTimer > 0 || isLoading}
                  className="font-semibold text-teal-600 hover:underline disabled:text-slate-400 disabled:no-underline">
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend code"}
                </button>
              </div>
            </>
          )}

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-teal-600 hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

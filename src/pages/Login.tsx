import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, User, ArrowLeft, AlertCircle, Loader2, LogIn } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageSelector } from '../components/LanguageSelector';

const SHEETDB_URL = 'https://sheetdb.io/api/v1/reprx64p44rlx';

export interface TarrakoUserSession {
  usuari: string;
  nom: string;
  empresa: string;
  rol: string;
}

export const Login: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [usuari, setUsuari] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    const cleanUser = usuari.trim();
    const cleanPass = password.trim();

    if (!cleanUser || !cleanPass) {
      setErrorMsg(t.login.errorInvalid);
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const url = `${SHEETDB_URL}/search?sheet=usuaris&usuari=${encodeURIComponent(
        cleanUser
      )}&password=${encodeURIComponent(cleanPass)}`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      if (Array.isArray(data) && data.length > 0) {
        const row = data[0] as Record<string, unknown>;
        const userSession: TarrakoUserSession = {
          usuari: String(row.usuari ?? cleanUser),
          nom: String(row.nom ?? cleanUser),
          empresa: String(row.empresa ?? ''),
          rol: String(row.rol ?? 'client'),
        };
        localStorage.setItem('tarrako_user', JSON.stringify(userSession));
        navigate('/dashboard');
      } else {
        setErrorMsg(t.login.errorInvalid);
      }
    } catch {
      setErrorMsg(t.login.errorConnection);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#070B14] text-slate-100 flex flex-col font-sans selection:bg-[#DC2626] selection:text-white relative overflow-hidden">
      {/* Top accent line */}
      <div className="h-[2px] w-full bg-gradient-to-r from-[#DC2626] via-[#3B5B85] to-[#DC2626]" />

      {/* Subtle corporate radial glow */}
      <div
        className="absolute inset-0 pointer-events-none opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 15%, rgba(59, 91, 133, 0.28), transparent 55%), radial-gradient(circle at 80% 85%, rgba(220, 38, 38, 0.16), transparent 50%)',
        }}
      />

      {/* Minimal top bar */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 text-[#DC2626] group-hover:-translate-x-0.5 transition-transform" />
          <span>{t.login.backHome}</span>
        </Link>

        <LanguageSelector />
      </div>

      {/* Centered Login Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-[#0b1120] border border-[#3B5B85]/40 rounded-2xl p-6 sm:p-8 shadow-2xl shadow-black/70">
          {/* Logo Header */}
          <div className="flex flex-col items-center text-center mb-7">
            <div className="flex items-center gap-2.5 mb-4">
              <img
                src="/assets/aistudio/tarrako_freight_logo_tight.png"
                alt="TARRAKO FREIGHT"
                className="h-8 w-auto object-contain shrink-0"
              />
              <div className="flex flex-col text-left">
                <span className="font-extrabold text-base tracking-wide text-white leading-tight">
                  TARRAKO <span className="text-[#DC2626] font-semibold">FREIGHT</span>
                </span>
                <span className="text-[9px] text-slate-400 font-mono tracking-wider">
                  {t.nav.sublabelPort}
                </span>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#3B5B85]/20 border border-[#3B5B85]/50 text-blue-200 text-[11px] font-mono mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
              <span>{t.login.badge}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {t.login.title}
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-slate-400 leading-relaxed">
              {t.login.subtitle}
            </p>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-950/80 border border-[#DC2626]/60 text-red-200 text-xs sm:text-sm flex items-center gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
              <span className="font-semibold">{errorMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-usuari"
                className="block text-xs font-semibold text-slate-300 mb-1.5 font-mono uppercase tracking-wider"
              >
                {t.login.usernameLabel}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-usuari"
                  type="text"
                  autoComplete="username"
                  required
                  value={usuari}
                  onChange={(e) => setUsuari(e.target.value)}
                  placeholder={t.login.usernamePlaceholder}
                  disabled={isLoading}
                  className="w-full bg-[#070B14] text-white rounded-xl pl-10 pr-4 py-3 border border-slate-700 focus:border-[#3B5B85] focus:outline-none text-sm placeholder-slate-500 transition-colors disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-300 mb-1.5 font-mono uppercase tracking-wider"
              >
                {t.login.passwordLabel}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.login.passwordPlaceholder}
                  disabled={isLoading}
                  className="w-full bg-[#070B14] text-white rounded-xl pl-10 pr-4 py-3 border border-slate-700 focus:border-[#3B5B85] focus:outline-none text-sm font-mono placeholder-slate-500 transition-colors disabled:opacity-60"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-[#DC2626] hover:bg-red-500 active:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-red-950/60 flex items-center justify-center gap-2 transition-all cursor-pointer border border-red-400/50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.login.btnChecking}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>{t.login.btnSubmit}</span>
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

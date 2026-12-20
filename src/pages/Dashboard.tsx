import React, { useState, useEffect, useMemo } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import {
  LogOut,
  User,
  Building2,
  Shield,
  Package,
  Search,
  FileText,
  FileDown,
  MessageSquare,
  Users,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Receipt,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageSelector } from '../components/LanguageSelector';
import { SpecSheetModal, ServiceCardData } from '../components/SpecSheetModal';
import type { TarrakoUserSession } from './Login';

const SHEETDB_URL = 'https://sheetdb.io/api/v1/reprx64p44rlx';

interface ShipmentRow {
  tracking_code?: string;
  code?: string;
  codi?: string;
  client?: string;
  customer?: string;
  cliente?: string;
  empresa?: string;
  company?: string;
  origin?: string;
  origen?: string;
  destination?: string;
  desti?: string;
  destino?: string;
  location?: string;
  ubicacio?: string;
  ubicacion?: string;
  eta?: string;
  estimated_arrival?: string;
  arribada?: string;
  status?: string;
  estat?: string;
  estado?: string;
  [key: string]: string | undefined;
}

interface SheetUserRow {
  usuari?: string;
  nom?: string;
  empresa?: string;
  rol?: string;
}

function readStoredUser(): TarrakoUserSession | null {
  try {
    const raw = localStorage.getItem('tarrako_user');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TarrakoUserSession>;
    if (!parsed || typeof parsed !== 'object' || (!parsed.usuari && !parsed.nom)) {
      return null;
    }
    return {
      usuari: String(parsed.usuari ?? ''),
      nom: String(parsed.nom ?? parsed.usuari ?? ''),
      empresa: String(parsed.empresa ?? ''),
      rol: String(parsed.rol ?? 'client'),
    };
  } catch {
    return null;
  }
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function getRoleBadgeStyle(role: string): string {
  const norm = normalizeText(role);
  if (norm === 'administrador' || norm === 'admin') {
    return 'bg-[#DC2626]/20 text-red-300 border-[#DC2626]/60';
  }
  if (norm === 'treballador' || norm === 'trabajador' || norm === 'worker') {
    return 'bg-slate-700/60 text-slate-200 border-slate-500/60';
  }
  return 'bg-[#3B5B85]/30 text-blue-200 border-[#3B5B85]/70';
}

function getStatusBadgeStyle(status: string): string {
  const norm = normalizeText(status);
  if (norm.includes('lliurat') || norm.includes('entregado') || norm.includes('delivered')) {
    return 'bg-emerald-950/70 text-emerald-300 border-emerald-500/50';
  }
  if (norm.includes('transit') || norm.includes('transito')) {
    return 'bg-[#3B5B85]/30 text-blue-200 border-[#3B5B85]/70';
  }
  return 'bg-red-950/70 text-red-300 border-[#DC2626]/50';
}

export const Dashboard: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Read synchronously on initial render so private UI never flashes if unauthenticated
  const [user, setUser] = useState<TarrakoUserSession | null>(() => readStoredUser());

  const [shipments, setShipments] = useState<ShipmentRow[]>([]);
  const [shipmentsLoading, setShipmentsLoading] = useState(false);
  const [shipmentsError, setShipmentsError] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [usersList, setUsersList] = useState<SheetUserRow[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState(false);

  const [activeSpecCard, setActiveSpecCard] = useState<ServiceCardData | null>(null);

  const normalizedRole = useMemo(
    () => (user?.rol || '').toLowerCase().replace(/\s+/g, ''),
    [user?.rol]
  );

  const isClient = normalizedRole === 'client';
  const isWorker = normalizedRole === 'treballador';
  const isAdmin = normalizedRole === 'administrador';

  // Fetch shipments and (for admin) users list
  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    const loadShipments = async () => {
      setShipmentsLoading(true);
      setShipmentsError(false);

      try {
        if (isClient) {
          const cleanCompany = (user.empresa || '').trim();
          if (!cleanCompany) {
            if (!cancelled) setShipments([]);
            return;
          }
          const res = await fetch(
            `${SHEETDB_URL}/search?empresa=${encodeURIComponent(cleanCompany)}`
          );
          if (res.status === 404) {
            if (!cancelled) setShipments([]);
            return;
          }
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          if (!cancelled) {
            setShipments(Array.isArray(data) ? (data as ShipmentRow[]) : []);
          }
        } else {
          // treballador or administrador -> fetch all shipments
          const res = await fetch(SHEETDB_URL);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          if (!cancelled) {
            setShipments(Array.isArray(data) ? (data as ShipmentRow[]) : []);
          }
        }
      } catch {
        if (!cancelled) setShipmentsError(true);
      } finally {
        if (!cancelled) setShipmentsLoading(false);
      }
    };

    const loadUsers = async () => {
      if (!isAdmin) return;
      setUsersLoading(true);
      setUsersError(false);

      try {
        const res = await fetch(`${SHEETDB_URL}?sheet=usuaris`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          if (Array.isArray(data)) {
            // Explicitly strip password and keep only safe columns
            const safeUsers: SheetUserRow[] = data.map((row: Record<string, unknown>) => ({
              usuari: String(row.usuari ?? ''),
              nom: String(row.nom ?? ''),
              empresa: String(row.empresa ?? ''),
              rol: String(row.rol ?? ''),
            }));
            setUsersList(safeUsers);
          } else {
            setUsersList([]);
          }
        }
      } catch {
        if (!cancelled) setUsersError(true);
      } finally {
        if (!cancelled) setUsersLoading(false);
      }
    };

    loadShipments();
    loadUsers();

    return () => {
      cancelled = true;
    };
  }, [user, isClient, isAdmin]);

  const filteredShipments = useMemo(() => {
    if (isClient || !searchTerm.trim()) return shipments;
    const query = normalizeText(searchTerm);
    return shipments.filter((item) => {
      const code = normalizeText(item.tracking_code || item.code || item.codi || '');
      const company = normalizeText(item.empresa || item.company || item.client || '');
      return code.includes(query) || company.includes(query);
    });
  }, [shipments, searchTerm, isClient]);

  // Immediate redirect if no valid user in localStorage (renders zero private content)
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = () => {
    localStorage.removeItem('tarrako_user');
    setUser(null);
    navigate('/login', { replace: true });
  };

  const getRoleLabel = (role: string) => {
    const norm = role.toLowerCase().replace(/\s+/g, '');
    if (norm === 'client') return t.dashboard.roles.client;
    if (norm === 'treballador') return t.dashboard.roles.treballador;
    if (norm === 'administrador') return t.dashboard.roles.administrador;
    return role || '—';
  };

  return (
    <div className="min-h-screen w-full bg-[#070B14] text-slate-100 flex flex-col font-sans selection:bg-[#DC2626] selection:text-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#060911]/95 backdrop-blur-md border-b border-slate-800/80 shadow-xl">
        <div className="h-[2px] w-full bg-gradient-to-r from-[#DC2626] via-[#3B5B85] to-[#DC2626]" />
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
            <img
              src="/assets/aistudio/tarrako_freight_logo_tight.png"
              alt="TARRAKO FREIGHT"
              className="h-6 sm:h-7 w-auto object-contain shrink-0"
            />
            <div className="flex flex-col shrink-0">
              <span className="font-extrabold text-xs sm:text-sm tracking-wide text-white whitespace-nowrap leading-tight">
                TARRAKO <span className="text-[#DC2626] font-semibold">FREIGHT</span>
              </span>
              <span className="hidden md:block text-[9px] text-slate-400 font-mono tracking-wider whitespace-nowrap leading-tight mt-0.5">
                {t.nav.sublabelPort}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/documents"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-blue-100 bg-[#3B5B85]/30 hover:bg-[#3B5B85]/50 border border-[#3B5B85]/70 transition-colors whitespace-nowrap"
            >
              <Receipt className="w-3.5 h-3.5 text-blue-300" />
              <span>{t.dashboard.documentsBtn}</span>
            </Link>

            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#3B5B85]" />
              <span>{t.dashboard.backWeb}</span>
            </Link>

            <LanguageSelector />

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs font-bold text-white bg-[#DC2626] hover:bg-red-500 active:bg-red-700 border border-red-400/50 shadow-lg shadow-red-950/50 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.dashboard.logout}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
        {/* Welcome Heading + Profile Card */}
        <section className="space-y-6">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#3B5B85] font-semibold mb-2">
              {t.dashboard.subtitle}
            </p>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {t.dashboard.welcomePrefix}
              {user.nom}
            </h1>
          </div>

          {/* Profile Card */}
          <div className="bg-[#0b1120] border border-[#3B5B85]/40 rounded-2xl p-5 sm:p-6 shadow-xl">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-400 mb-4">
              <User className="w-4 h-4 text-[#DC2626]" />
              <span>{t.dashboard.profileTitle}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Name */}
              <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800/90">
                <span className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                  {t.dashboard.labels.name}
                </span>
                <span className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <User className="w-4 h-4 text-[#3B5B85] shrink-0" />
                  <span className="truncate">{user.nom || '—'}</span>
                </span>
              </div>

              {/* Company */}
              <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800/90">
                <span className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                  {t.dashboard.labels.company}
                </span>
                <span className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#3B5B85] shrink-0" />
                  <span className="truncate">{user.empresa || '—'}</span>
                </span>
              </div>

              {/* Role */}
              <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800/90 flex flex-col justify-center">
                <span className="block text-[11px] font-mono text-slate-400 uppercase mb-1.5">
                  {t.dashboard.labels.role}
                </span>
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${getRoleBadgeStyle(
                      user.rol
                    )}`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>{getRoleLabel(user.rol)}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Shipments Section (All roles) */}
        <section className="bg-[#0b1120] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-red-950/60 border border-[#DC2626]/40 flex items-center justify-center text-[#DC2626] shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                {isClient ? t.dashboard.shipments.titleClient : t.dashboard.shipments.titleAll}
              </h2>
            </div>

            {/* Search bar for treballador and administrador */}
            {(isWorker || isAdmin || !isClient) && (
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t.dashboard.shipments.searchPlaceholder}
                  className="w-full bg-[#070B14] text-white rounded-xl pl-10 pr-4 py-2.5 border border-slate-700 focus:border-[#3B5B85] focus:outline-none text-xs sm:text-sm placeholder-slate-500 transition-colors"
                />
              </div>
            )}
          </div>

          {shipmentsLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin text-[#DC2626]" />
              <span>{t.dashboard.shipments.loading}</span>
            </div>
          ) : shipmentsError ? (
            <div className="p-4 rounded-xl bg-red-950/60 border border-[#DC2626]/50 text-red-200 text-sm flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0" />
              <span>{t.dashboard.shipments.errorLoad}</span>
            </div>
          ) : filteredShipments.length === 0 ? (
            <div className="py-10 text-center rounded-xl bg-[#070B14] border border-slate-800/80 text-slate-400 text-sm">
              {isClient ? t.dashboard.shipments.emptyClient : t.dashboard.shipments.emptySearch}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#070B14] text-slate-400 font-mono text-[11px] uppercase tracking-wider border-b border-slate-800">
                    <th className="py-3 px-4 whitespace-nowrap">{t.dashboard.shipments.colCode}</th>
                    <th className="py-3 px-4 whitespace-nowrap">{t.dashboard.shipments.colClient}</th>
                    {!isClient && (
                      <th className="py-3 px-4 whitespace-nowrap">
                        {t.dashboard.shipments.colCompany}
                      </th>
                    )}
                    <th className="py-3 px-4 whitespace-nowrap">{t.dashboard.shipments.colOrigin}</th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      {t.dashboard.shipments.colDestination}
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      {t.dashboard.shipments.colLocation}
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">{t.dashboard.shipments.colEta}</th>
                    <th className="py-3 px-4 whitespace-nowrap">{t.dashboard.shipments.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 bg-[#080d19]">
                  {filteredShipments.map((row, idx) => {
                    const code = row.tracking_code || row.code || row.codi || '—';
                    const client = row.client || row.customer || row.cliente || '—';
                    const company = row.empresa || row.company || '—';
                    const origin = row.origin || row.origen || '—';
                    const destination = row.destination || row.desti || row.destino || '—';
                    const location = row.location || row.ubicacio || row.ubicacion || '—';
                    const eta = row.eta || row.estimated_arrival || row.arribada || '—';
                    const status = row.status || row.estat || row.estado || '—';

                    return (
                      <tr key={`${code}-${idx}`} className="hover:bg-slate-900/60 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-white whitespace-nowrap">
                          {code}
                        </td>
                        <td className="py-3 px-4 text-slate-200 whitespace-nowrap">{client}</td>
                        {!isClient && (
                          <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{company}</td>
                        )}
                        <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{origin}</td>
                        <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{destination}</td>
                        <td className="py-3 px-4 text-slate-200 whitespace-nowrap">{location}</td>
                        <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                          {eta}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-bold ${getStatusBadgeStyle(
                              status
                            )}`}
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Client Quick Access: 3 Service Spec Sheets + Contact Button */}
        {isClient && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Technical Spec Sheets */}
            <div className="lg:col-span-8 bg-[#0b1120] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#3B5B85]/20 border border-[#3B5B85]/50 flex items-center justify-center text-blue-300">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    {t.dashboard.quickAccess.specsTitle}
                  </h3>
                  <p className="text-xs text-slate-400">{t.dashboard.quickAccess.specsDesc}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {t.services.cards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setActiveSpecCard(card as ServiceCardData)}
                    className="p-4 rounded-xl bg-[#070B14] border border-slate-800 hover:border-[#DC2626]/60 text-left flex flex-col justify-between gap-3 transition-all cursor-pointer group"
                  >
                    <span className="text-xs sm:text-sm font-bold text-white group-hover:text-red-400 transition-colors leading-snug">
                      {card.title}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#DC2626]">
                      <FileDown className="w-3.5 h-3.5" />
                      <span>{t.dashboard.quickAccess.openSpec}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Contact Card */}
            <div className="lg:col-span-4 bg-[#0b1120] border border-[#3B5B85]/40 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-red-950/60 border border-[#DC2626]/50 flex items-center justify-center text-[#DC2626]">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  {t.dashboard.quickAccess.contactTitle}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {t.dashboard.quickAccess.contactDesc}
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate('/#contacte')}
                className="w-full py-3 px-4 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#DC2626] hover:bg-red-500 active:bg-red-700 border border-red-400/50 shadow-lg shadow-red-950/50 transition-all cursor-pointer"
              >
                {t.dashboard.quickAccess.contactBtn}
              </button>
            </div>
          </section>
        )}

        {/* Admin Users Table (NEVER shows password) */}
        {isAdmin && (
          <section className="bg-[#0b1120] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-red-950/60 border border-[#DC2626]/40 flex items-center justify-center text-[#DC2626] shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                {t.dashboard.users.title}
              </h2>
            </div>

            {usersLoading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin text-[#DC2626]" />
                <span>{t.dashboard.users.loading}</span>
              </div>
            ) : usersError ? (
              <div className="p-4 rounded-xl bg-red-950/60 border border-[#DC2626]/50 text-red-200 text-sm flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0" />
                <span>{t.dashboard.users.errorLoad}</span>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#070B14] text-slate-400 font-mono text-[11px] uppercase tracking-wider border-b border-slate-800">
                      <th className="py-3 px-4 whitespace-nowrap">{t.dashboard.users.colUser}</th>
                      <th className="py-3 px-4 whitespace-nowrap">{t.dashboard.users.colName}</th>
                      <th className="py-3 px-4 whitespace-nowrap">{t.dashboard.users.colCompany}</th>
                      <th className="py-3 px-4 whitespace-nowrap">{t.dashboard.users.colRole}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-[#080d19]">
                    {usersList.map((u, idx) => (
                      <tr
                        key={`${u.usuari || 'user'}-${idx}`}
                        className="hover:bg-slate-900/60 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-white whitespace-nowrap">
                          {u.usuari || '—'}
                        </td>
                        <td className="py-3 px-4 text-slate-200 whitespace-nowrap">
                          {u.nom || '—'}
                        </td>
                        <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                          {u.empresa || '—'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-bold ${getRoleBadgeStyle(
                              u.rol || ''
                            )}`}
                          >
                            {getRoleLabel(u.rol || '')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Spec Sheet Modal for quick PDF access */}
      <SpecSheetModal
        isOpen={!!activeSpecCard}
        card={activeSpecCard}
        onClose={() => setActiveSpecCard(null)}
      />
    </div>
  );
};

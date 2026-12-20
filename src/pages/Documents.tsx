'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  FileText,
  Receipt,
  Search,
  LogOut,
  Shield,
  Loader2,
  AlertCircle,
  Building2,
  Phone,
  MapPin,
  CreditCard,
  Calendar,
  Hash,
  User,
  Truck,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageSelector } from '../components/LanguageSelector';
import type { TarrakoUserSession } from './Login';
import type { Language } from '../i18n/translations';

const SHEETDB_URL = 'https://sheetdb.io/api/v1/reprx64p44rlx';

interface RawSheetRow {
  [key: string]: unknown;
}

interface UserFiscalData {
  usuari: string;
  nom: string;
  rol: string;
  empresa: string;
  fiscalid: string;
  adreca: string;
  telefon: string;
}

interface InvoiceLine {
  concepte: string;
  preuUnitari: number;
  unitats: number;
  dte: number;
  iva: number;
  albara: string;
  grossTotal: number;
  discountAmount: number;
  totalNet: number;
}

interface VatSummaryItem {
  rate: number;
  base: number;
  quota: number;
}

interface GroupedInvoice {
  numFactura: string;
  data: string;
  usuari: string;
  fpagament: string;
  estat: string;
  albarans: string[];
  client: UserFiscalData | null;
  lines: InvoiceLine[];
  baseImposableTotal: number;
  totalDescompte: number;
  vatBreakdown: VatSummaryItem[];
  totalQuotaIva: number;
  totalFinal: number;
}

const DOC_TEXTS: Record<
  Language,
  {
    pageTitle: string;
    pageSubtitle: string;
    backDashboard: string;
    backWeb: string;
    logout: string;
    printPdf: string;
    searchPlaceholder: string;
    loading: string;
    errorLoad: string;
    emptyTitle: string;
    emptyDesc: string;
    emptySearch: string;
    accessBadgeAll: string;
    accessBadgeOwn: string;
    kpiInvoices: string;
    kpiBase: string;
    kpiTotal: string;
    listTitle: string;
    selectHint: string;
    invoiceDocTitle: string;
    issueDate: string;
    paymentMethod: string;
    deliveryNotes: string;
    issuerTitle: string;
    clientTitle: string;
    taxId: string;
    address: string;
    phone: string;
    username: string;
    colConcept: string;
    colAlbara: string;
    colQty: string;
    colUnitPrice: string;
    colDiscount: string;
    colVat: string;
    colNetTotal: string;
    vatSummaryTitle: string;
    vatBase: string;
    vatRate: string;
    vatQuota: string;
    summaryBaseTotal: string;
    summaryDiscount: string;
    summaryVatTotal: string;
    summaryGrandTotal: string;
    legalTitle: string;
    legalRegistry: string;
    legalPrivacy: string;
    legalAcademic: string;
    roles: {
      client: string;
      treballador: string;
      administrador: string;
    };
    linesCount: string;
    closePreview: string;
  }
> = {
  ca: {
    pageTitle: 'Factures i documents',
    pageSubtitle: 'Consulta, verifica i descarrega en PDF les teves factures oficials',
    backDashboard: 'Tornar al panell',
    backWeb: 'Web',
    logout: 'Sortir',
    printPdf: 'Imprimir PDF',
    searchPlaceholder: 'Cercar per núm. factura, empresa o usuari...',
    loading: 'Carregant factures i dades fiscals...',
    errorLoad: 'No s’han pogut carregar les factures. Comprova la connexió i torna-ho a provar.',
    emptyTitle: 'Cap factura disponible',
    emptyDesc: 'Encara no hi ha factures registrades associades al teu compte.',
    emptySearch: 'No s’ha trobat cap factura que coincideixi amb la cerca.',
    accessBadgeAll: 'Accés complet (totes les factures)',
    accessBadgeOwn: 'Només les teves factures',
    kpiInvoices: 'Factures',
    kpiBase: 'Base imposable',
    kpiTotal: 'Total facturat',
    listTitle: 'Llistat de factures',
    selectHint: 'Selecciona una factura del llistat per veure’n el detall complet i imprimir-la en PDF.',
    invoiceDocTitle: 'FACTURA',
    issueDate: 'Data d’emissió',
    paymentMethod: 'Forma de pagament',
    deliveryNotes: 'Albarà / Ref.',
    issuerTitle: 'Dades de l’emissor',
    clientTitle: 'Dades fiscals del client',
    taxId: 'NIF / CIF',
    address: 'Adreça fiscal',
    phone: 'Telèfon',
    username: 'Usuari',
    colConcept: 'Concepte',
    colAlbara: 'Albarà',
    colQty: 'Unitats',
    colUnitPrice: 'Preu unit.',
    colDiscount: 'Dte. %',
    colVat: 'IVA %',
    colNetTotal: 'Total Net',
    vatSummaryTitle: 'Desglossament d’IVA',
    vatBase: 'Base imposable',
    vatRate: 'Tipus IVA',
    vatQuota: 'Quota IVA',
    summaryBaseTotal: 'Base imposable total',
    summaryDiscount: 'Descompte aplicat',
    summaryVatTotal: 'Total quota IVA',
    summaryGrandTotal: 'TOTAL FINAL',
    legalTitle: 'Avís legal i protecció de dades',
    legalRegistry:
      'TARRAKO FREIGHT, S.L. · Inscrita al Registre Mercantil de Tarragona, Tom 2026, Foli 118, Full T-44501, Inscripció 1a. Domicili social: Edifici Tarrako Tower, Moll de Cantàbria s/n, 43004 Port de Tarragona.',
    legalPrivacy:
      'Protecció de dades: D’acord amb el Reglament (UE) 2016/679 (RGPD) i la Llei Orgànica 3/2018 (LOPDGDD), les dades personals i fiscals tractades en aquesta factura s’utilitzen exclusivament per a la gestió comercial, logística i comptable. Pot exercir els seus drets d’accés, rectificació, supressió i oposició a contacte@tarrakofreight.com.',
    legalAcademic:
      'Document generat a partir d’un projecte acadèmic / maqueta formativa. Les dades fiscals de l’emissor són simulades.',
    roles: {
      client: 'Client',
      treballador: 'Treballador',
      administrador: 'Administrador',
    },
    linesCount: 'línies',
    closePreview: 'Tancar vista',
  },
  es: {
    pageTitle: 'Facturas y documentos',
    pageSubtitle: 'Consulta, verifica y descarga en PDF tus facturas oficiales',
    backDashboard: 'Volver al panel',
    backWeb: 'Web',
    logout: 'Salir',
    printPdf: 'Imprimir PDF',
    searchPlaceholder: 'Buscar por n.º factura, empresa o usuario...',
    loading: 'Cargando facturas y datos fiscales...',
    errorLoad: 'No se han podido cargar las facturas. Comprueba la conexión e inténtalo de nuevo.',
    emptyTitle: 'Sin facturas disponibles',
    emptyDesc: 'Todavía no hay facturas registradas asociadas a tu cuenta.',
    emptySearch: 'No se encontró ninguna factura que coincida con la búsqueda.',
    accessBadgeAll: 'Acceso completo (todas las facturas)',
    accessBadgeOwn: 'Solo tus facturas',
    kpiInvoices: 'Facturas',
    kpiBase: 'Base imponible',
    kpiTotal: 'Total facturado',
    listTitle: 'Listado de facturas',
    selectHint: 'Selecciona una factura del listado para ver el detalle completo e imprimirla en PDF.',
    invoiceDocTitle: 'FACTURA',
    issueDate: 'Fecha de emisión',
    paymentMethod: 'Forma de pago',
    deliveryNotes: 'Albarán / Ref.',
    issuerTitle: 'Datos del emisor',
    clientTitle: 'Datos fiscales del cliente',
    taxId: 'NIF / CIF',
    address: 'Dirección fiscal',
    phone: 'Teléfono',
    username: 'Usuario',
    colConcept: 'Concepto',
    colAlbara: 'Albarán',
    colQty: 'Unidades',
    colUnitPrice: 'Precio unit.',
    colDiscount: 'Dto. %',
    colVat: 'IVA %',
    colNetTotal: 'Total Neto',
    vatSummaryTitle: 'Desglose de IVA',
    vatBase: 'Base imponible',
    vatRate: 'Tipo IVA',
    vatQuota: 'Cuota IVA',
    summaryBaseTotal: 'Base imponible total',
    summaryDiscount: 'Descuento aplicado',
    summaryVatTotal: 'Total cuota IVA',
    summaryGrandTotal: 'TOTAL FINAL',
    legalTitle: 'Aviso legal y protección de datos',
    legalRegistry:
      'TARRAKO FREIGHT, S.L. · Inscrita en el Registro Mercantil de Tarragona, Tomo 2026, Folio 118, Hoja T-44501, Inscripción 1.ª. Domicilio social: Edificio Tarrako Tower, Muelle de Cantabria s/n, 43004 Puerto de Tarragona.',
    legalPrivacy:
      'Protección de datos: De acuerdo con el Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD), los datos personales y fiscales tratados en esta factura se utilizan exclusivamente para la gestión comercial, logística y contable. Puede ejercer sus derechos de acceso, rectificación, supresión y oposición en contacte@tarrakofreight.com.',
    legalAcademic:
      'Documento generado a partir de un proyecto académico / maqueta formativa. Los datos fiscales del emisor son simulados.',
    roles: {
      client: 'Cliente',
      treballador: 'Trabajador',
      administrador: 'Administrador',
    },
    linesCount: 'líneas',
    closePreview: 'Cerrar vista',
  },
  en: {
    pageTitle: 'Invoices & documents',
    pageSubtitle: 'Review, verify, and download your official invoices as PDF',
    backDashboard: 'Back to dashboard',
    backWeb: 'Website',
    logout: 'Log out',
    printPdf: 'Print PDF',
    searchPlaceholder: 'Search by invoice no., company, or user...',
    loading: 'Loading invoices and billing details...',
    errorLoad: 'Could not load invoices. Please check your connection and try again.',
    emptyTitle: 'No invoices available',
    emptyDesc: 'There are no invoices registered for your account yet.',
    emptySearch: 'No invoices match your search filter.',
    accessBadgeAll: 'Full access (all invoices)',
    accessBadgeOwn: 'Your invoices only',
    kpiInvoices: 'Invoices',
    kpiBase: 'Taxable base',
    kpiTotal: 'Total billed',
    listTitle: 'Invoice list',
    selectHint: 'Select an invoice from the list to inspect full details and print to PDF.',
    invoiceDocTitle: 'INVOICE',
    issueDate: 'Issue date',
    paymentMethod: 'Payment method',
    deliveryNotes: 'Delivery note / Ref.',
    issuerTitle: 'Issuer details',
    clientTitle: 'Client billing details',
    taxId: 'Tax ID (VAT/NIF)',
    address: 'Billing address',
    phone: 'Phone',
    username: 'Username',
    colConcept: 'Description',
    colAlbara: 'Deliv. note',
    colQty: 'Units',
    colUnitPrice: 'Unit price',
    colDiscount: 'Disc. %',
    colVat: 'VAT %',
    colNetTotal: 'Net Total',
    vatSummaryTitle: 'VAT breakdown',
    vatBase: 'Taxable base',
    vatRate: 'VAT rate',
    vatQuota: 'VAT amount',
    summaryBaseTotal: 'Total taxable base',
    summaryDiscount: 'Applied discount',
    summaryVatTotal: 'Total VAT amount',
    summaryGrandTotal: 'GRAND TOTAL',
    legalTitle: 'Legal notice & data protection',
    legalRegistry:
      'TARRAKO FREIGHT, S.L. · Registered in the Commercial Registry of Tarragona, Volume 2026, Folio 118, Sheet T-44501, Entry 1st. Registered office: Tarrako Tower Building, Moll de Cantàbria s/n, 43004 Port of Tarragona.',
    legalPrivacy:
      'Data protection: Pursuant to Regulation (EU) 2016/679 (GDPR) and Organic Law 3/2018 (LOPDGDD), personal and tax data processed in this invoice are used strictly for commercial, logistics, and accounting management. You may exercise your rights at contacte@tarrakofreight.com.',
    legalAcademic:
      'Document generated from an academic / training mockup project. Issuer tax details are simulated.',
    roles: {
      client: 'Client',
      treballador: 'Worker',
      administrador: 'Administrator',
    },
    linesCount: 'lines',
    closePreview: 'Close preview',
  },
};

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

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '')
    .trim();
}

function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function pickField(row: RawSheetRow, candidates: string[]): string {
  for (const key of candidates) {
    if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== '') {
      return String(row[key]).trim();
    }
  }
  const normalizedCandidates = candidates.map((c) => normalizeKey(c));
  for (const [k, v] of Object.entries(row)) {
    if (v === undefined || v === null || String(v).trim() === '') continue;
    const nk = normalizeKey(k);
    if (normalizedCandidates.includes(nk)) {
      return String(v).trim();
    }
  }
  return '';
}

function parseLocalizedNumber(raw: string): number {
  if (!raw) return 0;
  let cleaned = raw.replace(/[€$%\s]/g, '').trim();
  if (!cleaned) return 0;

  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    cleaned = cleaned.replace(',', '.');
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function formatEur(amount: number, lang: Language): string {
  const localeMap: Record<Language, string> = {
    ca: 'ca-ES',
    es: 'es-ES',
    en: 'en-US',
  };
  return new Intl.NumberFormat(localeMap[lang], {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function getRoleBadgeStyle(role: string): string {
  const norm = normalizeKey(role);
  if (norm === 'administrador' || norm === 'admin') {
    return 'bg-[#DC2626]/20 text-red-300 border-[#DC2626]/60';
  }
  if (norm === 'treballador' || norm === 'trabajador' || norm === 'worker') {
    return 'bg-slate-700/60 text-slate-200 border-slate-500/60';
  }
  return 'bg-[#3B5B85]/30 text-blue-200 border-[#3B5B85]/70';
}

function getInvoiceStatusBadge(estat: string, variant: 'dark' | 'light'): {
  className: string;
  dotClass: string;
} {
  const norm = normalizeKey(estat);
  if (norm === 'pagada' || norm === 'paid') {
    return variant === 'dark'
      ? {
          className: 'bg-emerald-950/70 text-emerald-300 border-emerald-500/50',
          dotClass: 'bg-emerald-400',
        }
      : {
          className: 'bg-emerald-50 text-emerald-700 border-emerald-300',
          dotClass: 'bg-emerald-500',
        };
  }
  if (norm === 'pendent' || norm === 'pendiente' || norm === 'pending') {
    return variant === 'dark'
      ? {
          className: 'bg-red-950/70 text-red-300 border-[#DC2626]/50',
          dotClass: 'bg-[#DC2626]',
        }
      : {
          className: 'bg-red-50 text-red-700 border-red-300',
          dotClass: 'bg-[#DC2626]',
        };
  }
  return variant === 'dark'
    ? {
        className: 'bg-slate-800/80 text-slate-300 border-slate-600/60',
        dotClass: 'bg-slate-400',
      }
    : {
        className: 'bg-slate-100 text-slate-700 border-slate-300',
        dotClass: 'bg-slate-400',
      };
}

function isPrivilegedRole(role: string): boolean {
  const norm = normalizeKey(role);
  return norm === 'admin' || norm === 'administrador' || norm === 'treballador';
}

export const Documents: React.FC = () => {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const txt = DOC_TEXTS[lang];

  // Read logged-in user from the existing auth system (localStorage tarrako_user)
  const [sessionUser, setSessionUser] = useState<TarrakoUserSession | null>(() => readStoredUser());
  const CURRENT_USER = sessionUser?.usuari ?? '';

  const [resolvedRole, setResolvedRole] = useState<string>(sessionUser?.rol ?? 'client');
  const [invoices, setInvoices] = useState<GroupedInvoice[]>([]);
  const [selectedInvoiceNum, setSelectedInvoiceNum] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionUser) return;

    let cancelled = false;

    const loadRelationalDocuments = async () => {
      setIsLoading(true);
      setErrorMsg(null);

      try {
        // Fetch both tabs in parallel: documents (lines) and usuaris (roles & fiscal data)
        const [usersRes, docsRes] = await Promise.all([
          fetch(`${SHEETDB_URL}?sheet=usuaris`),
          fetch(`${SHEETDB_URL}?sheet=documents`),
        ]);

        if (!usersRes.ok || !docsRes.ok) {
          throw new Error(`HTTP error: users=${usersRes.status}, docs=${docsRes.status}`);
        }

        const [rawUsers, rawDocs] = await Promise.all([usersRes.json(), docsRes.json()]);

        // Build safe user fiscal dictionary keyed by normalized username (NEVER reading password)
        const usersByKey = new Map<string, UserFiscalData>();
        if (Array.isArray(rawUsers)) {
          for (const item of rawUsers as RawSheetRow[]) {
            const usuari = pickField(item, ['usuari', 'usuario', 'user', 'email']);
            if (!usuari) continue;
            usersByKey.set(normalizeKey(usuari), {
              usuari,
              nom: pickField(item, ['nom', 'nombre', 'name']) || usuari,
              rol: pickField(item, ['rol', 'role']) || 'client',
              empresa: pickField(item, ['empresa', 'company']),
              fiscalid: pickField(item, ['fiscalid', 'fiscal_id', 'nif', 'cif', 'vat']),
              adreca: pickField(item, ['adreca', 'adreça', 'direccion', 'address']),
              telefon: pickField(item, ['telefon', 'telèfon', 'telefono', 'phone', 'tel']),
            });
          }
        }

        // Determine current user's authoritative role from SheetDB `usuaris` tab
        const currentUserKey = normalizeKey(CURRENT_USER);
        const matchedCurrentUser = usersByKey.get(currentUserKey);
        const effectiveRole = matchedCurrentUser?.rol || sessionUser.rol || 'client';
        const canViewAll = isPrivilegedRole(effectiveRole);

        if (!cancelled) {
          setResolvedRole(effectiveRole);
        }

        // Filter & group invoice lines strictly according to role
        const groupedMap = new Map<string, GroupedInvoice>();

        if (Array.isArray(rawDocs)) {
          for (const row of rawDocs as RawSheetRow[]) {
            const numFactura = pickField(row, ['num_factura', 'factura', 'invoice', 'numfactura']);
            if (!numFactura) continue;

            const rowUsuari = pickField(row, ['usuari', 'usuario', 'user', 'email']);
            const rowUserKey = normalizeKey(rowUsuari);

            // SECURITY FILTER: non-admin/non-worker users only see their own invoices
            if (!canViewAll && rowUserKey !== currentUserKey) {
              continue;
            }

            const data = pickField(row, ['data', 'fecha', 'date']);
            const fpagament = pickField(row, ['fpagament', 'f_pagament', 'forma_pagament', 'fpago', 'payment']);
            const estat = pickField(row, ['estat', 'estado', 'status']);
            const concepte = pickField(row, ['concepte', 'concepto', 'descripcio', 'description']);
            const albara = pickField(row, ['albara', 'albarà', 'albaran', 'ref']);

            const preuUnitari = parseLocalizedNumber(
              pickField(row, ['preu_unitari', 'preu', 'precio_unitario', 'price'])
            );
            const unitats = parseLocalizedNumber(
              pickField(row, ['unitats', 'unidades', 'quantitat', 'qty', 'quantity'])
            );
            const dte = parseLocalizedNumber(pickField(row, ['dte', 'descompte', 'dto', 'discount']));
            const iva = parseLocalizedNumber(pickField(row, ['iva', 'vat', 'impuesto']));

            const grossTotal = preuUnitari * unitats;
            const discountAmount = grossTotal * (dte / 100);
            const totalNet = grossTotal - discountAmount;

            const line: InvoiceLine = {
              concepte: concepte || '—',
              preuUnitari,
              unitats,
              dte,
              iva,
              albara,
              grossTotal,
              discountAmount,
              totalNet,
            };

            const existing = groupedMap.get(numFactura);
            if (!existing) {
              const clientFiscal = usersByKey.get(rowUserKey) || null;
              groupedMap.set(numFactura, {
                numFactura,
                data: data || '—',
                usuari: rowUsuari || '—',
                fpagament: fpagament || '—',
                estat,
                albarans: albara ? [albara] : [],
                client: clientFiscal,
                lines: [line],
                baseImposableTotal: 0,
                totalDescompte: 0,
                vatBreakdown: [],
                totalQuotaIva: 0,
                totalFinal: 0,
              });
            } else {
              existing.lines.push(line);
              if (existing.data === '—' && data) existing.data = data;
              if (existing.fpagament === '—' && fpagament) existing.fpagament = fpagament;
              if (!existing.estat && estat) existing.estat = estat;
              if (albara && !existing.albarans.includes(albara)) {
                existing.albarans.push(albara);
              }
            }
          }
        }

        // Compute base imposable, VAT breakdown by rate, total VAT quota, and final total
        const computedInvoices: GroupedInvoice[] = Array.from(groupedMap.values()).map((inv) => {
          const vatMap = new Map<number, number>();
          let baseImposableTotal = 0;
          let totalDescompte = 0;

          for (const line of inv.lines) {
            baseImposableTotal += line.totalNet;
            totalDescompte += line.discountAmount;
            const prevBase = vatMap.get(line.iva) ?? 0;
            vatMap.set(line.iva, prevBase + line.totalNet);
          }

          const vatBreakdown: VatSummaryItem[] = Array.from(vatMap.entries())
            .sort((a, b) => b[0] - a[0])
            .map(([rate, base]) => ({
              rate,
              base,
              quota: base * (rate / 100),
            }));

          const totalQuotaIva = vatBreakdown.reduce((acc, item) => acc + item.quota, 0);
          const totalFinal = baseImposableTotal + totalQuotaIva;

          return {
            ...inv,
            baseImposableTotal,
            totalDescompte,
            vatBreakdown,
            totalQuotaIva,
            totalFinal,
          };
        });

        // Sort newest/highest invoice number first
        computedInvoices.sort((a, b) =>
          b.numFactura.localeCompare(a.numFactura, undefined, { numeric: true })
        );

        if (!cancelled) {
          setInvoices(computedInvoices);
          setSelectedInvoiceNum((prev) =>
            prev && computedInvoices.some((i) => i.numFactura === prev)
              ? prev
              : computedInvoices[0]?.numFactura ?? null
          );
        }
      } catch {
        if (!cancelled) {
          setErrorMsg(txt.errorLoad);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadRelationalDocuments();

    return () => {
      cancelled = true;
    };
  }, [sessionUser, CURRENT_USER, txt.errorLoad]);

  const filteredInvoices = useMemo(() => {
    const q = normalizeSearch(searchTerm);
    if (!q) return invoices;
    return invoices.filter((inv) => {
      return (
        normalizeSearch(inv.numFactura).includes(q) ||
        normalizeSearch(inv.usuari).includes(q) ||
        normalizeSearch(inv.client?.empresa || '').includes(q) ||
        normalizeSearch(inv.client?.nom || '').includes(q) ||
        normalizeSearch(inv.client?.fiscalid || '').includes(q)
      );
    });
  }, [invoices, searchTerm]);

  const selectedInvoice = useMemo(
    () => invoices.find((inv) => inv.numFactura === selectedInvoiceNum) || null,
    [invoices, selectedInvoiceNum]
  );

  const totalsSummary = useMemo(() => {
    return filteredInvoices.reduce(
      (acc, inv) => ({
        base: acc.base + inv.baseImposableTotal,
        total: acc.total + inv.totalFinal,
      }),
      { base: 0, total: 0 }
    );
  }, [filteredInvoices]);

  // Immediate redirect if unauthenticated (renders zero private data)
  if (!sessionUser) {
    return <Navigate to="/login" replace />;
  }

  const canViewAll = isPrivilegedRole(resolvedRole);

  const getRoleLabel = (role: string) => {
    const norm = normalizeKey(role);
    if (norm === 'client') return txt.roles.client;
    if (norm === 'treballador') return txt.roles.treballador;
    if (norm === 'administrador' || norm === 'admin') return txt.roles.administrador;
    return role || '—';
  };

  const handleLogout = () => {
    localStorage.removeItem('tarrako_user');
    setSessionUser(null);
    navigate('/login', { replace: true });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen w-full bg-[#070B14] text-slate-100 flex flex-col font-sans selection:bg-[#DC2626] selection:text-white print:bg-white print:overflow-visible">
      {/* Top Bar (Hidden when printing) */}
      <header className="sticky top-0 z-40 bg-[#060911]/95 backdrop-blur-md border-b border-slate-800/80 shadow-xl print:hidden">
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
                PORT DE TARRAGONA · DOCUMENTS
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:text-white bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#3B5B85]" />
              <span className="hidden sm:inline">{txt.backDashboard}</span>
            </Link>

            <LanguageSelector />

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-white bg-[#DC2626] hover:bg-red-500 active:bg-red-700 border border-red-400/50 shadow-lg shadow-red-950/50 transition-all cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{txt.logout}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 print:p-0 print:m-0 print:max-w-none print:overflow-visible">
        {/* Page Heading & Actions (Hidden when printing) */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 print:hidden">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold ${getRoleBadgeStyle(
                  resolvedRole
                )}`}
              >
                <Shield className="w-3 h-3" />
                <span>{getRoleLabel(resolvedRole)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700/80 text-[11px] font-mono text-slate-300">
                <User className="w-3 h-3 text-[#3B5B85]" />
                <span>{canViewAll ? txt.accessBadgeAll : `${txt.accessBadgeOwn} (${CURRENT_USER})`}</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight flex items-center gap-3">
              <Receipt className="w-7 h-7 sm:w-8 sm:h-8 text-[#DC2626] shrink-0" />
              <span>{txt.pageTitle}</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">{txt.pageSubtitle}</p>
          </div>
        </section>

        {/* Summary KPIs (Hidden when printing) */}
        {!isLoading && !errorMsg && (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:hidden">
            <div className="p-4 sm:p-5 rounded-2xl bg-[#0b1120] border border-slate-800 shadow-lg">
              <span className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                {txt.kpiInvoices}
              </span>
              <span className="text-2xl font-extrabold text-white font-mono">
                {filteredInvoices.length}
              </span>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#0b1120] border border-slate-800 shadow-lg">
              <span className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                {txt.kpiBase}
              </span>
              <span className="text-2xl font-extrabold text-blue-200 font-mono">
                {formatEur(totalsSummary.base, lang)}
              </span>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[#0b1120] border border-[#3B5B85]/50 shadow-lg">
              <span className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                {txt.kpiTotal}
              </span>
              <span className="text-2xl font-extrabold text-white font-mono">
                {formatEur(totalsSummary.total, lang)}
              </span>
            </div>
          </section>
        )}

        {/* Loading / Error / Empty States */}
        {isLoading ? (
          <div className="py-20 rounded-2xl bg-[#0b1120] border border-slate-800 flex flex-col items-center justify-center gap-3 text-slate-300 print:hidden">
            <Loader2 className="w-7 h-7 animate-spin text-[#DC2626]" />
            <span className="text-sm font-medium">{txt.loading}</span>
          </div>
        ) : errorMsg ? (
          <div className="p-5 rounded-2xl bg-red-950/70 border border-[#DC2626]/60 text-red-200 flex items-center gap-3 print:hidden">
            <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0" />
            <span className="text-sm font-semibold">{errorMsg}</span>
          </div>
        ) : invoices.length === 0 ? (
          <div className="py-16 px-6 rounded-2xl bg-[#0b1120] border border-slate-800 text-center space-y-3 print:hidden">
            <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center mx-auto text-slate-400">
              <FileText className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white">{txt.emptyTitle}</h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">{txt.emptyDesc}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print:block print:overflow-visible">
            {/* Left Column: Invoice List (Hidden when printing) */}
            <aside className="lg:col-span-4 bg-[#0b1120] border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-4 print:hidden">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                  {txt.listTitle}
                </h2>
                <span className="text-[11px] font-mono text-slate-400">
                  {filteredInvoices.length}
                </span>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={txt.searchPlaceholder}
                  className="w-full bg-[#070B14] text-white rounded-xl pl-9 pr-3 py-2.5 border border-slate-700 focus:border-[#3B5B85] focus:outline-none text-xs placeholder-slate-500 transition-colors"
                />
              </div>

              {filteredInvoices.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">{txt.emptySearch}</div>
              ) : (
                <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
                  {filteredInvoices.map((inv) => {
                    const isSelected = inv.numFactura === selectedInvoiceNum;
                    return (
                      <button
                        key={inv.numFactura}
                        type="button"
                        onClick={() => setSelectedInvoiceNum(inv.numFactura)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                          isSelected
                            ? 'bg-[#3B5B85]/20 border-[#DC2626] shadow-lg shadow-red-950/20'
                            : 'bg-[#070B14] border-slate-800 hover:border-[#3B5B85]/70 hover:bg-slate-900/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-sm text-white">
                            {inv.numFactura}
                          </span>
                          <span className="font-mono font-bold text-xs text-emerald-300">
                            {formatEur(inv.totalFinal, lang)}
                          </span>
                        </div>

                        <div className="text-xs text-slate-200 font-semibold truncate">
                          {inv.client?.empresa || inv.client?.nom || inv.usuari}
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono gap-2">
                          <span>{inv.data}</span>
                          <div className="flex items-center gap-2">
                            {inv.estat && (() => {
                              const badge = getInvoiceStatusBadge(inv.estat, 'dark');
                              return (
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${badge.className}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${badge.dotClass}`} />
                                  <span>{inv.estat}</span>
                                </span>
                              );
                            })()}
                            <span>
                              {inv.lines.length} {txt.linesCount}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* Right Column: Printable A4 Invoice Preview */}
            <section className="lg:col-span-8 space-y-3 print:w-full print:overflow-visible">
              {selectedInvoice ? (
                <>
                  {/* Preview toolbar (Hidden when printing) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1 print:hidden">
                    <span className="text-xs font-mono text-slate-400">
                      {selectedInvoice.numFactura} · {selectedInvoice.data}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrint}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-[#DC2626] hover:bg-red-500 border border-red-400/50 transition-all cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{txt.printPdf}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedInvoiceNum(null)}
                        className="lg:hidden inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{txt.closePreview}</span>
                      </button>
                    </div>
                  </div>

                  {/* A4 DOCUMENT CONTAINER - CRITICAL ID FOR CLEAN PRINT */}
                  <div
                    id="zona-factura"
                    className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-6 sm:p-10 print:p-0 print:rounded-none print:shadow-none print:border-none"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  >
                    {/* Top accent bar */}
                    <div className="h-1.5 w-full bg-gradient-to-r from-[#DC2626] via-[#3B5B85] to-[#070B14] rounded-full mb-6" />

                    {/* Invoice Header */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b-2 border-slate-200">
                      <div className="flex items-start gap-3">
                        <img
                          src="/assets/aistudio/tarrako_freight_logo_tight.png"
                          alt="TARRAKO FREIGHT"
                          className="h-11 w-auto object-contain shrink-0"
                        />
                        <div>
                          <div className="text-xl font-black tracking-wide text-slate-950 leading-tight">
                            TARRAKO <span className="text-[#DC2626]">FREIGHT</span>
                          </div>
                          <div className="text-[10px] font-mono tracking-widest text-slate-500 uppercase mt-0.5">
                            PORT DE TARRAGONA · RO-RO &amp; PCTC
                          </div>
                        </div>
                      </div>

                      <div className="sm:text-right space-y-1">
                        <div className="flex sm:justify-end items-center gap-2 flex-wrap">
                          {selectedInvoice.estat && (() => {
                            const badge = getInvoiceStatusBadge(selectedInvoice.estat, 'light');
                            return (
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono font-bold uppercase tracking-wider ${badge.className}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${badge.dotClass}`} />
                                <span>{selectedInvoice.estat}</span>
                              </span>
                            );
                          })()}
                          <span className="inline-block px-3 py-1 rounded bg-[#070B14] text-white text-xs font-mono font-bold tracking-widest">
                            {txt.invoiceDocTitle}
                          </span>
                        </div>
                        <div className="text-2xl font-black text-slate-950 font-mono">
                          {selectedInvoice.numFactura}
                        </div>
                        <div className="flex sm:justify-end items-center gap-1.5 text-xs text-slate-600 font-mono">
                          <Calendar className="w-3.5 h-3.5 text-[#DC2626]" />
                          <span>
                            {txt.issueDate}: <strong className="text-slate-900">{selectedInvoice.data}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Issuer & Client Fiscal Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-slate-200">
                      {/* Issuer */}
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                        <div className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#3B5B85] mb-2">
                          {txt.issuerTitle}
                        </div>
                        <p className="text-sm font-extrabold text-slate-950">TARRAKO FREIGHT, S.L.</p>
                        <p className="text-slate-700 font-mono">NIF: B43004000 (simulat)</p>
                        <p className="text-slate-600 flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>Edifici Tarrako Tower, Moll de Cantàbria s/n, 43004 Port de Tarragona</span>
                        </p>
                        <p className="text-slate-600 flex items-center gap-1.5 font-mono">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>+34 977 00 00 00</span>
                        </p>
                        <p className="text-slate-600 font-mono">contacte@tarrakofreight.com</p>
                      </div>

                      {/* Client Fiscal Data (relational join from `usuaris`) */}
                      <div className="p-4 rounded-xl bg-slate-50 border border-[#3B5B85]/30 space-y-1.5 text-xs">
                        <div className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#DC2626] mb-2">
                          {txt.clientTitle}
                        </div>
                        <p className="text-sm font-extrabold text-slate-950 flex items-center gap-1.5">
                          <Building2 className="w-4 h-4 text-[#3B5B85] shrink-0" />
                          <span>
                            {selectedInvoice.client?.empresa ||
                              selectedInvoice.client?.nom ||
                              selectedInvoice.usuari}
                          </span>
                        </p>
                        {selectedInvoice.client?.nom &&
                          selectedInvoice.client.nom !== selectedInvoice.client.empresa && (
                            <p className="text-slate-700 font-semibold">
                              {selectedInvoice.client.nom}
                            </p>
                          )}
                        <p className="text-slate-700 font-mono">
                          <span className="text-slate-500">{txt.taxId}:</span>{' '}
                          <strong className="text-slate-900">
                            {selectedInvoice.client?.fiscalid || '—'}
                          </strong>
                        </p>
                        <p className="text-slate-600 flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>
                            <span className="text-slate-500">{txt.address}:</span>{' '}
                            {selectedInvoice.client?.adreca || '—'}
                          </span>
                        </p>
                        <p className="text-slate-600 flex items-center gap-1.5 font-mono">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            <span className="text-slate-500">{txt.phone}:</span>{' '}
                            {selectedInvoice.client?.telefon || '—'}
                          </span>
                        </p>
                        <p className="text-slate-500 font-mono text-[11px]">
                          {txt.username}: {selectedInvoice.usuari}
                        </p>
                      </div>
                    </div>

                    {/* Metadata Row: Payment method & Delivery Notes */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-4 border-b border-slate-200 text-xs">
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100/80">
                        <CreditCard className="w-4 h-4 text-[#3B5B85] shrink-0" />
                        <div className="min-w-0">
                          <span className="block text-[10px] font-mono uppercase text-slate-500">
                            {txt.paymentMethod}
                          </span>
                          <span className="font-bold text-slate-900 truncate block">
                            {selectedInvoice.fpagament}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100/80">
                        <Truck className="w-4 h-4 text-[#3B5B85] shrink-0" />
                        <div className="min-w-0">
                          <span className="block text-[10px] font-mono uppercase text-slate-500">
                            {txt.deliveryNotes}
                          </span>
                          <span className="font-mono font-bold text-slate-900 truncate block">
                            {selectedInvoice.albarans.length > 0
                              ? selectedInvoice.albarans.join(', ')
                              : '—'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100/80">
                        <Hash className="w-4 h-4 text-[#DC2626] shrink-0" />
                        <div className="min-w-0">
                          <span className="block text-[10px] font-mono uppercase text-slate-500">
                            {txt.invoiceDocTitle}
                          </span>
                          <span className="font-mono font-bold text-slate-900 truncate block">
                            {selectedInvoice.numFactura}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Product Lines Table */}
                    <div className="py-6 overflow-x-auto print:overflow-visible">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#070B14] text-white font-mono text-[10px] uppercase tracking-wider">
                            <th className="py-2.5 px-3 rounded-tl-lg">{txt.colConcept}</th>
                            <th className="py-2.5 px-2 whitespace-nowrap">{txt.colAlbara}</th>
                            <th className="py-2.5 px-2 text-right whitespace-nowrap">
                              {txt.colQty}
                            </th>
                            <th className="py-2.5 px-2 text-right whitespace-nowrap">
                              {txt.colUnitPrice}
                            </th>
                            <th className="py-2.5 px-2 text-right whitespace-nowrap">
                              {txt.colDiscount}
                            </th>
                            <th className="py-2.5 px-2 text-right whitespace-nowrap">
                              {txt.colVat}
                            </th>
                            <th className="py-2.5 px-3 text-right whitespace-nowrap rounded-tr-lg">
                              {txt.colNetTotal}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 border-b border-slate-300">
                          {selectedInvoice.lines.map((line, idx) => (
                            <tr key={`${selectedInvoice.numFactura}-line-${idx}`} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                              <td className="py-3 px-3 font-medium text-slate-900">
                                {line.concepte}
                              </td>
                              <td className="py-3 px-2 font-mono text-slate-600 whitespace-nowrap">
                                {line.albara || '—'}
                              </td>
                              <td className="py-3 px-2 text-right font-mono text-slate-800 whitespace-nowrap">
                                {line.unitats}
                              </td>
                              <td className="py-3 px-2 text-right font-mono text-slate-800 whitespace-nowrap">
                                {formatEur(line.preuUnitari, lang)}
                              </td>
                              <td className="py-3 px-2 text-right font-mono text-slate-600 whitespace-nowrap">
                                {line.dte > 0 ? `${line.dte}%` : '—'}
                              </td>
                              <td className="py-3 px-2 text-right font-mono text-slate-700 whitespace-nowrap">
                                {line.iva}%
                              </td>
                              <td className="py-3 px-3 text-right font-mono font-bold text-slate-950 whitespace-nowrap">
                                {formatEur(line.totalNet, lang)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* VAT Breakdown & Totals Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 pb-8 border-b-2 border-slate-200 items-start">
                      {/* VAT Breakdown Table */}
                      <div className="sm:col-span-7">
                        <div className="text-[10px] font-mono uppercase tracking-wider font-bold text-slate-500 mb-2">
                          {txt.vatSummaryTitle}
                        </div>
                        <div className="rounded-lg border border-slate-200 overflow-hidden">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-100 text-slate-600 font-mono text-[10px] uppercase">
                                <th className="py-2 px-3">{txt.vatRate}</th>
                                <th className="py-2 px-3 text-right">{txt.vatBase}</th>
                                <th className="py-2 px-3 text-right">{txt.vatQuota}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {selectedInvoice.vatBreakdown.map((v) => (
                                <tr key={`vat-${v.rate}`}>
                                  <td className="py-2 px-3 font-mono font-bold text-slate-800">
                                    IVA {v.rate}%
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono text-slate-700">
                                    {formatEur(v.base, lang)}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900">
                                    {formatEur(v.quota, lang)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Totals Box */}
                      <div className="sm:col-span-5 rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-xs">
                        {selectedInvoice.totalDescompte > 0 && (
                          <div className="flex items-center justify-between text-slate-600">
                            <span>{txt.summaryDiscount}</span>
                            <span className="font-mono font-semibold text-[#DC2626]">
                              -{formatEur(selectedInvoice.totalDescompte, lang)}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="font-semibold">{txt.summaryBaseTotal}</span>
                          <span className="font-mono font-bold text-slate-900">
                            {formatEur(selectedInvoice.baseImposableTotal, lang)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="font-semibold">{txt.summaryVatTotal}</span>
                          <span className="font-mono font-bold text-slate-900">
                            {formatEur(selectedInvoice.totalQuotaIva, lang)}
                          </span>
                        </div>
                        <div className="pt-2.5 mt-1 border-t-2 border-slate-300 flex items-center justify-between bg-[#070B14] text-white -mx-4 -mb-4 px-4 py-3 rounded-b-xl">
                          <span className="text-xs font-mono font-bold tracking-wider">
                            {txt.summaryGrandTotal}
                          </span>
                          <span className="text-lg font-mono font-black text-white">
                            {formatEur(selectedInvoice.totalFinal, lang)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Legal Footer (Commercial Registry + Data Protection) */}
                    <footer className="pt-5 text-[10px] leading-relaxed text-slate-500 space-y-1.5">
                      <p className="font-bold text-slate-700 uppercase tracking-wider font-mono">
                        {txt.legalTitle}
                      </p>
                      <p>{txt.legalRegistry}</p>
                      <p>{txt.legalPrivacy}</p>
                      <p className="text-slate-400 italic pt-1">{txt.legalAcademic}</p>
                    </footer>
                  </div>
                </>
              ) : (
                <div className="py-20 px-6 rounded-2xl bg-[#0b1120] border border-slate-800 text-center space-y-2 text-slate-400 print:hidden">
                  <FileText className="w-8 h-8 mx-auto text-slate-600" />
                  <p className="text-sm">{txt.selectHint}</p>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* CRITICAL PRINT CSS STRATEGY - Prevents blank pages and isolates #zona-factura */}
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 0;
          }
          html,
          body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            height: auto !important;
            overflow: visible !important;
          }
          body * {
            visibility: hidden !important;
          }
          #zona-factura,
          #zona-factura * {
            visibility: visible !important;
          }
          #zona-factura {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 14mm !important;
            background: #ffffff !important;
            color: #0f172a !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Documents;

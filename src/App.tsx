import React, { useState, useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HowItWorks } from './components/HowItWorks';
import { ServicesStorefront } from './components/ServicesStorefront';
import { SimpleCalculator } from './components/SimpleCalculator';
import { AboutUs } from './components/AboutUs';
import { BlogSection } from './components/BlogSection';
import { LogisticsGlossary } from './components/LogisticsGlossary';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { FaqAssistant } from './components/FaqAssistant';
import { Tracking } from './components/Tracking';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Documents } from './pages/Documents';

const SECTION_ORDER = [
  'inici',
  'com-funciona',
  'serveis',
  'calculadora',
  'qui-som',
  'blog',
  'glossari',
  'contacte',
] as const;

type SectionId = (typeof SECTION_ORDER)[number];

const PublicLayout: React.FC<{ isTrackingPage?: boolean }> = ({ isTrackingPage = false }) => {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState<string>(() => {
    if (isTrackingPage) return 'seguiment';
    const hashId = location.hash.replace('#', '') as SectionId;
    return SECTION_ORDER.includes(hashId) ? hashId : 'inici';
  });

  // Sync active section when URL hash or route changes (e.g. /#contacte from /dashboard or /tracking)
  useEffect(() => {
    if (isTrackingPage) {
      setActiveSection('seguiment');
      return;
    }

    const hashId = location.hash.replace('#', '') as SectionId;
    if (SECTION_ORDER.includes(hashId)) {
      setActiveSection(hashId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (!location.hash && activeSection === 'seguiment') {
      setActiveSection('inici');
    }
  }, [isTrackingPage, location.hash, activeSection]);

  const handleNavigate = (sectionId: string) => {
    if (sectionId === 'seguiment') {
      navigate('/tracking');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (isTrackingPage) {
      navigate(sectionId === 'inici' ? '/' : `/#${sectionId}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setActiveSection(sectionId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sectionLabels: Record<SectionId, string> = {
    inici: t.nav.inici,
    'com-funciona': t.nav.comFunciona,
    serveis: t.nav.serveis,
    calculadora: t.nav.calculadora,
    'qui-som': t.nav.quiSom,
    blog: t.nav.blog,
    glossari: t.nav.glossari,
    contacte: t.nav.contacte,
  };

  const currentIdx = SECTION_ORDER.indexOf(activeSection as SectionId);
  const prevSection = currentIdx > 0 ? SECTION_ORDER[currentIdx - 1] : null;
  const nextSection =
    currentIdx >= 0 && currentIdx < SECTION_ORDER.length - 1
      ? SECTION_ORDER[currentIdx + 1]
      : null;

  const renderActiveSection = () => {
    switch (activeSection) {
      case 'com-funciona':
        return <HowItWorks onNavigate={handleNavigate} />;
      case 'serveis':
        return <ServicesStorefront onNavigate={handleNavigate} />;
      case 'calculadora':
        return <SimpleCalculator onNavigate={handleNavigate} />;
      case 'qui-som':
        return <AboutUs />;
      case 'blog':
        return <BlogSection />;
      case 'glossari':
        return <LogisticsGlossary onNavigate={handleNavigate} />;
      case 'contacte':
        return <ContactSection />;
      case 'inici':
      default:
        return <Hero onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#050811] text-slate-100 flex flex-col font-sans selection:bg-red-600 selection:text-white">
      {/* 1. Single Authoritative Header with Language Selector & Demana Pressupost */}
      <Header activeSection={activeSection} onNavigate={handleNavigate} />

      <main className="flex-1 w-full max-w-full overflow-x-hidden flex flex-col justify-between">
        {isTrackingPage ? (
          <Tracking onBackHome={() => handleNavigate('inici')} />
        ) : (
          <>
            {/* Active Section View */}
            <div key={activeSection} className="flex-1 animate-fadeIn">
              {renderActiveSection()}
            </div>

            {/* Bottom Section Stepper / Button Navigation Bar */}
            <div className="w-full bg-[#070b14] border-t border-slate-800/80 py-5">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Previous Section Button */}
                <div className="w-full sm:w-auto flex justify-start">
                  {prevSection ? (
                    <button
                      type="button"
                      onClick={() => handleNavigate(prevSection)}
                      className="w-full sm:w-auto inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 hover:text-white transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 text-red-500 shrink-0" />
                      <span>
                        {t.nav.prevSection}: {sectionLabels[prevSection]}
                      </span>
                    </button>
                  ) : (
                    <div className="hidden sm:block" />
                  )}
                </div>

                {/* Quick Section Buttons / Dots */}
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {SECTION_ORDER.map((id, idx) => {
                    const isCurrent = id === activeSection;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleNavigate(id)}
                        title={sectionLabels[id]}
                        aria-label={sectionLabels[id]}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-semibold transition-all cursor-pointer ${
                          isCurrent
                            ? 'bg-red-600 text-white border border-red-400/50 shadow-sm shadow-red-950/60'
                            : 'bg-slate-900/90 text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <span className="hidden md:inline">{sectionLabels[id]}</span>
                        <span className="md:hidden">{idx + 1}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Next Section Button */}
                <div className="w-full sm:w-auto flex justify-end">
                  {nextSection ? (
                    <button
                      type="button"
                      onClick={() => handleNavigate(nextSection)}
                      className="w-full sm:w-auto inline-flex items-center justify-center sm:justify-end gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 active:bg-red-700 border border-red-400/50 shadow-lg shadow-red-950/50 text-xs font-bold text-white transition-all cursor-pointer"
                    >
                      <span>
                        {t.nav.nextSection}: {sectionLabels[nextSection]}
                      </span>
                      <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                  ) : (
                    <div className="hidden sm:block" />
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <Footer />

      {/* FAQ Assistant */}
      <FaqAssistant onGoToContact={() => handleNavigate('contacte')} />
    </div>
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicLayout />} />
          <Route path="/tracking" element={<PublicLayout isTrackingPage={true} />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  );
}

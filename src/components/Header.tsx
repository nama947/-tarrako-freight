import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ArrowRight, User } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageSelector } from './LanguageSelector';

interface HeaderProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeSection, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t } = useLanguage();

  const navItems = [
    { id: 'inici', label: t.nav.inici },
    { id: 'com-funciona', label: t.nav.comFunciona },
    { id: 'serveis', label: t.nav.serveis },
    { id: 'calculadora', label: t.nav.calculadora },
    { id: 'qui-som', label: t.nav.quiSom },
    { id: 'blog', label: t.nav.blog },
    { id: 'glossari', label: t.nav.glossari },
    { id: 'seguiment', label: t.nav.seguiment, href: '/tracking' },
    { id: 'contacte', label: t.nav.contacte },
  ];

  const handleNavClick = (id: string) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const handleQuoteClick = () => {
    onNavigate('contacte');
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#060911]/95 backdrop-blur-md border-b border-slate-800/80 transition-colors shadow-2xl">
      {/* Top subtle cyber tech line */}
      <div className="h-[2px] w-full bg-gradient-to-r from-red-600 via-blue-500/80 to-red-600" />

      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
        {/* Brand with Logo */}
        <a
          href="#inici"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('inici');
          }}
          className="flex items-center gap-2 sm:gap-2.5 group shrink-0"
          aria-label="TARRAKO FREIGHT - Port de Tarragona"
        >
          <img
            src="/assets/aistudio/tarrako_freight_logo_tight.png"
            alt="Logotip TARRAKO FREIGHT"
            className="h-6 sm:h-7 w-auto object-contain shrink-0 group-hover:opacity-90 transition-opacity"
          />

          <div className="flex flex-col shrink-0">
            <span className="font-extrabold text-xs sm:text-sm tracking-wide text-white whitespace-nowrap leading-tight">
              TARRAKO{' '}
              <span className="text-red-500 font-semibold">
                FREIGHT
              </span>
            </span>
            {/* Subtle sublabel visible at md/lg and 2xl+ so xl (1280px) stays uncrowded */}
            <span className="hidden md:block xl:hidden 2xl:block text-[9px] text-slate-400 font-mono tracking-wider whitespace-nowrap leading-tight mt-0.5">
              {t.nav.sublabelPort}
            </span>
          </div>
        </a>

        {/* Desktop Navigation Bar */}
        <nav
          className="hidden xl:flex flex-1 items-center justify-center gap-0.5 2xl:gap-1 text-[11px] 2xl:text-xs font-semibold tracking-wide min-w-0"
          aria-label="Navegació principal"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            const classes = `px-2 2xl:px-2.5 py-1.5 2xl:py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap relative group ${
              isActive
                ? 'text-white bg-red-950/60 border border-red-500/60 shadow-sm shadow-red-950/40 font-bold'
                : 'text-slate-300 hover:text-white hover:bg-slate-900/80'
            }`;

            if ('href' in item && item.href) {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.id);
                  }}
                  className={classes}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-[2px] bg-red-500 rounded-full" />
                  )}
                </a>
              );
            }

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={classes}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-[2px] bg-red-500 rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Action: Language Selector + Àrea clients + Demana Pressupost + Mobile Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <LanguageSelector />

          {/* Àrea clients Button (hidden on tiny <sm mobile bar, shown in mobile drawer; visible from sm) */}
          <Link
            to="/login"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 2xl:px-3 py-1.5 2xl:py-2 text-[11px] 2xl:text-xs font-bold text-blue-100 bg-[#3B5B85]/25 hover:bg-[#3B5B85]/45 rounded-lg border border-[#3B5B85]/60 transition-all whitespace-nowrap"
          >
            <User className="w-3.5 h-3.5 text-blue-300" />
            <span>{t.nav.areaClients}</span>
          </Link>

          {/* Demana pressupost CTA Button (hidden on mobile, visible from sm) */}
          <button
            type="button"
            onClick={handleQuoteClick}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 2xl:px-3 py-1.5 2xl:py-2 text-[11px] 2xl:text-xs font-bold text-white bg-red-600 hover:bg-red-500 active:bg-red-700 rounded-lg shadow-lg shadow-red-950/50 transition-all cursor-pointer border border-red-400/50 whitespace-nowrap"
          >
            <span>{t.nav.demanaPressupost}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {/* Mobile/Tablet Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 text-slate-300 hover:text-white bg-slate-900 border border-slate-800 rounded-lg cursor-pointer shrink-0"
            aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
          >
            {mobileMenuOpen ? <X className="w-5 h-5 text-red-400" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile/Tablet Drawer Menu */}
      {mobileMenuOpen && (
        <div className="xl:hidden px-4 pt-3 pb-6 bg-[#070b14] border-b border-slate-800/90 shadow-2xl space-y-3">
          <div className="mb-2">
            <LanguageSelector isMobile={true} />
          </div>

          <div className="space-y-1">
            {navItems.map((item) => {
              const mobileClasses = `w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                activeSection === item.id
                  ? 'text-white bg-red-950/60 border border-red-500/50'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`;

              if ('href' in item && item.href) {
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(item.id);
                    }}
                    className={mobileClasses}
                  >
                    <span>{item.label}</span>
                    {activeSection === item.id && (
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                    )}
                  </a>
                );
              }

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={mobileClasses}
                >
                  <span>{item.label}</span>
                  {activeSection === item.id && (
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Mobile Client Area & Quote CTA */}
          <div className="pt-2 space-y-2">
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-2.5 px-4 rounded-xl font-bold text-xs text-blue-100 bg-[#3B5B85]/30 hover:bg-[#3B5B85]/50 border border-[#3B5B85]/60 flex items-center justify-center gap-2 transition-colors"
            >
              <User className="w-4 h-4 text-blue-300" />
              <span>{t.nav.areaClients}</span>
            </Link>

            <button
              type="button"
              onClick={handleQuoteClick}
              className="w-full py-3 px-4 rounded-xl font-bold text-xs text-white bg-red-600 hover:bg-red-500 flex items-center justify-center gap-2 shadow-lg shadow-red-950/50"
            >
              <span>{t.nav.demanaPressupost}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

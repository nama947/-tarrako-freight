import React, { useState, useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { LanguageProvider } from './i18n/LanguageContext';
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

const PublicLayout: React.FC<{ isTrackingPage?: boolean }> = ({ isTrackingPage = false }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState<string>(
    isTrackingPage ? 'seguiment' : 'inici'
  );

  // Scroll to hash section if coming from /dashboard or /tracking (e.g. /#contacte)
  useEffect(() => {
    if (!isTrackingPage && location.hash) {
      const targetId = location.hash.replace('#', '');
      setTimeout(() => {
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
          setActiveSection(targetId);
        }
      }, 80);
    }
  }, [isTrackingPage, location.hash]);

  // Scroll spy effect: dynamically updates the active navigation tab based on scroll position
  useEffect(() => {
    if (isTrackingPage) {
      setActiveSection('seguiment');
      return;
    }

    const sectionIds = [
      'inici',
      'com-funciona',
      'serveis',
      'calculadora',
      'qui-som',
      'blog',
      'glossari',
      'contacte',
    ];

    const handleScroll = () => {
      const scrollPosition = window.scrollY + 200;

      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const id = sectionIds[i];
        const element = document.getElementById(id);
        if (element) {
          const top = element.offsetTop;
          if (scrollPosition >= top) {
            setActiveSection(id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, [isTrackingPage]);

  const handleNavigate = (sectionId: string) => {
    if (sectionId === 'seguiment') {
      navigate('/tracking');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (isTrackingPage) {
      navigate(sectionId === 'inici' ? '/' : `/#${sectionId}`);
      if (sectionId === 'inici') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setActiveSection(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#050811] text-slate-100 flex flex-col font-sans selection:bg-red-600 selection:text-white">
      {/* 1. Single Authoritative Header with Language Selector & Demana Pressupost */}
      <Header activeSection={activeSection} onNavigate={handleNavigate} />

      <main className="flex-1 w-full max-w-full overflow-x-hidden">
        {isTrackingPage ? (
          <Tracking onBackHome={() => handleNavigate('inici')} />
        ) : (
          <>
            {/* 2. INICI (Hero) */}
            <Hero />

            {/* 3. COM FUNCIONA (4 Passos) */}
            <HowItWorks />

            {/* 4. SERVEIS (3 Targetes) */}
            <ServicesStorefront />

            {/* 5. CALCULADORA DE PREU (Senzilla) */}
            <SimpleCalculator />

            {/* 6. QUI SOM (Valors, Línia de temps, Equip) */}
            <AboutUs />

            {/* 7. BLOG (3 Articles) */}
            <BlogSection />

            {/* 8. GLOSSARI (14 Termes clau + Cercador) */}
            <LogisticsGlossary />

            {/* 9. CONTACTE (Port de Tarragona + Formulari) */}
            <ContactSection />
          </>
        )}
      </main>

      {/* 10. FOOTER (Fosc, Àmbit estudiantil, Imatges IA, Textos legals) */}
      <Footer />

      {/* 11. ASSISTENT DE PREGUNTES FREQÜENTS (FAQ flotant interactiu sense IA) */}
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  );
}

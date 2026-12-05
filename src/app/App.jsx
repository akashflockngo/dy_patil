import { useEffect } from 'react';
import { AppProvider, useApp } from './providers/AppProvider.jsx';
import { ChapterRail, Footer, Nav, Preloader } from '../components/layout/index.js';
import { Toast } from '../components/ui/index.js';
import { destroyLenis, initLenis } from '../hooks/useScrollProgress.js';
import { warmUpScenes } from '../three/warmup.js';
import HeroSection from '../features/hero/sections/HeroSection.jsx';
import WelcomeSection from '../features/welcome/sections/WelcomeSection.jsx';
import CampusTourSection from '../features/campus-tour/sections/CampusTourSection.jsx';
import SchoolsSection from '../features/schools/sections/SchoolsSection.jsx';
import LabsSection from '../features/infrastructure/sections/LabsSection.jsx';
import LibrarySection from '../features/library/sections/LibrarySection.jsx';
import StadiumSection from '../features/sports/sections/StadiumSection.jsx';
import LifeSection from '../features/campus-life/sections/LifeSection.jsx';
import PlacementsSection from '../features/placements/sections/PlacementsSection.jsx';
import VoicesSection from '../features/community/sections/VoicesSection.jsx';
import LeadershipSection from '../features/community/sections/LeadershipSection.jsx';
import NewsSection from '../features/community/sections/NewsSection.jsx';
import ConvocationSection from '../features/convocation/sections/ConvocationSection.jsx';
import ApplySection from '../features/admissions/sections/ApplySection.jsx';
import FaqSection from '../features/admissions/sections/FaqSection.jsx';

function AppShell() {
  const { toast, webglEnabled } = useApp();

  useEffect(() => {
    initLenis();
    return () => destroyLenis();
  }, []);

  // Fetch the later 3D chapters in the background once the first screen has finished loading.
  useEffect(() => {
    if (!webglEnabled) return undefined;
    if (document.readyState === 'complete') {
      warmUpScenes();
      return undefined;
    }
    const start = () => warmUpScenes();
    window.addEventListener('load', start, { once: true });
    return () => window.removeEventListener('load', start);
  }, [webglEnabled]);

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Preloader />
      <Nav />
      <ChapterRail />
      <main id="main-content">
        <HeroSection />
        <WelcomeSection />
        <CampusTourSection />
        <SchoolsSection />
        <LabsSection />
        <LibrarySection />
        <StadiumSection />
        <LifeSection />
        <PlacementsSection />
        <VoicesSection />
        <LeadershipSection />
        <NewsSection />
        <ConvocationSection />
        <ApplySection />
        <FaqSection />
      </main>
      <Footer />
      <Toast message={toast.message} visible={toast.visible} />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
